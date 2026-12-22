import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import ComingSoon from "@/app/components/ComingSoon";

export const metadata = {
  title: "Reminders — ConnectFlow",
};

const ICON =
  "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0";

export default async function RemindersPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/reminders");

  return (
    <ComingSoon
      title="Reminders"
      description="A dedicated reminders page is coming soon. For now, you can set reminders from the right-hand panel of any conversation using 'Create reminder'."
      iconPath={ICON}
      homeHref={actor.isAdmin ? "/dashboard" : "/inbox"}
      homeLabel={actor.isAdmin ? "Back to dashboard" : "Back to My Inbox"}
    />
  );
}
