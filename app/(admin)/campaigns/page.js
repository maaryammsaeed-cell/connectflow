import { redirect } from "next/navigation";
import { getAdminActor } from "@/app/lib/access";
import CampaignsView from "./CampaignsView";

export const metadata = {
    title: "Campaigns — ConnectFlow",
};

export default async function CampaignsPage() {
    const actor = await getAdminActor();
    if (!actor) redirect("/login?next=/campaigns");

    return <CampaignsView />;
}