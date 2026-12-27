import { Icon } from "@/app/components/icons";
import { buildDemoReminders } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Reminders — ConnectFlow",
};

export const dynamic = "force-dynamic";

const GROUPS = [
  {
    key: "overdue",
    title: "Overdue",
    subtitle: "Needs attention",
    tone: "border-rose-100 bg-rose-50/60 text-rose-700",
  },
  {
    key: "today",
    title: "Today",
    subtitle: "Due today",
    tone: "border-amber-100 bg-amber-50/60 text-amber-700",
  },
  {
    key: "upcoming",
    title: "Upcoming",
    subtitle: "Scheduled next",
    tone: "border-sky-100 bg-sky-50/60 text-sky-700",
  },
];

export default function DemoRemindersPage() {
  const now = new Date();
  const reminders = buildDemoReminders(now);
  const todayCount = reminders.filter((item) => item.group === "today").length;
  const overdueCount = reminders.filter(
    (item) => item.group === "overdue"
  ).length;

  return (
    <div className="mx-auto max-w-[1300px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Follow-ups
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Reminders
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Never forget to get back in touch with a customer.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          {todayCount} due today · {overdueCount} overdue
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {GROUPS.map((group) => {
          const items = reminders.filter((item) => item.group === group.key);
          return (
            <section
              key={group.key}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                    {group.title}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-slate-500">
                    {group.subtitle}
                  </p>
                </div>
                <span
                  className={`inline-flex min-w-6 items-center justify-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${group.tone}`}
                >
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center text-[12px] text-slate-400">
                  Nothing here
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {items.map((reminder) => (
                    <li
                      key={reminder.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                    >
                      <button
                        type="button"
                        disabled
                        title="Completing reminders is disabled in demo mode"
                        aria-label={`Mark "${reminder.task}" as done`}
                        className="mt-0.5 flex h-[18px] w-[18px] shrink-0 cursor-not-allowed items-center justify-center rounded-md border border-slate-300 bg-white opacity-60"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold leading-snug text-slate-800">
                          {reminder.task}
                        </p>
                        <p className="mt-1 text-[11.5px] font-medium text-slate-600">
                          {reminder.leadName}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Icon name="clock" className="h-3 w-3 text-slate-400" />
                          {reminder.whenLabel}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <p className="text-[11.5px] text-slate-400">
        Completing, editing and adding reminders is disabled in demo mode.
      </p>
    </div>
  );
}
