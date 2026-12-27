import { redirect } from "next/navigation";
import { getActor, listTeam } from "@/app/lib/access";
import { connectDB } from "@/app/lib/db";
import { isWhatsAppConnected } from "@/app/lib/whatsapp";
import { serializeAutomationSettings } from "@/app/lib/automationDefaults";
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

  const [doc, team] = await Promise.all([
    AutomationSettings.findOne({ businessId: actor.businessId }).lean(),
    listTeam(actor.businessId),
  ]);

  return (
    <AutomationsView
      initialSettings={plain(
        serializeAutomationSettings(doc, actor.business?.timezone)
      )}
      team={plain(
        team.map((member) => ({ id: String(member.id), name: member.name }))
      )}
      whatsappConnected={isWhatsAppConnected(actor.business)}
    />
  );
}