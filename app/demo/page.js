import DashboardView from "@/app/(admin)/dashboard/DashboardView";
import { resolveDashboardRange } from "@/app/lib/dashboardRange";
import {
  DEMO_TIME_ZONE,
  DEMO_USER,
  buildDemoDashboardData,
  buildDemoNotifications,
  buildDemoWhatsApp,
} from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Dashboard — ConnectFlow",
};

export const dynamic = "force-dynamic";

export default async function DemoDashboardPage({ searchParams }) {
  const params = (await searchParams) || {};
  const now = new Date();
  const range = resolveDashboardRange(params, DEMO_TIME_ZONE, now);
  const demoNotifications = buildDemoNotifications(now);

  return (
    <DashboardView
      isDemo
      user={DEMO_USER}
      notifications={demoNotifications}
      unreadCount={demoNotifications.filter((item) => !item.readAt).length}
      canPush={false}
      whatsapp={buildDemoWhatsApp(now)}
      range={range}
      data={buildDemoDashboardData(range, now)}
      year={now.getFullYear()}
    />
  );
}
