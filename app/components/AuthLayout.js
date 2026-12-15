import Link from "next/link";

const points = [
  "Every WhatsApp message in one shared inbox",
  "Customer records, leads and follow-ups together",
  "Your whole team working from the same screen",
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Left brand panel */}
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-900 p-12 lg:flex">
        <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-emerald-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
            CF
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            ConnectFlow
          </span>
        </Link>

        <div className="relative max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            WhatsApp CRM
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight text-white">
            Every WhatsApp lead,
            <br />
            in one shared inbox.
          </h2>
          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-sm leading-relaxed text-slate-300"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] text-emerald-300">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          © 2026 ConnectFlow · Built for small businesses
        </p>
      </aside>

      {/* Right form panel */}
      <main className="flex w-full flex-col justify-center px-5 py-12 lg:w-1/2 lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link
            href="/"
            className="mb-10 flex items-center gap-2 lg:hidden"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
              CF
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              ConnectFlow
            </span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {subtitle}
            </p>
          ) : null}

          {children}

          {footer ? (
            <div className="mt-8 text-sm text-slate-500">{footer}</div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
