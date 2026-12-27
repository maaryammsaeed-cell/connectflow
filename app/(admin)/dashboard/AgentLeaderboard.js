import { Icon } from "@/app/components/icons";

function initials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "A"
  );
}

const RANK_STYLES = [
  "bg-amber-100 text-amber-700",
  "bg-slate-100 text-slate-600",
  "bg-orange-100 text-orange-700",
];

function rateStyle(rate) {
  if (rate === null || rate === undefined) {
    return "bg-slate-50 text-slate-500";
  }
  if (rate >= 50) return "bg-emerald-50 text-emerald-700";
  if (rate > 0) return "bg-sky-50 text-sky-700";
  return "bg-slate-50 text-slate-500";
}

export default function AgentLeaderboard({ leaderboard = [] }) {
  const agents = Array.isArray(leaderboard) ? leaderboard : [];

  return (
    <section
      aria-label="Agent leaderboard"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Agent Leaderboard
          </h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Assigned conversations and outcomes for the selected period
          </p>
        </div>
      </div>

      {agents.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-10 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <Icon name="award" className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-slate-700">
            No agent activity in this period
          </p>
          <p className="mt-1 max-w-[300px] text-[12px] leading-relaxed text-slate-500">
            Assigned conversations and their outcomes will appear here once
            your team starts working on leads.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                <th scope="col" className="pb-2.5 pl-1 pr-3 font-semibold">
                  Agent
                </th>
                <th scope="col" className="px-3 pb-2.5 text-right font-semibold">
                  Conversations
                </th>
                <th scope="col" className="px-3 pb-2.5 text-right font-semibold">
                  Appointments
                </th>
                <th scope="col" className="px-3 pb-2.5 text-right font-semibold">
                  Won
                </th>
                <th scope="col" className="pb-2.5 pl-3 pr-1 text-right font-semibold">
                  Conversion
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.map((agent, index) => (
                <tr
                  key={
                    agent.id ??
                    agent.agentId ??
                    `${agent.rank ?? ""}-${agent.name}-${index}`
                  }
                  className="transition hover:bg-slate-50/70"
                >
                  <td className="py-3 pl-1 pr-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                          RANK_STYLES[index] || "bg-slate-50 text-slate-500"
                        }`}
                      >
                        {agent.rank}
                      </span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[11.5px] font-bold text-emerald-700">
                        {initials(agent.name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[180px] truncate text-[13px] font-semibold text-slate-800">
                          {agent.name}
                        </span>
                        <span className="mt-0.5 inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">
                          {agent.isOwner ? "Owner" : "Team member"}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right text-[13px] font-semibold tabular-nums text-slate-700">
                    {agent.conversations}
                  </td>
                  <td className="px-3 py-3 text-right text-[13px] font-semibold tabular-nums text-slate-700">
                    {agent.appointments}
                  </td>
                  <td className="px-3 py-3 text-right text-[13px] font-semibold tabular-nums text-slate-700">
                    {agent.won}
                  </td>
                  <td className="py-3 pl-3 pr-1 text-right">
                    <span
                      className={`inline-flex min-w-[54px] justify-center rounded-full px-2 py-1 text-[11.5px] font-bold tabular-nums ${rateStyle(
                        agent.conversionRate
                      )}`}
                    >
                      {agent.displayConversionRate}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}