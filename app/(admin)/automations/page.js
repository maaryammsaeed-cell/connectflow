import { redirect } from "next/navigation";
import { getActor, listTeam } from "@/app/lib/access";
import { connectDB } from "@/app/lib/db";
import { isWhatsAppConnected } from "@/app/lib/whatsapp";
import { serializeAutomationSettings } from "@/app/lib/automationDefaults";
import AutomationLog from "@/app/models/AutomationLog";
import AutomationSettings from "@/app/models/AutomationSettings";
import AutomationsView from "./AutomationsView";

export const metadata = {
  title: "Automations — ConnectFlow",
};

const plain = (value) => JSON.parse(JSON.stringify(value));

export default async function AutomationsPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/automations");
  if (actor.isAdmin && !actor.user.onboardingComplete) {
    redirect("/onboarding");
  }
  if (!actor.isAdmin) redirect("/dashboard");

  await connectDB();

  const [doc, team, logs] = await Promise.all([
    AutomationSettings.findOne({ businessId: actor.businessId }).lean(),
    listTeam(actor.businessId),
    AutomationLog.find({ businessId: actor.businessId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  return (
    <AutomationsView
      initialSettings={plain(
        serializeAutomationSettings(doc, actor.business?.timezone)
      )}
      team={plain(
        team.map((member) => ({ id: String(member.id), name: member.name }))
      )}
      logs={plain(
        logs.map((log) => ({
          id: String(log._id),
          type: log.type || "",
          status: log.status || "",
          detail: log.detail || "",
          error: log.error || "",
          createdAt: log.createdAt
            ? new Date(log.createdAt).toISOString()
            : null,
        }))
      )}
      whatsappConnected={isWhatsAppConnected(actor.business)}
    />
  );
}