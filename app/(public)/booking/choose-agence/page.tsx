"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

const Map = dynamic(() => import("../../../components/Map"), { ssr: false });

type Agency = {
  id: string;
  name: string;
  position: [number, number];
  address: string;
  city: string;
  distance: string;
  availableSlots: number;
  nextSlot: string;
  services: string[];
};

const AGENCIES: Agency[] = [
  {
    id: "agence-tunis-nord",
    name: "KIA Tunis Nord",
    position: [36.844, 10.274],
    address: "Route de La Marsa, Les Berges du Lac",
    city: "Tunis",
    distance: "4.8 km",
    availableSlots: 9,
    nextSlot: "Today 14:30",
    services: ["Maintenance", "Diagnostics", "Warranty"],
  },
  {
    id: "agence-charguia",
    name: "KIA Charguia",
    position: [36.835, 10.201],
    address: "Zone industrielle Charguia I",
    city: "Ariana",
    distance: "7.2 km",
    availableSlots: 4,
    nextSlot: "Tomorrow 09:30",
    services: ["Body repair", "Maintenance", "Parts"],
  },
  {
    id: "agence-sousse",
    name: "KIA Sousse",
    position: [35.8256, 10.6084],
    address: "Avenue Yasser Arafat",
    city: "Sousse",
    distance: "118 km",
    availableSlots: 0,
    nextSlot: "Fully booked",
    services: ["Maintenance", "Diagnostics"],
  },
];

export default function ChooseAgencePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...AGENCIES].sort((a, b) => b.availableSlots - a.availableSlots),
    [],
  );
  const selected = sorted.find((agency) => agency.id === selectedId);

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <main className="mx-auto grid w-full max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[1fr_420px]">
        <section className="relative min-h-155 overflow-hidden border border-white/10 bg-[#111]">
          <section className="relative h-155 border border-white/10 bg-[#111]">
            <Map agencies={sorted} />
          </section>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_45%_45%,rgba(220,38,38,0.28),transparent_5%),linear-gradient(115deg,transparent_0_18%,rgba(255,255,255,0.05)_18%_19%,transparent_19%_36%,rgba(255,255,255,0.04)_36%_37%,transparent_37%_100%)]" />
          <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:44px_44px]" />
          <div className="relative flex h-full min-h-155 flex-col justify-between p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">
                Tunisia network
              </p>
              <h1 className="mt-3 max-w-xl text-4xl font-black tracking-tight md:text-6xl">
                Choose Agence
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-zinc-400">
                Pick the closest Kia service center with available workshop
                capacity.
              </p>
            </div>

            <div className="grid max-w-xl gap-3 sm:grid-cols-3">
              {["Certified service", "Live slots", "KIA warranty"].map(
                (item) => (
                  <div
                    key={item}
                    className="border border-white/10 bg-black/60 p-4"
                  >
                    <span className="block h-2 w-2 bg-red-600" />
                    <p className="mt-3 text-sm font-semibold">{item}</p>
                  </div>
                ),
              )}
            </div>
          </div>
        </section>

        <section className="border border-white/10 bg-[#101010] p-5">
          <header className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-500">
              Step 2
            </p>
            <h2 className="mt-2 text-2xl font-bold">Select Preferred Agence</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Agencies are sorted by live availability.
            </p>
          </header>

          <div className="space-y-3">
            {sorted.map((agency) => (
              <button
                type="button"
                key={agency.id}
                onClick={() => setSelectedId(agency.id)}
                className={[
                  "w-full border p-4 text-left transition",
                  selectedId === agency.id
                    ? "border-red-600 bg-red-600/10"
                    : "border-white/10 bg-[#151515] hover:border-white/25",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold">{agency.name}</h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {agency.address}
                    </p>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
                      {agency.city} - {agency.distance}
                    </p>
                  </div>
                  <span
                    className={[
                      "shrink-0 px-2.5 py-1 text-xs font-bold",
                      agency.availableSlots > 0
                        ? "bg-red-600 text-white"
                        : "bg-zinc-800 text-zinc-400",
                    ].join(" ")}
                  >
                    {agency.availableSlots > 0
                      ? `${agency.availableSlots} slots`
                      : "Full"}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {agency.services.map((service) => (
                    <span
                      key={service}
                      className="border border-white/10 px-2 py-1 text-[11px] text-zinc-400"
                    >
                      {service}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs text-zinc-500">
                  Next slot: {agency.nextSlot}
                </p>
              </button>
            ))}
          </div>

          <Link
            href={selected ? `/booking?agence=${selected.id}` : "#"}
            aria-disabled={!selected}
            className={[
              "mt-5 flex w-full items-center justify-center px-5 py-3 text-sm font-bold transition",
              selected
                ? "bg-red-600 text-white hover:bg-red-700"
                : "pointer-events-none bg-zinc-800 text-zinc-500",
            ].join(" ")}
          >
            Continue to booking
          </Link>
        </section>
      </main>
    </div>
  );
}
