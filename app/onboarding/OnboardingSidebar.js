const STEPS = [
  { n: 1, title: "Business Information", text: "Tell us about your business" },
  { n: 2, title: "Business Setup", text: "Setup your business details" },
  { n: 3, title: "WhatsApp Integration", text: "Coming soon" },
];

export default function OnboardingSidebar({ step, onSelect }) {
  const flowStep = Math.min(step, 2);
  const percent = Math.round((flowStep / 2) * 100);

  return (
    <aside className="hidden lg:fixed lg:left-0 lg:top-[65px] lg:z-20 lg:block lg:h-[calc(100vh-65px)] lg:w-[280px] lg:overflow-y-auto lg:border-r lg:border-slate-200 lg:bg-white lg:px-4 lg:py-6">
      <div className="mb-6 px-1">
        <p className="text-sm font-medium text-slate-600">Setup Progress</p>
        <p className="mt-1 text-3xl font-bold text-emerald-700">
          {percent}%{" "}
          <span className="text-sm font-medium text-slate-500">Complete</span>
        </p>
        <div className="mt-2 h-2 w-full rounded-full bg-slate-200">
          <div
            className="h-2 rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">{flowStep} of 2 steps completed</p>
      </div>

      <ol className="space-y-1">
        {STEPS.map((item, index) => {
          const active = step === item.n;
          const done = step > item.n;

          return (
            <li key={item.n}>
              <button
                type="button"
                onClick={() => onSelect?.(item.n)}
                className={`w-full text-left transition ${
                  active
                    ? "rounded-xl bg-emerald-50 ring-1 ring-emerald-100"
                    : "rounded-xl hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start gap-3 px-3 py-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      active || done
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {done ? "✓" : item.n}
                  </span>
                  <span>
                    <span
                      className={`block text-sm font-semibold ${
                        active ? "text-emerald-800" : "text-slate-700"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {item.text}
                    </span>
                  </span>
                </div>
              </button>

              {index < STEPS.length - 1 ? (
                <div className="ml-7 h-4 border-l border-dashed border-slate-300" />
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
          🎧 Need Help?
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          We&apos;re here to help you set up your business.
        </p>
        <a
          href="mailto:support@connectflow.app"
          className="mt-3 block rounded-xl border border-emerald-600 px-3 py-2 text-center text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
        >
          Contact Support
        </a>
      </div>
    </aside>
  );
}