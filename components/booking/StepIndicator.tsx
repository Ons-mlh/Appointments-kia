type StepIndicatorProps = {
  steps: string[];
  currentStep: number;
};

export default function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-4 shadow-sm backdrop-blur-sm md:p-6">
      <ol className="grid grid-cols-2 gap-3 md:grid-cols-5 md:gap-4">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isDone = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;

          return (
            <li key={step} className="flex items-center gap-3">
              <div
                className={[
                  "grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm font-semibold transition-all",
                  isDone
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : isActive
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                      : "border-slate-300 bg-white text-slate-500",
                ].join(" ")}
              >
                {isDone ? "✓" : stepNumber}
              </div>
              <div className="min-w-0">
                <p
                  className={[
                    "truncate text-xs font-semibold uppercase tracking-wide",
                    isActive ? "text-indigo-700" : "text-slate-500",
                  ].join(" ")}
                >
                  Step {stepNumber}
                </p>
                <p className="truncate text-sm font-medium text-slate-700">{step}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
