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
      link: "/demo/leads",
      readAt: null,
      createdAt: minutesAgo(4),
    },
    {
      id: "demo-notification-2",
      type: "appointment_scheduled",
      title: "Appointment scheduled",
      body: "Hamza Ali was moved to Appointment Set for Saturday at 2:00 PM.",
      link: "/demo/pipeline",
      readAt: null,
      createdAt: minutesAgo(38),
    },
    {
      id: "demo-notification-3",
      type: "reminder_assigned",
      title: "Follow-up reminder due",
      body: "Confirm bridal package details with Fatima Noor today.",
      link: "/demo/reminders",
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

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const hoursAgo = (now, hours) =>
  new Date(now.getTime() - hours * HOUR_MS).toISOString();
const daysAgo = (now, days) =>
  new Date(now.getTime() - days * DAY_MS).toISOString();
const hoursFromNow = (now, hours) =>
  new Date(now.getTime() + hours * HOUR_MS).toISOString();

export const DEMO_TEAM = [
  {
    id: "demo-agent-1",
    name: "Sara Ahmed",
    email: "sara@glowbeauty.demo",
    roleLabel: "Owner / Admin",
    isOwner: true,
    status: "Active",
    joinedLabel: "12 Jan 2025",
  },
  {
    id: "demo-agent-2",
    name: "Bilal Hussain",
    email: "bilal@glowbeauty.demo",
    roleLabel: "Sales Agent",
    isOwner: false,
    status: "Active",
    joinedLabel: "03 Mar 2025",
  },
  {
    id: "demo-agent-3",
    name: "Ayesha Khan",
    email: "ayesha@glowbeauty.demo",
    roleLabel: "Receptionist",
    isOwner: false,
    status: "Active",
    joinedLabel: "18 Apr 2025",
  },
  {
    id: "demo-agent-4",
    name: "Hassan Raza",
    email: "hassan@glowbeauty.demo",
    roleLabel: "Support Agent",
    isOwner: false,
    status: "Invited",
    joinedLabel: "Invited 2 days ago",
  },
];

export function buildDemoLeads(now = new Date()) {
  return [
    {
      id: "demo-lead-1",
      customerName: "Fatima Noor",
      customerPhone: "+92 300 1234567",
      service: "Bridal Makeup",
      source: "WhatsApp",
      stage: "Appointment Set",
      assignedTo: "Sara Ahmed",
      status: "open",
      lastContactAt: hoursAgo(now, 0.2),
      createdAt: daysAgo(now, 2),
    },
    {
      id: "demo-lead-2",
      customerName: "Hamza Ali",
      customerPhone: "+92 301 2345678",
      service: "Haircut & Beard",
      source: "WhatsApp",
      stage: "Contacted",
      assignedTo: "Bilal Hussain",
      status: "open",
      lastContactAt: hoursAgo(now, 1.5),
      createdAt: daysAgo(now, 1),
    },
    {
      id: "demo-lead-3",
      customerName: "Ayesha Malik",
      customerPhone: "+92 302 3456789",
      service: "Party Makeup",
      source: "Instagram",
      stage: "Interested",
      assignedTo: "Sara Ahmed",
      status: "open",
      lastContactAt: hoursAgo(now, 3),
      createdAt: daysAgo(now, 3),
    },
    {
      id: "demo-lead-4",
      customerName: "Zainab Khan",
      customerPhone: "+92 303 4567890",
      service: "Bridal Makeup",
      source: "WhatsApp",
      stage: "New Lead",
      assignedTo: "",
      status: "open",
      lastContactAt: hoursAgo(now, 0.6),
      createdAt: hoursAgo(now, 0.6),
    },
    {
      id: "demo-lead-5",
      customerName: "Usman Tariq",
      customerPhone: "+92 304 5678901",
      service: "Groom Styling",
      source: "Walk-in",
      stage: "Appointment Set",
      assignedTo: "Bilal Hussain",
      status: "open",
      lastContactAt: hoursAgo(now, 5),
      createdAt: daysAgo(now, 4),
    },
    {
      id: "demo-lead-6",
      customerName: "Hira Shahid",
      customerPhone: "+92 305 6789012",
      service: "Facial & Skin Care",
      source: "Website",
      stage: "Follow-up",
      assignedTo: "Ayesha Khan",
      status: "open",
      lastContactAt: daysAgo(now, 1),
      createdAt: daysAgo(now, 5),
    },
    {
      id: "demo-lead-7",
      customerName: "Sana Javed",
      customerPhone: "+92 306 7890123",
      service: "Bridal Makeup",
      source: "Referral",
      stage: "Won",
      assignedTo: "Sara Ahmed",
      status: "open",
      lastContactAt: daysAgo(now, 0.4),
      createdAt: daysAgo(now, 8),
    },
    {
      id: "demo-lead-8",
      customerName: "Ahmed Raza",
      customerPhone: "+92 307 8901234",
      service: "Hair Color",
      source: "WhatsApp",
      stage: "Contacted",
      assignedTo: "Ayesha Khan",
      status: "open",
      lastContactAt: hoursAgo(now, 7),
      createdAt: daysAgo(now, 2),
    },
    {
      id: "demo-lead-9",
      customerName: "Maryam Nawaz",
      customerPhone: "+92 308 9012345",
      service: "Bridal Makeup",
      source: "Instagram",
      stage: "New Lead",
      assignedTo: "",
      status: "open",
      lastContactAt: hoursAgo(now, 1.2),
      createdAt: hoursAgo(now, 1.2),
    },
    {
      id: "demo-lead-10",
      customerName: "Omar Farooq",
      customerPhone: "+92 309 0123456",
      service: "Haircut & Beard",
      source: "WhatsApp",
      stage: "Lost",
      assignedTo: "Bilal Hussain",
      status: "resolved",
      lastContactAt: daysAgo(now, 3),
      createdAt: daysAgo(now, 6),
    },
    {
      id: "demo-lead-11",
      customerName: "Nimra Aslam",
      customerPhone: "+92 310 1234567",
      service: "Party Makeup",
      source: "WhatsApp",
      stage: "Won",
      assignedTo: "Bilal Hussain",
      status: "open",
      lastContactAt: daysAgo(now, 1.5),
      createdAt: daysAgo(now, 7),
    },
    {
      id: "demo-lead-12",
      customerName: "Danish Ali",
      customerPhone: "+92 311 2345678",
      service: "Facial & Skin Care",
      source: "Website",
      stage: "Interested",
      assignedTo: "Sara Ahmed",
      status: "open",
      lastContactAt: hoursAgo(now, 9),
      createdAt: daysAgo(now, 4),
    },
  ];
}

export function buildDemoConversations(now = new Date()) {
  return [
    {
      id: "demo-conv-1",
      customerName: "Fatima Noor",
      customerPhone: "+92 300 1234567",
      stage: "Appointment Set",
      assignedTo: "Sara Ahmed",
      unreadCount: 2,
      status: "open",
      lastMessage: "Can we do 11 AM instead?",
      lastMessageAt: hoursAgo(now, 0.2),
      messages: [
        {
          id: "demo-msg-1",
          direction: "in",
          body: "Hi! I want to book bridal makeup for next Saturday.",
          at: hoursAgo(now, 2.4),
        },
        {
          id: "demo-msg-2",
          direction: "out",
          body: "Hi Fatima! Congratulations. Our bridal package includes hair, makeup and draping. Which time works for you?",
          at: hoursAgo(now, 2.1),
        },
        {
          id: "demo-msg-3",
          direction: "in",
          body: "That sounds great. Is 2 PM available?",
          at: hoursAgo(now, 1.6),
        },
        {
          id: "demo-msg-4",
          direction: "out",
          body: "Yes, Saturday 2 PM is available. I have reserved it for you.",
          at: hoursAgo(now, 1.1),
        },
        {
          id: "demo-msg-5",
          direction: "in",
          body: "Can we do 11 AM instead?",
          at: hoursAgo(now, 0.2),
        },
      ],
    },
    {
      id: "demo-conv-2",
      customerName: "Hamza Ali",
      customerPhone: "+92 301 2345678",
      stage: "Contacted",
      assignedTo: "Bilal Hussain",
      unreadCount: 1,
      status: "open",
      lastMessage: "What are your evening timings?",
      lastMessageAt: hoursAgo(now, 1.5),
      messages: [
        {
          id: "demo-msg-6",
          direction: "in",
          body: "Assalam o Alaikum, do you have a slot for haircut and beard trim today?",
          at: hoursAgo(now, 2.2),
        },
        {
          id: "demo-msg-7",
          direction: "out",
          body: "Walaikum Assalam! Yes, we have a few slots open today. What time would you prefer?",
          at: hoursAgo(now, 2),
        },
        {
          id: "demo-msg-8",
          direction: "in",
          body: "What are your evening timings?",
          at: hoursAgo(now, 1.5),
        },
      ],
    },
    {
      id: "demo-conv-3",
      customerName: "Ayesha Malik",
      customerPhone: "+92 302 3456789",
      stage: "Interested",
      assignedTo: "Sara Ahmed",
      unreadCount: 0,
      status: "open",
      lastMessage: "Please share the party makeup price.",
      lastMessageAt: hoursAgo(now, 3),
      messages: [
        {
          id: "demo-msg-9",
          direction: "in",
          body: "Hi, I need party makeup for a family event next week.",
          at: hoursAgo(now, 3.4),
        },
        {
          id: "demo-msg-10",
          direction: "out",
          body: "Sure! Our party makeup package includes base, eyes, lips and setting spray.",
          at: hoursAgo(now, 3.2),
        },
        {
          id: "demo-msg-11",
          direction: "in",
          body: "Please share the party makeup price.",
          at: hoursAgo(now, 3),
        },
      ],
    },
    {
      id: "demo-conv-4",
      customerName: "Zainab Khan",
      customerPhone: "+92 303 4567890",
      stage: "New Lead",
      assignedTo: "",
      unreadCount: 1,
      status: "open",
      lastMessage: "Are you available for bridal makeup on the 14th?",
      lastMessageAt: hoursAgo(now, 0.6),
      messages: [
        {
          id: "demo-msg-12",
          direction: "in",
          body: "Hello! Are you available for bridal makeup on the 14th?",
          at: hoursAgo(now, 0.6),
        },
      ],
    },
    {
      id: "demo-conv-5",
      customerName: "Sana Javed",
      customerPhone: "+92 306 7890123",
      stage: "Won",
      assignedTo: "Sara Ahmed",
      unreadCount: 0,
      status: "open",
      lastMessage: "Thank you! Everything was perfect.",
      lastMessageAt: daysAgo(now, 0.4),
      messages: [
        {
          id: "demo-msg-13",
          direction: "out",
          body: "Thank you for booking with Glow Beauty Studio. See you on Saturday!",
          at: daysAgo(now, 0.8),
        },
        {
          id: "demo-msg-14",
          direction: "in",
          body: "Thank you! Everything was perfect.",
          at: daysAgo(now, 0.4),
        },
      ],
    },
  ];
}

export function buildDemoReminders(now = new Date()) {
  return [
    {
      id: "demo-rem-1",
      leadName: "Fatima Noor",
      task: "Confirm bridal package details",
      whenLabel: "Today, 2:00 PM",
      group: "today",
      dueAt: hoursFromNow(now, 2),
    },
    {
      id: "demo-rem-2",
      leadName: "Hamza Ali",
      task: "Send studio location pin",
      whenLabel: "Today, 3:30 PM",
      group: "today",
      dueAt: hoursFromNow(now, 3.5),
    },
    {
      id: "demo-rem-3",
      leadName: "Hira Shahid",
      task: "Follow up about facial package",
      whenLabel: "Yesterday, 5:00 PM",
      group: "overdue",
      dueAt: hoursAgo(now, 20),
    },
    {
      id: "demo-rem-4",
      leadName: "Sana Javed",
      task: "Appointment confirmation call",
      whenLabel: "Tomorrow, 11:00 AM",
      group: "upcoming",
      dueAt: hoursFromNow(now, 22),
    },
  ];
}

export const DEMO_AUTOMATION_SETTINGS = {
  enabled: true,
  timezone: "Asia/Karachi",
  businessHours: {
    days: [1, 2, 3, 4, 5, 6],
    open: "10:00",
    close: "18:00",
  },
  welcome: {
    enabled: true,
    text: "Hi! Thanks for messaging Glow Beauty Studio. Our team will reply shortly.",
  },
  away: {
    enabled: true,
    text: "We're away right now. We'll get back to you during business hours (10 AM – 6 PM).",
    cooldownHours: 12,
  },
  keywords: [
    {
      name: "Bridal packages",
      enabled: true,
      keywords: ["bridal", "wedding"],
      matchType: "contains",
      replyText:
        "Our bridal packages start from PKR 35,000. Would you like to check availability?",
    },
    {
      name: "Price list",
      enabled: true,
      keywords: ["price", "rate", "charges"],
      matchType: "contains",
      replyText:
        "Here is our latest price list. A team member can help you choose the right service.",
    },
  ],
  assignment: {
    enabled: true,
    strategy: "round_robin",
    employeeIds: ["demo-agent-1", "demo-agent-2", "demo-agent-3"],
  },
};

export function buildDemoAutomationLogs(now = new Date()) {
  return [
    {
      id: "demo-log-1",
      type: "welcome",
      status: "success",
      detail: "Welcome message sent to Zainab Khan",
      at: hoursAgo(now, 0.6),
    },
    {
      id: "demo-log-2",
      type: "keyword",
      status: "success",
      detail: "Auto-reply sent for keyword “bridal” to Maryam Nawaz",
      at: hoursAgo(now, 1.2),
    },
    {
      id: "demo-log-3",
      type: "assignment",
      status: "success",
      detail: "Conversation assigned to Bilal Hussain (round robin)",
      at: hoursAgo(now, 1.6),
    },
    {
      id: "demo-log-4",
      type: "away",
      status: "success",
      detail: "Away message sent to Omar Farooq",
      at: daysAgo(now, 1.1),
    },
    {
      id: "demo-log-5",
      type: "welcome",
      status: "skipped",
      detail: "Welcome message skipped — customer already messaged today",
      at: daysAgo(now, 1.4),
    },
  ];
}

export const DEMO_BUSINESS = {
  name: "Glow Beauty Studio",
  category: "Beauty & Salon",
  email: "hello@glowbeauty.demo",
  phone: "+92 300 1234567",
  website: "www.glowbeauty.demo",
  address: "12-C, Main Boulevard, Gulberg III",
  city: "Lahore",
  country: "Pakistan",
  timezone: "Asia/Karachi",
  currency: "PKR - Pakistani Rupee",
  description:
    "Bridal makeup, party makeup, hair styling and skin care services for every occasion.",
  services: [
    "Bridal Makeup",
    "Party Makeup",
    "Haircut & Beard",
    "Hair Color",
    "Facial & Skin Care",
    "Groom Styling",
  ],
  workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  openTime: "10:00",
  closeTime: "18:00",
  workspaceId: "DEMO-4821",
  ownerName: "Sara Ahmed",
  ownerEmail: "sara@glowbeauty.demo",
  joinedLabel: "12 Jan 2025",
};
