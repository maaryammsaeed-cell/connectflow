import { Icon } from "@/app/components/icons";
import {
  DEMO_AUTOMATION_SETTINGS,
  DEMO_BUSINESS,
  DEMO_TEAM,
  buildDemoAutomationLogs,
} from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Automations — ConnectFlow",
};

export const dynamic = "force-dynamic";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  }).format(date);
}

function StatusPill({ enabled, onLabel = "Enabled", offLabel = "Off" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
        enabled
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          enabled ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {enabled ? onLabel : offLabel}
    </span>
  );
}

function Section({ title, description, badge, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
        {badge}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function DemoAutomationsPage() {
  const now = new Date();
  const settings = DEMO_AUTOMATION_SETTINGS;
  const logs = buildDemoAutomationLogs(now);
  const employeeNames = settings.assignment.employeeIds
    .map(
      (id) => DEMO_TEAM.find((member) => member.id === id)?.name || id
    )
    .join(", ");
  const workingDays = settings.businessHours.days
    .map((day) => DAY_LABELS[day])
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto max-w-[1300px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Messaging Automation
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Automations
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Welcome messages, away replies, keywords and lead assignment.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          Sample automations · Demo data
        </span>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-emerald-900">
              Automations are enabled for {DEMO_BUSINESS.name}
            </p>
            <p className="mt-0.5 text-[11.5px] text-emerald-700">
              WhatsApp connected · sample settings shown below.
            </p>
          </div>
          <StatusPill enabled={settings.enabled} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Section
          title="Welcome Message"
          description="Sent once to a new customer when they message first."
          badge={<StatusPill enabled={settings.welcome.enabled} />}
        >
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-[12.5px] leading-relaxed text-slate-700">
            {settings.welcome.text}
          </div>
        </Section>

        <Section
          title="Away Message"
          description="Replies automatically outside your business hours."
          badge={<StatusPill enabled={settings.away.enabled} />}
        >
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-[12.5px] leading-relaxed text-slate-700">
            {settings.away.text}
          </div>
          <p className="mt-2 text-[11.5px] text-slate-500">
            Cooldown: {settings.away.cooldownHours} hours between away replies
          </p>
        </Section>

        <Section
          title="Business Hours"
          description="Used to decide when away replies should be sent."
        >
          <dl className="grid grid-cols-1 gap-3 text-[12.5px] sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                Working Days
              </dt>
              <dd className="mt-1 font-medium text-slate-700">
                {workingDays}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                Hours
              </dt>
              <dd className="mt-1 font-medium text-slate-700">
                {settings.businessHours.open} – {settings.businessHours.close}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                Time Zone
              </dt>
              <dd className="mt-1 font-medium text-slate-700">
                {settings.timezone}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                Round Robin
              </dt>
              <dd className="mt-1 font-medium text-slate-700">
                {employeeNames}
              </dd>
            </div>
          </dl>
        </Section>

        <Section
          title="Lead Assignment"
          description="New conversations are assigned to available team members."
          badge={
            <StatusPill
              enabled={settings.assignment.enabled}
              onLabel="Round robin"
            />
          }
        >
          <ul className="space-y-2">
            {settings.assignment.employeeIds.map((id) => {
              const member = DEMO_TEAM.find((entry) => entry.id === id);
              return (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
                >
                  <span className="text-[12.5px] font-medium text-slate-700">
                    {member?.name || id}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {member?.roleLabel || "Team member"}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>

      <Section
        title="Keyword Auto-Replies"
        description="Instant answers when a customer message contains a keyword."
        badge={
          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
            {settings.keywords.length} rules
          </span>
        }
      >
        <div className="space-y-3">
          {settings.keywords.map((rule, index) => (
            <article
              key={rule.name}
              className="rounded-xl border border-slate-100 bg-slate-50/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold text-slate-800">
                      {index + 1}. {rule.name}
                </h3>
                <StatusPill enabled={rule.enabled} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">
                  Matches:
                </span>
                {rule.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="inline-flex rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-slate-600 ring-1 ring-slate-200"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-slate-600">
                {rule.replyText}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        title="Recent Activity"
        description="Latest automation events in this demo workspace."
      >
        {logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center text-[12px] text-slate-400">
            No automation activity yet
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      log.status === "success"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon name="info" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium leading-snug text-slate-700">
                      {log.detail}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-slate-400">
                      {formatWhen(log.at)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    log.status === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {log.status === "success" ? "Sent" : "Skipped"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <p className="text-[11.5px] text-slate-400">
        Automation settings are locked in demo mode. Create a free account to
        configure your own automations.
      </p>
    </div>
  );
}
