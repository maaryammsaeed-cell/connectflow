import Link from "next/link";

const features = [
  {
    icon: "💬",
    title: "Shared Inbox",
    text: "All your WhatsApp messages in one place — on one screen for your whole team.",
  },
  {
    icon: "👤",
    title: "Customer Records",
    text: "Name, number, notes and past conversations — all in one customer profile.",
  },
  {
    icon: "📊",
    title: "Lead Pipeline",
    text: "New → Contacted → Won. The status of every lead, clear and simple.",
  },
  {
    icon: "🤝",
    title: "Team Assignment",
    text: "Assign a customer to a receptionist or agent — so no task gets left behind.",
  },
  {
    icon: "⏰",
    title: "Follow-up Reminders",
    text: "Stop forgetting to get back in touch with a customer.",
  },
  {
    icon: "📈",
    title: "Reports",
    text: "How many leads came in, how many were won — your business numbers at a glance.",
  },
];

const steps = [
  {
    n: "1",
    title: "Register",
    text: "Create your business account in 2 minutes.",
  },
  {
    n: "2",
    title: "Connect WhatsApp",
    text: "Link your business number through Meta's official API.",
  },
  {
    n: "3",
    title: "Manage",
    text: "Messages, customers and leads — all from one dashboard.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* ---------- Navbar ---------- */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              CF
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              ConnectFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-emerald-600">
              Features
            </a>
            <a href="#how" className="hover:text-emerald-600">
              How it works
            </a>
            <a href="#pricing" className="hover:text-emerald-600">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-emerald-100 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              WhatsApp CRM · For small businesses
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-slate-900 md:text-5xl">
              Never <span className="text-emerald-600">miss</span> a customer
              who messages you on WhatsApp
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 md:text-lg">
              ConnectFlow brings your WhatsApp messages, customers, leads and
              follow-ups into a single dashboard — so every inquiry gets a
              timely reply and no sale slips away.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Create a free account
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Login
              </Link>
              <a
                href="/dashboard?demo=true"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-emerald-50 px-6 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                Try Demo Dashboard
              </a>
            </div>
          </div>

          {/* Fake inbox preview */}
          <div className="relative">
            <div className="absolute -inset-6 rounded-full bg-emerald-100/70 blur-3xl" />
            <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                  AR
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Ali Raza</p>
                  <p className="flex items-center gap-1 text-xs text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    online
                  </p>
                </div>
              </div>

              <div className="space-y-3 py-4">
                <div className="max-w-[80%] rounded-xl rounded-tl-sm bg-slate-100 px-3 py-2 text-sm text-slate-700">
                  Hello, is an appointment available tomorrow?
                </div>
                <div className="ml-auto max-w-[80%] rounded-xl rounded-tr-sm bg-emerald-600 px-3 py-2 text-sm text-white">
                  Hello! Yes, of course — 11:00 AM or 3:00 PM?
                </div>
                <div className="max-w-[80%] rounded-xl rounded-tl-sm bg-slate-100 px-3 py-2 text-sm text-slate-700">
                  11:00 AM works. Thank you!
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="flex-1 text-sm text-slate-400">
                  Type a message...
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  ➤
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="border-y border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 py-10 sm:grid-cols-3">
          {[
            ["3x", "Faster replies — no message missed"],
            ["100%", "Messages and customers in one place"],
            ["0", "Leads left without a follow-up"],
          ].map(([big, small]) => (
            <div key={small} className="text-center">
              <p className="text-3xl font-bold text-emerald-600">{big}</p>
              <p className="mt-1 text-sm text-slate-600">{small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Everything in one place
          </h2>
          <p className="mt-3 text-slate-600">
            From the WhatsApp inbox to the sales pipeline — everything you need
            to run your business is in ConnectFlow.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                {f.icon}
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {f.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              How it works
            </h2>
            <p className="mt-3 text-slate-600">
              Three simple steps — and your WhatsApp business is organized.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.n}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-20">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-14 text-center">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
          <h2 className="relative text-3xl font-bold text-white md:text-4xl">
            Get your WhatsApp sales organized today
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-slate-300">
            Create a free account and see how ConnectFlow saves your team time.
          </p>
          <Link
            href="/signup"
            className="relative mt-8 inline-block rounded-xl bg-emerald-500 px-7 py-3 text-sm font-semibold text-white hover:bg-emerald-400"
          >
            Start free
          </Link>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white">
              CF
            </span>
            <span className="font-semibold text-slate-700">ConnectFlow</span>
            <span>· © 2026</span>
          </div>
          <div className="flex gap-6">
            <a href="#features" className="hover:text-emerald-600">
              Features
            </a>
            <a href="#how" className="hover:text-emerald-600">
              How it works
            </a>
            <Link href="/login" className="hover:text-emerald-600">
              Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}