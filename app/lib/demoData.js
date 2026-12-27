// app/lib/demoData.js
export const demoStats = [
  { key: "conversations", label: "Total Conversations", value: 142, delta: { direction: "up", text: "12.5% vs previous" } },
  { key: "leads", label: "New Leads", value: 48, delta: { direction: "up", text: "8.3% vs previous" } },
  { key: "appointments", label: "Appointments Set", value: 23, delta: { direction: "up", text: "15.2% vs previous" } },
  { key: "customers", label: "Customers", value: 18, delta: { direction: "up", text: "20.1% vs previous" } },
  { key: "conversion", label: "Conversion Rate", value: "4.2%", delta: { direction: "up", text: "1.2% vs previous" } },
];

export const demoMessages = {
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
};

export const demoFunnel = [
  { key: "new", label: "New Leads", count: 48, displayCount: "48", percent: 100 },
  { key: "contacted", label: "Contacted", count: 38, displayCount: "38", percent: 79 },
  { key: "appointment", label: "Appointment Set", count: 23, displayCount: "23", percent: 48 },
  { key: "won", label: "Won", count: 18, displayCount: "18", percent: 38 },
];

export const demoLeaderboard = [
  { rank: 1, name: "Sara Ahmed", isOwner: true, conversations: 45, appointments: 20, won: 15, displayConversionRate: "33.3%" },
  { rank: 2, name: "Bilal Hussain", isOwner: false, conversations: 38, appointments: 15, won: 10, displayConversionRate: "26.3%" },
  { rank: 3, name: "New Employee", isOwner: false, conversations: 28, appointments: 8, won: 5, displayConversionRate: "17.9%" },
];

export const demoReminders = [
  { leadName: "Fatima Noor", task: "Confirm bridal package details", timeLabel: "Today, 2:00 PM" },
  { leadName: "Hamza Ali", task: "Send appointment location", timeLabel: "Today, 3:30 PM" },
];