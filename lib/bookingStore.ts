import { createHash, randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type BookingRecord = {
  id: string;
  status: BookingStatus;
  vehicle: {
    plateType: string;
    serie: string;
    sequence: string;
    vin: string;
  };
  serviceId: string;
  date: string;
  time: string;
  agentId: string;
  customer: {
    phone: string;
    email: string;
  };
  otp: {
    hash: string | null;
    method: "sms" | "email" | null;
    identifier: string | null;
    expiresAt: number | null;
    attempts: number;
    maxAttempts: number;
    resendAvailableAt: number | null;
    verifiedAt: number | null;
  };
  createdAt: number;
  updatedAt: number;
  confirmedAt: number | null;
};

type BookingInitPayload = {
  vehicle: {
    plateType: string;
    serie: string;
    sequence: string;
    vin: string;
  };
  serviceId: string;
  date: string;
  time: string;
  agentId: string;
  customer: {
    phone: string;
    email: string;
  };
};

type BookingDb = {
  bookings: BookingRecord[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "bookings.json");

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

let queue = Promise.resolve<void>(undefined);

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
  queue = run.then(() => undefined, () => undefined);
  return run;
}

function hashOtp(bookingId: string, otp: string) {
  const pepper = process.env.OTP_SECRET || "kia-default-otp-secret";
  return createHash("sha256").update(`${bookingId}:${otp}:${pepper}`).digest("hex");
}

async function ensureDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    const initial: BookingDb = { bookings: [] };
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
  }
}

async function readDb(): Promise<BookingDb> {
  await ensureDb();
  const raw = await fs.readFile(DB_PATH, "utf-8");
  return JSON.parse(raw) as BookingDb;
}

async function writeDb(db: BookingDb) {
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export async function createPendingBooking(payload: BookingInitPayload) {
  return withLock(async () => {
    const db = await readDb();
    const now = Date.now();

    const duplicate = db.bookings.find(
      (booking) =>
        booking.status === "pending" &&
        booking.customer.email.toLowerCase() === payload.customer.email.toLowerCase() &&
        booking.date === payload.date &&
        booking.time === payload.time &&
        booking.vehicle.vin.toUpperCase() === payload.vehicle.vin.toUpperCase()
    );

    if (duplicate) {
      return duplicate;
    }

    const booking: BookingRecord = {
      id: randomUUID(),
      status: "pending",
      vehicle: payload.vehicle,
      serviceId: payload.serviceId,
      date: payload.date,
      time: payload.time,
      agentId: payload.agentId,
      customer: payload.customer,
      otp: {
        hash: null,
        method: null,
        identifier: null,
        expiresAt: null,
        attempts: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
        resendAvailableAt: null,
        verifiedAt: null,
      },
      createdAt: now,
      updatedAt: now,
      confirmedAt: null,
    };

    db.bookings.unshift(booking);
    await writeDb(db);
    return booking;
  });
}

export async function attachOtpToBooking(bookingId: string, otp: string, method: "sms" | "email", identifier: string) {
  return withLock(async () => {
    const db = await readDb();
    const booking = db.bookings.find((entry) => entry.id === bookingId);

    if (!booking) {
      return { ok: false as const, error: "Booking not found" };
    }

    if (booking.status !== "pending") {
      return { ok: false as const, error: "Booking is not pending" };
    }

    const now = Date.now();
    if (booking.otp.resendAvailableAt && now < booking.otp.resendAvailableAt) {
      return {
        ok: false as const,
        error: "Resend cooldown active",
        retryInSec: Math.ceil((booking.otp.resendAvailableAt - now) / 1000),
      };
    }

    booking.otp.hash = hashOtp(bookingId, otp);
    booking.otp.method = method;
    booking.otp.identifier = identifier;
    booking.otp.expiresAt = now + OTP_EXPIRY_MS;
    booking.otp.attempts = 0;
    booking.otp.resendAvailableAt = now + OTP_RESEND_COOLDOWN_MS;
    booking.otp.verifiedAt = null;
    booking.updatedAt = now;

    await writeDb(db);

    return {
      ok: true as const,
      expiresInSec: Math.floor(OTP_EXPIRY_MS / 1000),
      resendInSec: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
    };
  });
}

export async function verifyBookingOtp(bookingId: string, otp: string) {
  return withLock(async () => {
    const db = await readDb();
    const booking = db.bookings.find((entry) => entry.id === bookingId);

    if (!booking) {
      return { ok: false as const, error: "Booking not found" };
    }

    if (booking.status !== "pending") {
      return { ok: false as const, error: "Booking already processed" };
    }

    if (!booking.otp.hash || !booking.otp.expiresAt) {
      return { ok: false as const, error: "OTP has not been sent for this booking" };
    }

    const now = Date.now();

    if (now > booking.otp.expiresAt) {
      return { ok: false as const, error: "OTP expired" };
    }

    if (booking.otp.attempts >= booking.otp.maxAttempts) {
      return { ok: false as const, error: "Maximum OTP attempts reached" };
    }

    const candidate = hashOtp(bookingId, otp);

    if (candidate !== booking.otp.hash) {
      booking.otp.attempts += 1;
      booking.updatedAt = now;
      await writeDb(db);

      return {
        ok: false as const,
        error: "Invalid OTP",
        attemptsLeft: Math.max(booking.otp.maxAttempts - booking.otp.attempts, 0),
      };
    }

    booking.status = "confirmed";
    booking.confirmedAt = now;
    booking.updatedAt = now;
    booking.otp.verifiedAt = now;
    booking.otp.hash = null;

    await writeDb(db);

    return { ok: true as const, booking };
  });
}

export async function getBookingById(bookingId: string) {
  const db = await readDb();
  return db.bookings.find((entry) => entry.id === bookingId) || null;
}

export async function listBookingsByEmail(email?: string) {
  const db = await readDb();
  if (!email) return db.bookings;

  return db.bookings.filter(
    (entry) => entry.customer.email.toLowerCase() === email.toLowerCase()
  );
}
