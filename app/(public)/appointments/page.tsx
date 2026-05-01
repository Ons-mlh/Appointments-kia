"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

type BookingItem = {
  id: string;
  status: "pending" | "confirmed" | "cancelled";
  serviceId: string;
  date: string;
  time: string;
  agentId: string;
  vehicle: {
    plateType: string;
    serie: string;
    sequence: string;
    vin: string;
  };
};

export default function AppointmentsPage() {
  const { data: session } = useSession();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const email = session?.user?.email;
        const query = email ? `?email=${encodeURIComponent(email)}` : "";
        const res = await fetch(`/api/rdv/list${query}`);
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch appointments");
        }

        setBookings(data.bookings || []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load appointments");
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [session?.user?.email]);

  return (
    <div className="min-h-screen bg-[#070707] px-4 py-8 text-white md:px-8">
      <main className="mx-auto w-full max-w-6xl">
        <header className="mb-6 border border-white/10 bg-[#101010] p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">Service status</p>
              <h1 className="mt-2 text-3xl font-black text-white">Appointments</h1>
              <p className="mt-2 text-sm text-zinc-400">Track pending and confirmed service visits in one place.</p>
            </div>
            <Link href="/auth-vehicule" className="hidden bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 sm:block">
              New booking
            </Link>
          </div>
        </header>

        {loading && <div className="border border-white/10 bg-[#101010] p-5 text-sm text-zinc-400 shadow-sm">Loading appointments...</div>}

        {error && (
          <div className="border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200 shadow-sm">{error}</div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="border border-white/10 bg-[#101010] p-6 text-sm text-zinc-400 shadow-sm">
            No appointments found yet.
          </div>
        )}

        <div className="grid gap-4">
          {bookings.map((booking) => (
            <article key={booking.id} className="border border-white/10 bg-[#101010] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">Booking #{booking.id.slice(0, 8)}</p>
                <span
                  className={[
                    "px-2.5 py-1 text-xs font-semibold",
                    booking.status === "confirmed"
                      ? "bg-emerald-100 text-emerald-700"
                      : booking.status === "pending"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-600",
                  ].join(" ")}
                >
                  {booking.status}
                </span>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-zinc-400 md:grid-cols-2">
                <p><span className="font-semibold text-zinc-200">Vehicle:</span> {booking.vehicle.plateType} {booking.vehicle.serie} {booking.vehicle.sequence}</p>
                <p><span className="font-semibold text-zinc-200">Service:</span> {booking.serviceId}</p>
                <p><span className="font-semibold text-zinc-200">Date:</span> {new Date(booking.date).toLocaleDateString("fr-FR")}</p>
                <p><span className="font-semibold text-zinc-200">Time:</span> {booking.time}</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
