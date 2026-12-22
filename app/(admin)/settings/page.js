import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import ComingSoon from "@/app/components/ComingSoon";

export const metadata = {
  title: "Settings — ConnectFlow",
};

const ICON =
  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H2.9a2 2 0 1 1 0-4H3a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 5.2V5a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 12h.1a2 2 0 1 1 0 4H21z";

export default async function SettingsPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/settings");

  return (
    <ComingSoon
      title="Settings"
      description="Account and business settings are coming soon. You can view your profile and availability status in My Profile."
      iconPath={ICON}
      homeHref={actor.isAdmin ? "/dashboard" : "/inbox"}
      homeLabel={actor.isAdmin ? "Back to dashboard" : "Back to My Inbox"}
    />
  );
}
