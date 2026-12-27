import { Icon } from "@/app/components/icons";
import { DEMO_BUSINESS, DEMO_TEAM } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Team — ConnectFlow",
};

function initials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "T"
  );
}

const STATUS_STYLES = {
  Active: "bg-emerald-50 text-emerald-700",
  Invited: "bg-amber-50 text-amber-700",
  Deactivated: "bg-slate-100 text-slate-500",
};

const AVATAR_STYLES = [
  "bg-emerald-100 text-emerald-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
];

export default function DemoTeamPage() {
  const activeCount = DEMO_TEAM.filter((member) => member.status === "Active").length;
  const invitedCount = DEMO_TEAM.filter(
    (member) => member.status === "Invited"
  ).length;

  const stats = [
    {
      label: "Total Members",
      value: DEMO_TEAM.length,
      icon: "users",
      tone: "bg-violet-50 text-violet-600",
    },
    {
      label: "Active",
      value: activeCount,
      icon: "userCheck",
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Invited",
      value: invitedCount,
      icon: "userPlus",
      tone: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="mx-auto max-w-[1300px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Workspace
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Team
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            People working in {DEMO_BUSINESS.name}.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          Sample team · Demo data
        </span>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Team Members
          </h2>
          <span className="text-[11.5px] text-slate-400">
            Inviting and editing team members is disabled in demo mode
          </span>
        </div>

        <ul className="divide-y divide-slate-100">
          {DEMO_TEAM.map((member, index) => (
            <li
              key={member.id}
              className="flex flex-wrap items-center gap-3 px-5 py-4"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                  AVATAR_STYLES[index % AVATAR_STYLES.length]
                }`}
              >
                {initials(member.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-slate-800">
                  {member.name}
                </p>
                <p className="truncate text-[11.5px] text-slate-500">
                  {member.email}
                </p>
              </div>
              <div className="hidden min-w-[130px] sm:block">
                <p className="text-[12.5px] font-medium text-slate-700">
                  {member.roleLabel}
                </p>
                <p className="text-[11px] text-slate-400">
                  {member.isOwner ? "Workspace owner" : "Team member"}
                </p>
              </div>
              <div className="hidden min-w-[120px] md:block">
                <p className="text-[12px] font-medium text-slate-600">
                  {member.joinedLabel}
                </p>
              </div>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  STATUS_STYLES[member.status] || STATUS_STYLES.Deactivated
                }`}
              >
                {member.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-[11.5px] text-slate-400">
        Team actions are locked in demo mode. Create a free account to manage
        your own team.
      </p>
    </div>
  );
}
