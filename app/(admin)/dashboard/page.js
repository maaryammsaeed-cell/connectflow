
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

  const params = (await searchParams) || {};

  // ==========================================
  // STEP 1: DEMO MODE DETECTION
  // ==========================================
  const isDemo = params.demo === "true"; // ?demo=true URL param enables demo data
  // ==========================================

  const timeZone = actor.business?.timezone || "Asia/Karachi";
  const now = new Date();
  const range = resolveDashboardRange(params, timeZone, now);

  const notificationScope = {
    businessId: actor.businessId,
    recipientId: user._id,
    inApp: true,
  };

  const [data, notificationDocs, unreadCount] = await Promise.all([
    isDemo
      ? {
          stats: [
            { key: "conversations", label: "Total Conversations", value: 142, displayValue: "142", delta: { direction: "up", text: "12.5% vs previous" } },
            { key: "leads", label: "New Leads", value: 48, displayValue: "48", delta: { direction: "up", text: "8.3% vs previous" } },
            { key: "appointments", label: "Appointments Set", value: 23, displayValue: "23", delta: { direction: "up", text: "15.2% vs previous" } },
            { key: "customers", label: "Customers", value: 18, displayValue: "18", delta: { direction: "up", text: "20.1% vs previous" } },
            { key: "conversion", label: "Conversion Rate", value: 4.2, displayValue: "4.2%", delta: { direction: "up", text: "1.2% vs previous" } },
          ],
          messages: {
            bucketUnit: "day",
            totals: { received: 342, sent: 288 },
            series: [
              { label: "Today", fullLabel: "Oct 25", received: 45, sent: 42 },
              { label: "Yesterday", fullLabel: "Oct 24", received: 38, sent: 35 },
              { label: "Oct 23", fullLabel: "Oct 23", received: 52, sent: 48 },
              { label: "Oct 22", fullLabel: "Oct 22", received: 41, sent: 39 },
              { label: "Oct 21", fullLabel: "Oct 21", received: 36, sent: 33 },
              { label: "Oct 20", fullLabel: "Oct 20", received: 48, sent: 45 },
            ],
          },
          funnel: [
            { key: "new", label: "New Leads", count: 48, displayCount: "48", percent: 100 },
            { key: "contacted", label: "Contacted", count: 38, displayCount: "38", percent: 79 },
            { key: "appointment", label: "Appointment Set", count: 23, displayCount: "23", percent: 48 },
            { key: "won", label: "Won", count: 18, displayCount: "18", percent: 38 },
          ],
          leaderboard: [
            { rank: 1, name: "Sara Ahmed", isOwner: true, conversations: 45, appointments: 20, won: 15, displayConversionRate: "33.3%" },
            { rank: 2, name: "Bilal Hussain", isOwner: false, conversations: 38, appointments: 15, won: 10, displayConversionRate: "26.3%" },
            { rank: 3, name: "New Employee", isOwner: false, conversations: 28, appointments: 8, won: 5, displayConversionRate: "17.9%" },
          ],
          reminders: [
            { leadName: "Fatima Noor", task: "Confirm bridal package details", timeLabel: "Today, 2:00 PM" },
            { leadName: "Hamza Ali", task: "Send appointment location", timeLabel: "Today, 3:30 PM" },
          ],
          generatedAt: now.toISOString(),
        }
      : await getDashboardData(actor, range, now),
    Notification.find(notificationScope)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Notification.countDocuments({
      ...notificationScope,
      readAt: null,
    }),
  ]);

  const notifications = data.isDemo ? [] : notificationDocs.map(serializeNotification);
  // When isDemo, data already has stats/messages/funnel/leaderboard/reminders
  // When real, data comes from getDashboardData with those fields

  const whatsapp = publicWhatsAppStatus(actor.business || {});

  return (
    <DashboardView
      isDemo={isDemo}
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