import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import ComingSoon from "@/app/components/ComingSoon";

export const metadata = {
  title: "Contacts — ConnectFlow",
};

const ICON =
  "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75";

export default async function ContactsPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/contacts");

  return (
    <ComingSoon
      title="Contacts"
      description="The customer contacts directory is coming soon. For now, you can view your assigned customers and conversations in My Inbox and Assigned Leads."
      iconPath={ICON}
      homeHref={actor.isAdmin ? "/dashboard" : "/inbox"}
      homeLabel={actor.isAdmin ? "Back to dashboard" : "Back to My Inbox"}
    />
  );
}
