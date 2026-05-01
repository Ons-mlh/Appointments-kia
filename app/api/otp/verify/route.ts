import { NextResponse } from "next/server";
import { verifyBookingOtp } from "@/lib/bookingStore";

export async function POST(req: Request) {
  try {
    const { bookingId, code } = await req.json();

    if (!bookingId || typeof bookingId !== "string") {
      return NextResponse.json(
        { error: "Valid bookingId is required" },
        { status: 400 }
      );
    }

    if (!code || typeof code !== "string" || code.length !== 6) {
      return NextResponse.json(
        { error: "Invalid OTP format" },
        { status: 400 }
      );
    }

    const result = await verifyBookingOtp(bookingId, code);

    if (!result.ok) {
      let status = 400;

      if (result.error === "OTP expired") status = 410;
      if (result.error === "Maximum OTP attempts reached") status = 429;

      return NextResponse.json(
        {
          error: result.error,
          attemptsLeft: result.attemptsLeft ?? 0,
        },
        { status }
      );
    }

    return NextResponse.json({
      success: true,
      bookingId,
      status: "confirmed",
    });

  } catch (error) {
    return NextResponse.json(
      {
        error: "OTP verification failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}