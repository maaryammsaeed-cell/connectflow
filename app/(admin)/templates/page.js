import { redirect } from "next/navigation";
import { getAdminActor } from "@/app/lib/access";
import TemplatesView from "./TemplatesView";

export const metadata = {
  title: "Templates — ConnectFlow",
};

export default async function TemplatesPage() {
  const actor = await getAdminActor();
  if (!actor) redirect("/login?next=/templates");

  return <TemplatesView />;
}