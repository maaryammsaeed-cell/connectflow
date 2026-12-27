import { Icon } from "@/app/components/icons";
import { buildDemoLeads } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Leads — ConnectFlow",
};

export const dynamic = "force-dynamic";

const STAGE_STYLES = {
  "New Lead": "bg-sky-50 text-sky-700",
  Contacted: "bg-indigo-50 text-indigo-700",
  Interested: "bg-amber-50 text-amber-700",
  "Appointment Set": "bg-violet-50 text-violet-700",
  "Follow-up": "bg-teal-50 text-teal-700",
  Won: "bg-emerald-50 text-emerald-700",
  Lost: "bg-slate-100 text-slate-600",
};

const SOURCE_STYLES = {
  WhatsApp: "bg-teal-50 text-teal-700",
  Instagram: "bg-pink-50 text-pink-700",
  Facebook: "bg-blue-50 text-blue-700",
  Website: "bg-indigo-50 text-indigo-700",
  "Walk-in": "bg-amber-50 text-amber-700",
  Referral: "bg-violet-50 text-violet-700",
  Manual: "bg-slate-100 text-slate-600",
  Other: "bg-slate-100 text-slate-600",
};

function relativeTime(value, now) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "—";
  const diff = Math.max(0, now.getTime() - time);
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function DemoLeadsPage() {
  const now = new Date();
  const leads = buildDemoLeads(now);
  const count = (stage) => leads.filter((lead) => lead.stage === stage).length;

  const stats = [
    {
      label: "Total Leads",
      value: leads.length,
      delta: "+4 this week",
      icon: "users",
      tone: "bg-violet-50 text-violet-600",
    },
    {
      label: "New Leads",
      value: count("New Lead"),
      delta: "+2 today",
      icon: "userPlus",
      tone: "bg-sky-50 text-sky-600",
    },
    {
      label: "Interested",
      value: count("Interested"),
      delta: "+1 this week",
      icon: "userCheck",
      tone: "bg-amber-50 text-amber-600",
    },
    {
      label: "Appointments Set",
      value: count("Appointment Set"),
      delta: "+2 today",
      icon: "calendarCheck",
      tone: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Customer Records
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Leads
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Every inquiry and customer record in one place.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          Sample data · {leads.length} leads
        </span>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}
              >
                <Icon name={stat.icon} className="h-5 w-5" />
              </span>
              <h2 className="text-[13px] font-medium text-slate-600">
                {stat.label}
              </h2>
            </div>
            <p className="mt-4 text-[28px] font-bold leading-none tracking-tight text-slate-900">
              {stat.value}
            </p>
            <p className="mt-3 text-[11.5px] font-semibold text-emerald-600">
              {stat.delta}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            All Leads
          </h2>
          <span className="text-[11.5px] text-slate-400">
            Adding and editing leads is disabled in demo mode
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Service</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 font-semibold">Assigned To</th>
                <th className="px-4 py-3 text-right font-semibold">
                  Last Contact
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="text-[13px] font-semibold text-slate-800">
                      {lead.customerName}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">
                      {lead.customerPhone}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-[12.5px] text-slate-600">
                    {lead.service}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                        SOURCE_STYLES[lead.source] || SOURCE_STYLES.Other
                      }`}
                    >
                      {lead.source}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                        STAGE_STYLES[lead.stage] || STAGE_STYLES["New Lead"]
                      }`}
                    >
                      {lead.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-[12.5px] text-slate-600">
                    {lead.assignedTo || "Unassigned"}
                  </td>
                  <td className="px-4 py-3.5 text-right text-[12px] font-medium text-slate-500">
                    {relativeTime(lead.lastContactAt, now)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
