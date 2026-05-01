"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AgentCard from "@/components/booking/AgentCard";
import CalendarSelector from "@/components/booking/CalendarSelector";
import OtpModal from "@/components/booking/OtpModal";
import ServiceCard from "@/components/booking/ServiceCard";
import StepIndicator from "@/components/booking/StepIndicator";
import SuccessScreen from "@/components/booking/SuccessScreen";
import TimeSlotPicker from "@/components/booking/TimeSlotPicker";

type Service = {
  id: string;
  title: string;
  description: string;
  duration: string;
  priceHint: string;
};

type Agent = {
  id: string;
  name: string;
  role: string;
  experience: string;
};

type BookingState = {
  plateType: string;
  serie: string;
  sequence: string;
  vin: string;
  serviceId: string | null;
  dateIso: string | null;
  timeSlot: string | null;
  agentId: string | null;
  phone: string;
  email: string;
};

type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

const SERVICES: Service[] = [
  {
    id: "vidange",
    title: "Vidange",
    description: "Oil and filter replacement with multi-point fluid inspection.",
    duration: "45 min",
    priceHint: "From 90 TND",
  },
  {
    id: "revision",
    title: "Revision",
    description: "Manufacturer maintenance package with diagnostics and safety checks.",
    duration: "2 h",
    priceHint: "From 290 TND",
  },
  {
    id: "reparation",
    title: "Reparation",
    description: "Mechanical and electrical repair after workshop assessment.",
    duration: "Custom",
    priceHint: "Estimated in workshop",
  },
  {
    id: "controle-technique",
    title: "Controle technique",
    description: "Pre-inspection preparation and compliance verification.",
    duration: "1 h",
    priceHint: "From 140 TND",
  },
  {
    id: "diagnostic",
    title: "Diagnostic",
    description: "Advanced scanner and fault-code analysis by certified advisor.",
    duration: "50 min",
    priceHint: "From 120 TND",
  },
];

const AGENTS: Agent[] = [
  { id: "ag-1", name: "Sami Ben Ali", role: "Senior Service Advisor", experience: "9 yrs" },
  { id: "ag-2", name: "Leila Trabelsi", role: "Maintenance Specialist", experience: "7 yrs" },
  { id: "ag-3", name: "Youssef Gharbi", role: "Diagnostic Expert", experience: "6 yrs" },
];

const TIME_SLOTS = [
  "08:30",
  "09:30",
  "10:30",
  "11:30",
  "13:30",
  "14:30",
  "15:30",
  "16:30",
];

const STEPS = ["Vehicle", "Service", "Appointment", "Verification", "Done"];
const STORAGE_KEY = "kia-booking-draft";

function BookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currentStep, setCurrentStep] = useState(1);
  const [otpOpen, setOtpOpen] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [otpMethod, setOtpMethod] = useState<"sms" | "email" | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [bookingRef, setBookingRef] = useState<string>("");

  const [form, setForm] = useState<BookingState>(() => {
    const initial: BookingState = {
      plateType: searchParams.get("plateType") ?? "TUN",
      serie: searchParams.get("serie") ?? "",
      sequence: searchParams.get("sequence") ?? "",
      vin: searchParams.get("vin") ?? "",
      serviceId: null,
      dateIso: null,
      timeSlot: null,
      agentId: null,
      phone: "+216",
      email: "",
    };

    if (typeof window === "undefined") return initial;

    const draft = window.sessionStorage.getItem(STORAGE_KEY);
    if (!draft) return initial;

    try {
      const parsed = JSON.parse(draft) as Partial<BookingState>;
      return { ...initial, ...parsed };
    } catch {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return initial;
    }
  });

  useEffect(() => {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const selectedService = useMemo(
    () => SERVICES.find((service) => service.id === form.serviceId) ?? null,
    [form.serviceId]
  );

  const selectedAgent = useMemo(
    () => AGENTS.find((agent) => agent.id === form.agentId) ?? null,
    [form.agentId]
  );

  const vehicleLabel = `${form.plateType} ${form.serie} ${form.sequence}`.trim();
  const selectedDate = form.dateIso ? new Date(form.dateIso) : null;
  const selectedDateLabel = selectedDate
    ? new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(selectedDate)
    : "";

  const canContinueToStep3 = Boolean(form.serviceId);
  const canOpenOtp =
    Boolean(form.dateIso) &&
    Boolean(form.timeSlot) &&
    Boolean(form.agentId) &&
    /^\+?\d{8,15}$/.test(form.phone.replace(/\s/g, "")) &&
    /^\S+@\S+\.\S+$/.test(form.email);

  const initPendingBooking = async () => {
    const payload = {
      vehicle: {
        plateType: form.plateType,
        serie: form.serie,
        sequence: form.sequence,
        vin: form.vin,
      },
      serviceId: form.serviceId,
      date: form.dateIso,
      time: form.timeSlot,
      agentId: form.agentId,
      customer: {
        phone: form.phone.trim(),
        email: form.email.trim(),
      },
    };

    const response = await fetch("/api/rdv/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success || !data.bookingId) {
      throw new Error(data.error || "Unable to initialize booking.");
    }

    return data.bookingId as string;
  };

  const handleSendOtp = useCallback(async () => {
    try {
      if (!bookingId) {
        return {
          ok: false,
          error: "Booking is not initialized.",
        };
      }

      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        const retryText =
          response.status === 429 && data.retryInSec
            ? ` Try again in ${data.retryInSec}s.`
            : "";

        return {
          ok: false,
          error: `${data.error || "Unable to send OTP right now."}${retryText}`,
        };
      }

      const method = (data.method ?? "sms") as "sms" | "email";
      setOtpMethod(method);

      return {
        ok: true,
        method,
        warning: typeof data.warning === "string" ? data.warning : undefined,
      };
    } catch {
      return {
        ok: false,
        error: "Network error while sending OTP.",
      };
    }
  }, [bookingId]);

  const handleVerifyOtp = useCallback(async (otp: string) => {
    try {
      if (!bookingId) {
        return { ok: false, error: "Booking is missing. Please restart the flow." };
      }

      const verifyResponse = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          otp,
        }),
      });

      const verifyData = await verifyResponse.json().catch(() => ({}));
      if (!verifyResponse.ok || !verifyData.success) {
        return {
          ok: false,
          error: verifyData.error || "Invalid or expired OTP.",
        };
      }

      setOtpOpen(false);
      setCurrentStep(5);
      setBookingRef(verifyData.bookingRef || bookingId);
      setToast({ type: "success", message: "Booking confirmed successfully." });
      window.sessionStorage.removeItem(STORAGE_KEY);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Verification failed.",
      };
    }
  }, [bookingId]);

  return (
    <div className="min-h-screen bg-[#070707] px-4 py-8 text-white md:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="border border-white/10 bg-[#101010] p-6 text-white shadow-xl shadow-black/40 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-red-500">KIA Service</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">Precision Booking</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400 md:text-base">
            Fast and secure scheduling with advisor selection, real-time slots, and OTP confirmation.
          </p>
        </div>

        <StepIndicator steps={STEPS} currentStep={currentStep} />

        {currentStep === 1 && (
          <section className="border border-white/10 bg-[#101010] p-6 shadow-lg shadow-black/40 md:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-white">Vehicle summary</h2>
              <span className="bg-red-600/15 px-3 py-1 text-xs font-semibold text-red-400">Read-only</span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="border border-white/10 bg-[#171717] p-4">
                <p className="text-xs uppercase tracking-wide text-zinc-500">Registration</p>
                <p className="mt-1 text-lg font-semibold text-white">{vehicleLabel || "Not provided"}</p>
              </div>
              <div className="border border-white/10 bg-[#171717] p-4 md:col-span-2">
                <p className="text-xs uppercase tracking-wide text-zinc-500">VIN</p>
                <p className="mt-1 truncate text-lg font-semibold text-white">{form.vin || "Not provided"}</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/auth-vehicule")}
                className="border border-white/10 bg-transparent px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-red-600/70"
              >
                Edit vehicle
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Continue to services
              </button>
            </div>
          </section>
        )}

        {currentStep === 2 && (
          <section className="border border-white/10 bg-[#101010] p-6 shadow-lg shadow-black/40 md:p-8">
            <h2 className="mb-6 text-2xl font-bold text-white">Select service type</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {SERVICES.map((service) => (
                <ServiceCard
                  key={service.id}
                  title={service.title}
                  description={service.description}
                  duration={service.duration}
                  priceHint={service.priceHint}
                  selected={form.serviceId === service.id}
                  onSelect={() => setForm((prev) => ({ ...prev, serviceId: service.id }))}
                />
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="border border-white/10 bg-transparent px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-red-600/70"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!canContinueToStep3}
                onClick={() => setCurrentStep(3)}
                className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-700"
              >
                Continue to scheduling
              </button>
            </div>
          </section>
        )}

        {currentStep === 3 && (
          <section className="space-y-5 border border-white/10 bg-[#101010] p-6 shadow-lg shadow-black/40 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-white">Choose date, slot, and advisor</h2>
              <span className="bg-red-600/15 px-3 py-1 text-xs font-semibold text-red-400">Live scheduling</span>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <CalendarSelector
                selectedDate={selectedDate}
                onSelectDate={(date) => setForm((prev) => ({ ...prev, dateIso: date.toISOString() }))}
              />
              <TimeSlotPicker
                slots={TIME_SLOTS}
                selectedSlot={form.timeSlot}
                onSelect={(slot) => setForm((prev) => ({ ...prev, timeSlot: slot }))}
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Select advisor</h3>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {AGENTS.map((agent) => (
                  <AgentCard
                    key={agent.id}
                    agent={agent}
                    selected={form.agentId === agent.id}
                    onSelect={() => setForm((prev) => ({ ...prev, agentId: agent.id }))}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-4 border border-white/10 bg-[#171717] p-4 md:grid-cols-2">
              <label className="text-sm font-medium text-zinc-300">
                Phone number
                <input
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+216 99 000 000"
                  className="mt-1 w-full border border-white/10 bg-[#101010] px-3 py-2.5 text-sm text-white outline-none transition focus:border-red-500"
                />
              </label>
              <label className="text-sm font-medium text-zinc-300">
                Email address
                <input
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="name@email.com"
                  className="mt-1 w-full border border-white/10 bg-[#101010] px-3 py-2.5 text-sm text-white outline-none transition focus:border-red-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="border border-white/10 bg-transparent px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-red-600/70"
              >
                Back
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    setSubmittingBooking(true);
                    const createdBookingId = await initPendingBooking();
                    setBookingId(createdBookingId);
                    setCurrentStep(4);
                    setOtpOpen(true);
                  } catch (error) {
                    setToast({
                      type: "error",
                      message:
                        error instanceof Error ? error.message : "Failed to initialize booking.",
                    });
                  } finally {
                    setSubmittingBooking(false);
                  }
                }}
                disabled={!canOpenOtp || submittingBooking}
                className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-700"
              >
                {submittingBooking ? "Initializing..." : "Confirm booking"}
              </button>
            </div>
          </section>
        )}

        {currentStep === 4 && (
          <section className="border border-white/10 bg-[#101010] p-6 text-center shadow-lg shadow-black/40 md:p-10">
            <h2 className="text-2xl font-bold text-white">OTP verification in progress</h2>
            <p className="mt-2 text-sm text-zinc-400">Enter the one-time code to finalize your appointment.</p>
            <button
              type="button"
              onClick={() => setOtpOpen(true)}
              className="mt-5 bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Open OTP modal
            </button>
          </section>
        )}

        {currentStep === 5 && selectedService && selectedAgent && (
          <SuccessScreen
            bookingRef={bookingRef}
            service={selectedService.title}
            dateLabel={selectedDateLabel}
            time={form.timeSlot || ""}
            agent={selectedAgent.name}
            vehicleLabel={vehicleLabel}
            onGoToAppointments={() => router.push("/appointments")}
          />
        )}
      </div>

      <OtpModal
        open={otpOpen}
        identifierLabel={otpMethod === "email" ? form.email : form.phone}
        onClose={() => setOtpOpen(false)}
        onSendOtp={handleSendOtp}
        onVerifyOtp={handleVerifyOtp}
      />

      {submittingBooking && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/40 backdrop-blur-sm">
          <div className="rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-slate-700 shadow-xl">
            Finalizing your booking...
          </div>
        </div>
      )}

      {toast && (
        <div
          className={[
            "fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl",
            toast.type === "success" ? "bg-emerald-500 text-white" : "bg-red-500 text-white",
          ].join(" ")}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070707] px-4 py-8 text-white md:px-8">
          <div className="mx-auto w-full max-w-6xl border border-white/10 bg-[#101010] p-6 text-sm text-zinc-400">
            Loading booking...
          </div>
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}
