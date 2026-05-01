type TimeSlotPickerProps = {
  slots: string[];
  selectedSlot: string | null;
  onSelect: (slot: string) => void;
};

export default function TimeSlotPicker({ slots, selectedSlot, onSelect }: TimeSlotPickerProps) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Available time slots</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {slots.map((slot) => {
          const active = selectedSlot === slot;
          return (
            <button
              key={slot}
              type="button"
              onClick={() => onSelect(slot)}
              className={[
                "rounded-xl border px-3 py-3 text-sm font-semibold transition-all",
                active
                  ? "border-indigo-500 bg-indigo-600 text-white shadow-md shadow-indigo-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50",
              ].join(" ")}
            >
              {slot}
            </button>
          );
        })}
      </div>
    </div>
  );
}
