type SuccessScreenProps = {
  bookingRef: string;
  service: string;
  dateLabel: string;
  time: string;
  agent: string;
  vehicleLabel: string;
  onGoToAppointments: () => void;
};

export default function SuccessScreen({
  bookingRef,
  service,
  dateLabel,
  time,
  agent,
  vehicleLabel,
  onGoToAppointments,
}: SuccessScreenProps) {
  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-200 bg-white p-6 shadow-xl shadow-emerald-100 md:p-10">
      <div className="mb-6 flex items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-emerald-500 text-2xl text-white">✓</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-emerald-700">Booking Confirmed</p>
          <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">Your appointment is locked in</h2>
        </div>
      </div>

      <div className="grid gap-4 rounded-2xl bg-slate-50 p-5 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Reference</p>
          <p className="mt-1 font-semibold text-slate-900">{bookingRef}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Vehicle</p>
          <p className="mt-1 font-semibold text-slate-900">{vehicleLabel}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Service</p>
          <p className="mt-1 font-semibold text-slate-900">{service}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Advisor</p>
          <p className="mt-1 font-semibold text-slate-900">{agent}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Date</p>
          <p className="mt-1 font-semibold text-slate-900">{dateLabel}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Time</p>
          <p className="mt-1 font-semibold text-slate-900">{time}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onGoToAppointments}
        className="mt-8 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        Go to my appointments
      </button>
    </div>
  );
}
