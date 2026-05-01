import { NextResponse } from "next/server";
import { generateOtp } from "@/lib/generateOtp";
import { getBookingById, attachOtpToBooking } from "@/lib/bookingStore";
import { sendEmailOtp } from "@/lib/brevo";

export async function POST(req: Request) {
  try {
    const { bookingId } = await req.json();

    if (!bookingId) {
      return NextResponse.json({ error: "bookingId is required" }, { status: 400 });
    }

    const booking = await getBookingById(bookingId);

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.status !== "pending") {
      return NextResponse.json({ error: "Booking is not pending" }, { status: 400 });
    }

    const email = booking?.customer?.email;

    if (!email) {
      return NextResponse.json({ error: "No email found" }, { status: 400 });
    }

    const otp = generateOtp();

    const attached = await attachOtpToBooking(
      bookingId,
      otp,
      "email",
      email
    );

    if (!attached.ok) {
      return NextResponse.json(
        {
          error: attached.error,
          retryInSec: "retryInSec" in attached ? attached.retryInSec : undefined,
        },
        { status: 429 }
      );
    }

    const sent = await sendEmailOtp(email, otp);

    if (!sent) {
      return NextResponse.json(
        { error: "Failed to send OTP email" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      channel: "email",
      bookingId,
      expiresInSec: attached.expiresInSec,
      resendInSec: attached.resendInSec,
    });

  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to send OTP",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}