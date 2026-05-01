import { NextResponse } from "next/server";
import { listBookingsByEmail } from "@/lib/bookingStore";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email") || undefined;
    const bookings = await listBookingsByEmail(email);

    return NextResponse.json({ success: true, bookings });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to list bookings",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
