import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import LogoutButton from "./LogoutButton";

export const metadata = {
  title: "Dashboard — ConnectFlow",
};

const quickCards = [
  {
    icon: "💬",
    title: "Shared Inbox",
    value: "0",
    label: "open conversations",
  },
  {
    icon: "👤",
    title: "Customers",
    value: "0",
    label: "saved contacts",
  },
  {
    icon: "📊",
    title: "Leads",
    value: "0",
    label: "in pipeline",
  },
];

function initialsOf(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/dashboard");
  }

  await connectDB();
  const user = await User.findById(session.id).lean();

  if (!user) {
    redirect("/login");
  }
  if (!user.onboardingComplete) {
  redirect("/onboarding");
}

  const firstName = user.name.split(" ")[0];
  const joined = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
              CF
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              ConnectFlow
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                {initialsOf(user.name)}
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-slate-900">
                  {user.name}
                </span>
                <span className="block text-xs text-slate-500">
                  {user.email}
                </span>
              </span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        {/* Greeting */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {firstName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Your account is ready. Here is what is happening today.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Email verified
          </span>
        </div>

        {/* Quick stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {quickCards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-base">
                  {card.icon}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Soon
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {card.value}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">{card.label}</p>
              <p className="mt-3 text-xs font-medium text-slate-400">
                {card.title}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* Account panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <h2 className="text-base font-semibold text-slate-900">
              Your account
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Login details used for this workspace.
            </p>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Full name</dt>
                <dd className="font-medium text-slate-900">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Member since</dt>
                <dd className="font-medium text-slate-900">{joined}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Email status</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Verified
                </dd>
              </div>
            </dl>
          </section>

          {/* Next step */}
          <section className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white">
            <h2 className="text-base font-semibold">Next step</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Connect your WhatsApp Business number to start receiving messages
              in your shared inbox.
            </p>
            <span className="mt-5 inline-flex rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
              WhatsApp API setup — coming soon
            </span>
          </section>
        </div>
      </main>
    </div>
  );
}
