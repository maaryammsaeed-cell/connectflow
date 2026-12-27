import { Icon } from "@/app/components/icons";
import { INBOX_STAGES } from "@/app/lib/inbox";
import { buildDemoLeads } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Pipeline — ConnectFlow",
};

const STAGE_DOT = {
  "New Lead": "bg-sky-500",
  Contacted: "bg-indigo-500",
  Interested: "bg-amber-500",
  "Appointment Set": "bg-violet-500",
  "Follow-up": "bg-teal-500",
  Won: "bg-emerald-500",
  Lost: "bg-slate-400",
};

const AVATAR_STYLES = [
  "bg-emerald-50 text-emerald-700",
  "bg-sky-50 text-sky-700",
  "bg-violet-50 text-violet-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
];

function initials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "L"
  );
}

export default function DemoPipelinePage() {
  const now = new Date();
  const leads = buildDemoLeads(now);
  const stages = Array.isArray(INBOX_STAGES) ? INBOX_STAGES : [];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Lead Pipeline
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Pipeline
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Track every lead from first message to won customer.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          Sample pipeline · {leads.length} leads
        </span>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-3">
        {stages.map((stage) => {
          const stageLeads = leads.filter((lead) => lead.stage === stage);
          return (
            <section
              key={stage}
              className="flex w-[260px] shrink-0 flex-col rounded-2xl border border-slate-200/80 bg-slate-100/60"
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      STAGE_DOT[stage] || "bg-slate-400"
                    }`}
                  />
                  <h2 className="text-[12.5px] font-semibold text-slate-700">
                    {stage}
                  </h2>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-500 shadow-sm">
                  {stageLeads.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 px-3 pb-3">
                {stageLeads.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white/60 px-3 py-6 text-center text-[11.5px] text-slate-400">
                    No leads in this stage
                  </div>
                ) : (
                  stageLeads.map((lead, index) => (
                    <article
                      key={lead.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                            AVATAR_STYLES[index % AVATAR_STYLES.length]
                          }`}
                        >
                          {initials(lead.customerName)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold text-slate-800">
                            {lead.customerName}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {lead.service}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {lead.source}
                        </span>
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          {lead.assignedTo || "Unassigned"}
                        </span>
                      </div>
                      <p className="mt-2.5 text-[10.5px] text-slate-400">
                        {lead.customerPhone}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-[11.5px] text-slate-400">
        Moving leads between stages is disabled in demo mode.
      </p>
    </div>
  );
}
