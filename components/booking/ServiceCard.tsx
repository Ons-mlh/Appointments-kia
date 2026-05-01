type ServiceCardProps = {
  title: string;
  description: string;
  duration: string;
  priceHint: string;
  selected: boolean;
  onSelect: () => void;
};

export default function ServiceCard({
  title,
  description,
  duration,
  priceHint,
  selected,
  onSelect,
}: ServiceCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "group h-full rounded-2xl p-[1px] text-left transition-all duration-300",
        selected
          ? "bg-gradient-to-br from-indigo-500 to-cyan-400 shadow-lg shadow-indigo-200"
          : "bg-slate-200/70 hover:bg-slate-300/70",
      ].join(" ")}
    >
      <div
        className={[
          "h-full rounded-[15px] bg-white p-5 transition-all duration-300",
          selected ? "ring-1 ring-indigo-100" : "group-hover:-translate-y-0.5",
        ].join(" ")}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <span
            className={[
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              selected ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500",
            ].join(" ")}
          >
            {duration}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-slate-600">{description}</p>
        <p className="text-sm font-medium text-cyan-700">{priceHint}</p>
      </div>
    </button>
  );
}
