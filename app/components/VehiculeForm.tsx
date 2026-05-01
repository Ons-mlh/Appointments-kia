"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ScannerModal from "./ScannerModal";

type VehicleDraft = {
  plateType: string;
  serie: string;
  sequence: string;
  vin: string;
};

type FormErrors = {
  serie?: string;
  sequence?: string;
  vin?: string;
};

const KIA_VIN_PREFIXES = ["KNA", "KNB", "U5Y", "U5X"];
const STORAGE_KEY = "kia-booking-draft";

function parseOCRMatricule(raw: string): { type: string; serie: string; sequence: string } {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  const typeIndex = parts.findIndex((p) => /^[A-Z]+$/i.test(p));
  const numbers = parts.filter((_, i) => i !== typeIndex);

  return {
    type: typeIndex !== -1 ? parts[typeIndex].toUpperCase() : "TUN",
    serie: numbers[0] ?? "",
    sequence: numbers[1] ?? "",
  };
}

function getStoredVehicleDraft(): Partial<VehicleDraft> {
  if (typeof window === "undefined") return {};

  const draft = window.sessionStorage.getItem(STORAGE_KEY);
  if (!draft) return {};

  try {
    return JSON.parse(draft) as Partial<VehicleDraft>;
  } catch {
    window.sessionStorage.removeItem(STORAGE_KEY);
    return {};
  }
}

export default function VehiculeForm() {
  const router = useRouter();
  const [storedVehicleDraft] = useState<Partial<VehicleDraft>>(getStoredVehicleDraft);

  const [plateType, setPlateType] = useState(() => storedVehicleDraft.plateType ?? "TUN");
  const [serie, setSerie] = useState(() => storedVehicleDraft.serie ?? "");
  const [sequence, setSequence] = useState(() => storedVehicleDraft.sequence ?? "");
  const [vin, setVin] = useState(() => storedVehicleDraft.vin ?? "");
  const [openScanner, setOpenScanner] = useState(false);
  const [scannerRun, setScannerRun] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});

  const matricule = serie && sequence ? `${plateType} ${serie} ${sequence}` : "";

  const handleSerieChange = (val: string) => {
    setSerie(val);
    if (errors.serie) setErrors((prev) => ({ ...prev, serie: undefined }));
  };

  const handleSequenceChange = (val: string) => {
    setSequence(val);
    if (errors.sequence) setErrors((prev) => ({ ...prev, sequence: undefined }));
  };

  const handleVinChange = (val: string) => {
    setVin(val.toUpperCase().slice(0, 17));
    if (errors.vin) setErrors((prev) => ({ ...prev, vin: undefined }));
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!serie.trim()) nextErrors.serie = "Series is required";
    else if (!/^\d+$/.test(serie)) nextErrors.serie = "Series must be numeric";

    if (!sequence.trim()) nextErrors.sequence = "Sequence is required";
    else if (!/^\d+$/.test(sequence)) nextErrors.sequence = "Sequence must be numeric";

    if (vin.length !== 17) nextErrors.vin = "VIN must be exactly 17 characters";
    else if (!KIA_VIN_PREFIXES.some((p) => vin.startsWith(p))) {
      nextErrors.vin = `VIN must start with a valid KIA prefix (${KIA_VIN_PREFIXES.join(", ")})`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleContinue = () => {
    if (!validate()) return;

    const vehicleDraft = {
      plateType,
      serie: serie.trim(),
      sequence: sequence.trim(),
      vin: vin.trim(),
    };

    try {
      const existingDraft = window.sessionStorage.getItem(STORAGE_KEY);
      const parsedDraft = existingDraft ? JSON.parse(existingDraft) : {};
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...parsedDraft, ...vehicleDraft })
      );
    } catch {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(vehicleDraft));
    }

    const params = new URLSearchParams(vehicleDraft);
    router.push(`/booking?${params.toString()}`);
  };

  const openFreshScanner = () => {
    setScannerRun((run) => run + 1);
    setOpenScanner(true);
  };

  const handleScanResult = (result: { matricule: string; vin: string }) => {
    const parsed = parseOCRMatricule(result.matricule);
    setPlateType(parsed.type);
    setSerie(parsed.serie);
    setSequence(parsed.sequence);
    setVin(result.vin.toUpperCase().slice(0, 17));
    setErrors({});
    setOpenScanner(false);
  };

  const inputCls = (hasError?: string) =>
    [
      "w-full border bg-[#121212] px-3 py-3 text-sm font-medium text-white outline-none transition placeholder:text-zinc-600",
      hasError ? "border-red-500 focus:border-red-500" : "border-white/10 focus:border-red-500",
    ].join(" ");

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <main className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_520px]">
        <section className="relative hidden min-h-[620px] overflow-hidden border border-white/10 bg-[#111] lg:block">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.04),transparent),radial-gradient(circle_at_45%_30%,rgba(220,38,38,.24),transparent_23%)]" />
          <div className="absolute inset-x-8 top-20 h-[360px] overflow-hidden border border-white/10 bg-[#090909] shadow-[0_60px_120px_rgba(0,0,0,.8)]">
            <Image
              src="/kia-voiture.png"
              alt="Kia vehicle"
              fill
              priority
              sizes="(min-width: 1024px) 680px, 0px"
              className="object-cover object-center opacity-90"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.05),rgba(0,0,0,0.82)),linear-gradient(90deg,rgba(0,0,0,0.55),transparent_55%)]" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-red-600/80" />
          </div>
          <div className="absolute inset-x-10 top-[360px] h-24 bg-black/50 blur-2xl" />
          <div className="absolute bottom-10 left-8 right-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">Step 1</p>
            <h1 className="mt-3 text-5xl font-black leading-none">Identify Your KIA</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-zinc-400">
              Enter your plate and chassis number, or scan your registration document with OCR.
            </p>
          </div>
        </section>

        <section className="border border-white/10 bg-[#101010] p-5 shadow-[0_0_80px_rgba(0,0,0,0.45)] md:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">Vehicle information</p>
          <h1 className="mt-2 text-3xl font-black lg:hidden">Identify Your KIA</h1>

          <button
            type="button"
            onClick={openFreshScanner}
            className="group mt-6 flex w-full items-center justify-between border border-white/10 bg-[#171717] px-5 py-5 text-left transition hover:border-red-600/70"
          >
            <div className="flex items-center gap-4">
              <span className="grid h-11 w-11 place-items-center bg-red-600/15 text-red-500">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6" aria-hidden>
                  <path d="M4 7V5a1 1 0 0 1 1-1h2" />
                  <path d="M20 7V5a1 1 0 0 0-1-1h-2" />
                  <path d="M4 17v2a1 1 0 0 0 1 1h2" />
                  <path d="M20 17v2a1 1 0 0 1-1 1h-2" />
                  <rect x="6.5" y="8" width="11" height="8" rx="1" />
                </svg>
              </span>
              <div>
                <p className="text-lg font-bold text-zinc-100">{vin || matricule ? "Scan again" : "Scan registration card"}</p>
                <p className="mt-1 text-xs text-zinc-500">Extract plate and VIN from camera or photo upload.</p>
              </div>
            </div>
            <span className="text-xl text-zinc-500 transition group-hover:text-red-500" aria-hidden>{">"}</span>
          </button>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-white/10" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">Or Manual Entry</p>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <fieldset className="mb-8 border-none p-0">
            <legend className="mb-4 text-xl font-black">Matricule Number</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">Type</span>
                <select
                  value={plateType}
                  onChange={(e) => setPlateType(e.target.value)}
                  className="w-full border border-white/10 bg-[#121212] px-3 py-3 text-sm font-medium text-white outline-none transition focus:border-red-500"
                >
                  <option value="TUN">TUN</option>
                  <option value="RS">RS</option>
                  <option value="CD">CD</option>
                  <option value="ZI">ZI</option>
                  <option value="PE">PE</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">Series</span>
                <input type="text" inputMode="numeric" value={serie} onChange={(e) => handleSerieChange(e.target.value)} placeholder="185" className={inputCls(errors.serie)} />
                {errors.serie && <p className="mt-1 text-xs text-red-500" role="alert">{errors.serie}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">Sequence</span>
                <input type="text" inputMode="numeric" value={sequence} onChange={(e) => handleSequenceChange(e.target.value)} placeholder="5632" className={inputCls(errors.sequence)} />
                {errors.sequence && <p className="mt-1 text-xs text-red-500" role="alert">{errors.sequence}</p>}
              </label>
            </div>
            <p className="mt-3 text-xs text-zinc-600">
              Formatted value: <span className="font-mono">{matricule || "-"}</span>
            </p>
          </fieldset>

          <fieldset className="border-none p-0">
            <legend className="mb-4 text-xl font-black">Chassis Number (VIN)</legend>
            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">17-character VIN</span>
              <input type="text" value={vin} onChange={(e) => handleVinChange(e.target.value)} placeholder="KNAFX412BC6000000" maxLength={17} className={[inputCls(errors.vin), "tracking-[0.08em]"].join(" ")} />
              {errors.vin && <p className="mt-1 text-xs text-red-500" role="alert">{errors.vin}</p>}
            </label>

            <p className="mt-2 text-xs text-zinc-400">
              {vin.length} / 17 characters
              {vin.length === 17 && <span className="ml-2 font-medium text-green-500">OK</span>}
            </p>
            <p className="mt-1 text-xs text-zinc-600">Found on your registration document or the lower corner of the windshield.</p>
          </fieldset>

          <button
            type="button"
            onClick={handleContinue}
            className="mt-8 inline-flex w-full items-center justify-center bg-red-600 px-5 py-4 text-sm font-bold text-white transition hover:bg-red-700 active:bg-red-800"
          >
            Continue
          </button>

          <button
            type="button"
            onClick={() => router.push("/register-foreign-vehicle")}
            className="mt-4 flex w-full items-center justify-between border border-white/10 bg-[#171717] px-4 py-3 text-sm font-bold text-white transition hover:border-red-600/70 hover:bg-[#1f1f1f]"
          >
            Request foreign vehicle registration <span aria-hidden>{">"}</span>
          </button>
        </section>
      </main>

      {openScanner && (
        <ScannerModal key={scannerRun} onClose={() => setOpenScanner(false)} onResult={handleScanResult} />
      )}
    </div>
  );
}
