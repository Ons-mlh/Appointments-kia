"use client";

import { useMemo, useState } from "react";

type CalendarSelectorProps = {
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
};

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function CalendarSelector({ selectedDate, onSelectDate }: CalendarSelectorProps) {
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const { label, cells } = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startPad = (firstDay.getDay() + 6) % 7;
    const daysInMonth = lastDay.getDate();

    const data: Array<{ date: Date; currentMonth: boolean }> = [];

    for (let i = startPad; i > 0; i -= 1) {
      const d = new Date(year, month, 1 - i);
      data.push({ date: d, currentMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      data.push({ date: new Date(year, month, day), currentMonth: true });
    }

    while (data.length % 7 !== 0) {
      const d = new Date(year, month, daysInMonth + (data.length % 7) + 1);
      data.push({ date: d, currentMonth: false });
    }

    const formatter = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

    return {
      label: formatter.format(firstDay),
      cells: data,
    };
  }, [viewDate]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
        >
          Prev
        </button>
        <h3 className="text-sm font-semibold capitalize text-slate-800">{label}</h3>
        <button
          type="button"
          onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
        >
          Next
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {cells.map(({ date, currentMonth }) => {
          const isToday = sameDay(date, today);
          const isSelected = selectedDate ? sameDay(date, selectedDate) : false;
          const isPast = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());

          return (
            <button
              key={date.toISOString()}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(date)}
              className={[
                "h-10 rounded-lg text-sm font-medium transition-all",
                isPast
                  ? "cursor-not-allowed bg-slate-50 text-slate-300"
                  : isSelected
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                    : isToday
                      ? "border border-indigo-300 bg-indigo-50 text-indigo-700"
                      : currentMonth
                        ? "bg-slate-50 text-slate-700 hover:bg-cyan-50"
                        : "bg-slate-50/50 text-slate-400",
              ].join(" ")}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </section>
  );
}
