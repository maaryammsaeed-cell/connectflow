import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import { getDashboardData } from "@/app/lib/dashboardData";
import { resolveDashboardRange } from "@/app/lib/dashboardRange";
import { serializeNotification } from "@/app/lib/notificationView";
import { publicWhatsAppStatus } from "@/app/lib/whatsapp";
import Notification from "@/app/models/Notification";
import DashboardView from "./DashboardView";

export const metadata = {
  title: "Dashboard — ConnectFlow",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }) {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/dashboard");
  }

  // Employees ka home My Inbox hai
  if (!actor.isAdmin) {
    redirect("/inbox");
  }

  const user = actor.user;

  if (!user.onboardingComplete) {
    redirect("/onboarding");
  }

  // Next.js 15 passes searchParams as a Promise — await it before reading.
  const params = (await searchParams) || {};
  const timeZone = actor.business?.timezone || "Asia/Karachi";
  const now = new Date();
  const range = resolveDashboardRange(params, timeZone, now);

  const notificationScope = {
    businessId: actor.businessId,
    recipientId: user._id,
    inApp: true,
  };

  const [data, notificationDocs, unreadCount] = await Promise.all([
    getDashboardData(actor, range, now),
    Notification.find(notificationScope)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Notification.countDocuments({
      ...notificationScope,
      readAt: null,
    }),
  ]);

  const notifications = notificationDocs.map(serializeNotification);
  const whatsapp = publicWhatsAppStatus(actor.business || {});

  return (
    <DashboardView
      user={{
        name: user.name,
        email: user.email,
        businessName: actor.business?.name || "",
        firstName: String(user.name || "Admin").trim().split(/\s+/)[0],
      }}
      notifications={notifications}
      unreadCount={unreadCount}
      canPush={Boolean(actor.isAdmin)}
      whatsapp={whatsapp}
      range={range}
      data={data}
      year={now.getFullYear()}
    />
  );
}
