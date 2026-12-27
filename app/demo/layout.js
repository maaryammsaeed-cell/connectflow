import Link from "next/link";
import AdminSidebar from "@/app/components/AdminSidebar";
import { DEMO_USER } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Dashboard — ConnectFlow",
  description:
    "Explore ConnectFlow with sample data. No login required and no real business data is shown.",
};

const demoUser = {
  name: DEMO_USER.name,
  email: DEMO_USER.email,
  businessName: DEMO_USER.businessName,
  role: "admin",
};

export default function DemoLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar
        user={demoUser}
        counts={{ inbox: 4 }}
        basePath="/demo"
        demoMode
      />
      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-emerald-700 px-4 pl-14 sm:pl-16 lg:pl-4">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
            Demo Mode · Sample data only
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-white/25 px-2.5 py-1.5 text-[11px] font-semibold text-white/90 transition hover:bg-white/10"
            >
              Back to website
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Create free account
            </Link>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
