import Link from "next/link";

export default function ComingSoon({
  title,
  description,
  iconPath,
  homeHref = "/dashboard",
  homeLabel = "Back to dashboard",
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[1200px] items-center justify-center px-5 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path d={iconPath} />
          </svg>
        </span>

        <span className="mt-4 inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Coming soon
        </span>

        <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        <Link
          href={homeHref}
          className="mt-6 inline-flex rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
