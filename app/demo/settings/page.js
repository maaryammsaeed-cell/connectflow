import { Icon } from "@/app/components/icons";
import { DEMO_BUSINESS, DEMO_USER } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Settings — ConnectFlow",
};

function Row({ label, value }) {
  return (
    <div className="border-b border-slate-100 py-3 last:border-b-0 sm:grid sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-[11.5px] font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-[12.5px] leading-relaxed text-slate-800 sm:mt-0">
        {value || "—"}
      </dd>
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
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
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function DemoSettingsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const activeTab = params.tab === "whatsapp" ? "whatsapp" : "business";

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Configuration
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Sample business profile, WhatsApp connection and workspace details.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600">
          <Icon name="info" className="h-3.5 w-3.5" />
          Sample settings · Demo data
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href="/demo/settings"
          className={`rounded-lg px-3.5 py-2 text-[12px] font-semibold transition ${
            activeTab === "business"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Business Profile
        </a>
        <a
          href="/demo/settings?tab=whatsapp"
          className={`rounded-lg px-3.5 py-2 text-[12px] font-semibold transition ${
            activeTab === "whatsapp"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          WhatsApp
        </a>
      </div>

      {activeTab === "whatsapp" ? (
        <>
          <Section
            title="WhatsApp Connection"
            description="Sample connection status for the demo workspace."
          >
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Icon name="message" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-emerald-900">
                      WhatsApp Connected
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-emerald-700">
                      {DEMO_BUSINESS.phone} · {DEMO_BUSINESS.name}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Connected
                </span>
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-emerald-800/80">
                In the real workspace, incoming messages, templates and
                automations use this connected WhatsApp number.
              </p>
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">
              Connecting, disconnecting and changing WhatsApp settings are
              disabled in demo mode.
            </p>
          </Section>

          <Section
            title="Notification Preferences"
            description="How the team is alerted about new leads and reminders."
          >
            <dl>
              <Row label="New lead alerts" value="In-app notifications enabled" />
              <Row
                label="Appointment alerts"
                value="In-app and email notifications enabled"
              />
              <Row
                label="Reminder alerts"
                value="In-app notifications enabled"
              />
            </dl>
          </Section>
        </>
      ) : (
        <>
          <Section
            title="Business Profile"
            description="Public details used in the workspace and outgoing messages."
          >
            <dl>
              <Row label="Business name" value={DEMO_BUSINESS.name} />
              <Row label="Category" value={DEMO_BUSINESS.category} />
              <Row label="Description" value={DEMO_BUSINESS.description} />
              <Row label="Email" value={DEMO_BUSINESS.email} />
              <Row label="Phone" value={DEMO_BUSINESS.phone} />
              <Row label="Website" value={DEMO_BUSINESS.website} />
              <Row
                label="Address"
                value={`${DEMO_BUSINESS.address}, ${DEMO_BUSINESS.city}, ${DEMO_BUSINESS.country}`}
              />
              <Row
                label="Services"
                value={DEMO_BUSINESS.services.join(", ")}
              />
              <Row label="Working days" value={DEMO_BUSINESS.workingDays.join(", ")} />
              <Row
                label="Business hours"
                value={`${DEMO_BUSINESS.openTime} – ${DEMO_BUSINESS.closeTime}`}
              />
              <Row label="Time zone" value={DEMO_BUSINESS.timezone} />
              <Row label="Currency" value={DEMO_BUSINESS.currency} />
            </dl>
          </Section>

          <Section
            title="Workspace & Account"
            description="Details for this demo workspace and signed-in account."
          >
            <dl>
              <Row label="Workspace" value={DEMO_BUSINESS.name} />
              <Row label="Workspace ID" value={DEMO_BUSINESS.workspaceId} />
              <Row label="Owner" value={DEMO_BUSINESS.ownerName} />
              <Row label="Owner email" value={DEMO_BUSINESS.ownerEmail} />
              <Row label="Demo account" value={`${DEMO_USER.name} (${DEMO_USER.email})`} />
              <Row label="Role" value="Demo visitor" />
            </dl>
          </Section>
        </>
      )}

      <p className="text-[11.5px] text-slate-400">
        Settings are read-only in demo mode. Create a free account to edit your
        own workspace.
      </p>
    </div>
  );
}
