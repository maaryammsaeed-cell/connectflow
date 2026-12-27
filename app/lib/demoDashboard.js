// Hardcoded sample data for the public "Try Demo Dashboard" mode.
// This module never touches the database, so demo visitors can never see
// real tenant data and the demo works even without a login session.

export const DEMO_TIME_ZONE = "Asia/Karachi";

export const DEMO_USER = {
  name: "Demo Admin",
  email: "demo@connectflow.app",
  businessName: "Glow Beauty Studio",
  firstName: "Demo",
};

const RECEIVED_PATTERN = [45, 38, 52, 41, 36, 48, 44, 50, 47, 39, 43, 49];
const SENT_PATTERN = [42, 35, 48, 39, 33, 45, 40, 46, 44, 36, 41, 47];

const sum = (values) => values.reduce((total, value) => total + value, 0);

export function buildDemoDashboardData(range, now = new Date()) {
  const series = range.buckets.map((bucket, index) => ({
    label: bucket.label,
    fullLabel: bucket.fullLabel,
    received: RECEIVED_PATTERN[index % RECEIVED_PATTERN.length],
    sent: SENT_PATTERN[index % SENT_PATTERN.length],
  }));

  return {
    generatedAt: now.toISOString(),
    stats: [
      {
        key: "conversations",
        label: "Total Conversations",
        value: 142,
        displayValue: "142",
        delta: { direction: "up", text: "12.5% vs previous period" },
      },
      {
        key: "leads",
        label: "New Leads",
        value: 48,
        displayValue: "48",
        delta: { direction: "up", text: "8.3% vs previous period" },
      },
      {
        key: "appointments",
        label: "Appointments Set",
        value: 23,
        displayValue: "23",
        delta: { direction: "up", text: "15.2% vs previous period" },
      },
      {
        key: "customers",
        label: "Customers",
        value: 18,
        displayValue: "18",
        delta: { direction: "up", text: "20.1% vs previous period" },
      },
      {
        key: "conversion",
        label: "Conversion Rate",
        value: 37.5,
        displayValue: "37.5%",
        delta: { direction: "up", text: "3.2% vs previous period" },
      },
    ],
    messages: {
      bucketUnit: range.bucketUnit,
      totals: {
        received: sum(series.map((point) => point.received)),
        sent: sum(series.map((point) => point.sent)),
      },
      series,
    },
    funnel: [
      { key: "new", label: "New Leads", count: 48, displayCount: "48", percent: 100 },
      { key: "contacted", label: "Contacted", count: 38, displayCount: "38", percent: 79 },
      { key: "appointment", label: "Appointment Set", count: 23, displayCount: "23", percent: 48 },
      { key: "won", label: "Won", count: 18, displayCount: "18", percent: 38 },
    ],
    leaderboard: [
      {
        rank: 1,
        id: "demo-agent-1",
        name: "Sara Ahmed",
        isOwner: true,
        conversations: 45,
        appointments: 20,
        won: 15,
        conversionRate: 33.3,
        displayConversionRate: "33.3%",
      },
      {
        rank: 2,
        id: "demo-agent-2",
        name: "Bilal Hussain",
        isOwner: false,
        conversations: 38,
        appointments: 15,
        won: 10,
        conversionRate: 26.3,
        displayConversionRate: "26.3%",
      },
      {
        rank: 3,
        id: "demo-agent-3",
        name: "Ayesha Khan",
        isOwner: false,
        conversations: 28,
        appointments: 8,
        won: 5,
        conversionRate: 17.9,
        displayConversionRate: "17.9%",
      },
    ],
    reminders: [
      {
        leadName: "Fatima Noor",
        task: "Confirm bridal package details",
        timeLabel: "Today, 2:00 PM",
      },
      {
        leadName: "Hamza Ali",
        task: "Send appointment location",
        timeLabel: "Today, 3:30 PM",
      },
    ],
  };
}

export function buildDemoNotifications(now = new Date()) {
  const minutesAgo = (minutes) =>
    new Date(now.getTime() - minutes * 60 * 1000).toISOString();

  return [
    {
      id: "demo-notification-1",
      type: "lead_created",
      title: "New lead received",
      body: "Fatima Noor messaged about bridal makeup for next weekend.",
      link: "/leads",
      readAt: null,
      createdAt: minutesAgo(4),
    },
    {
      id: "demo-notification-2",
      type: "appointment_scheduled",
      title: "Appointment scheduled",
      body: "Hamza Ali was moved to Appointment Set for Saturday at 2:00 PM.",
      link: "/pipeline",
      readAt: null,
      createdAt: minutesAgo(38),
    },
    {
      id: "demo-notification-3",
      type: "reminder_assigned",
      title: "Follow-up reminder due",
      body: "Confirm bridal package details with Fatima Noor today.",
      link: "/reminders",
      readAt: minutesAgo(180),
      createdAt: minutesAgo(180),
    },
  ];
}

export function buildDemoWhatsApp(now = new Date()) {
  const connectedAt = new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000);
  return {
    connected: true,
    displayPhoneNumber: "+92 300 1234567",
    verifiedName: "Glow Beauty Studio",
    connectedAt: connectedAt.toISOString(),
  };
}
