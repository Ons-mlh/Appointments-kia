"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterForeignVehiclePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <main className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_520px]">
        <section className="relative min-h-[560px] overflow-hidden border border-white/10 bg-[#111]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(220,38,38,.22),transparent_22%),linear-gradient(135deg,rgba(255,255,255,.08),transparent_38%)]" />
          <div className="absolute inset-x-10 top-28 h-60 border border-white/10 bg-black/40" />
          <div className="absolute bottom-8 left-6 right-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600">Foreign vehicle</p>
            <h1 className="mt-3 text-4xl font-black leading-none md:text-6xl">Registration Request</h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-zinc-400">
              Send your details and our service team will validate eligibility before booking.
            </p>
          </div>
        </section>

        <section className="border border-white/10 bg-[#101010] p-6 shadow-sm">
          <h2 className="text-2xl font-black">Request details</h2>
          <p className="mt-2 text-sm text-zinc-400">Our support team will contact you within 48 hours.</p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <input placeholder="Owner full name" className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500" />
            <input placeholder="Email address" className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500" />
            <input placeholder="Phone number" className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500" />
            <input placeholder="Vehicle VIN" className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500" />
            <input placeholder="Country of registration" className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500 md:col-span-2" />
            <textarea placeholder="Additional notes" rows={5} className="border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-red-500 md:col-span-2" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="border border-white/10 px-4 py-3 text-sm font-bold text-white/80 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              onClick={() => router.push('/')}
              className="ml-auto bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700"
            >
              Submit request
            </button>
          </div>

          <p className="mt-6 text-xs text-zinc-600">
            Or go back to the <Link href="/" className="text-zinc-400 underline underline-offset-4">landing page</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
