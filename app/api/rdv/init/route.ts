import { NextResponse } from "next/server";
import { createPendingBooking } from "@/lib/bookingStore";

export async function POST(req: Request) {
  try {
    const payload = await req.json();

    if (!payload?.vehicle?.vin || !payload?.serviceId || !payload?.date || !payload?.time || !payload?.agentId) {
      return NextResponse.json({ error: "Missing required booking fields" }, { status: 400 });
    }

    if (!payload?.customer?.email || !payload?.customer?.phone) {
      return NextResponse.json({ error: "Customer contact information is required" }, { status: 400 });
    }

    const booking = await createPendingBooking(payload);

    return NextResponse.json({
      success: true,
      bookingId: booking.id,
      status: booking.status,
      createdAt: booking.createdAt,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to initialize booking",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
