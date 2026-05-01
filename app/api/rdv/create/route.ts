import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Use /api/rdv/init then /api/otp/send and /api/otp/verify.",
    },
    { status: 410 }
  );
}
