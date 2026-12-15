const steps = ["Account", "Email code", "Dashboard"];

export default function AuthSteps({ current = 1 }) {
  return (
    <ol className="mt-6 flex items-center gap-2 text-xs font-medium">
      {steps.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;

        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                done
                  ? "bg-emerald-600 text-white"
                  : active
                    ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
                    : "bg-slate-100 text-slate-400"
              }`}
            >
              {done ? "✓" : step}
            </span>
            <span
              className={
                done || active ? "text-slate-700" : "text-slate-400"
              }
            >
              {label}
            </span>
            {index < steps.length - 1 ? (
              <span
                className={`h-px flex-1 ${
                  done ? "bg-emerald-300" : "bg-slate-200"
                }`}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
