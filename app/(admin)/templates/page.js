import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import ComingSoon from "@/app/components/ComingSoon";

export const metadata = {
  title: "Templates — ConnectFlow",
};

const ICON =
  "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8";

export default async function TemplatesPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/templates");

  return (
    <ComingSoon
      title="Templates"
      description="Ready-made reply templates are coming soon so you can respond to customers faster."
      iconPath={ICON}
      homeHref={actor.isAdmin ? "/dashboard" : "/inbox"}
      homeLabel={actor.isAdmin ? "Back to dashboard" : "Back to My Inbox"}
    />
  );
}
