"use client";

import { useState } from "react";
import { AI_RANGE_KEYS } from "@/app/lib/aiConstants";
import { formatClockInTimeZone } from "@/app/lib/dashboardRange";
import AgentLeaderboard from "./AgentLeaderboard";
import AiAssistant from "./AiAssistant";
import ConversionFunnel from "./ConversionFunnel";
import DashboardHeader from "./DashboardHeader";
import MessagesVolumeChart from "./MessagesVolumeChart";
import RecentNotifications from "./RecentNotifications";
import StatCards from "./StatCards";
import TodaysReminders from "./TodaysReminders";
import WhatsAppStatusCard from "./WhatsAppStatusCard";

function csvCell(value) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DashboardView({
  user,
  notifications = [],
  unreadCount = 0,
  canPush = false,
  whatsapp = {},
  range,
  data,
  isDemo = false,
}) {
  const [exporting, setExporting] = useState(false);

  function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      const rows = [
        ["ConnectFlow Dashboard Export"],
        ["Business", user?.businessName || ""],
        [
          "Date Range",
          `${range.fromKey} to ${range.toKey} (${range.label})`,
        ],
        ["Comparison", range.comparisonLabel],
        ["Time Zone", range.timeZone],
        [],
        ["Key Statistics"],
        ["Metric", "Value", "Change"],
      ];

      for (const stat of data?.stats || []) {
        rows.push([stat.label, stat.displayValue, stat.delta?.text || ""]);
      }

      rows.push([], ["Messages Volume"]);
      rows.push(["Period", "Received", "Sent"]);
      for (const point of data?.messages?.series || []) {
        rows.push([point.fullLabel, point.received, point.sent]);
      }
      rows.push([
        "Total",
        data?.messages?.totals?.received ?? 0,
        data?.messages?.totals?.sent ?? 0,
      ]);

      rows.push([], ["Conversion Funnel"]);
      rows.push(["Stage", "Count", "Percent"]);
      for (const stage of data?.funnel || []) {
        rows.push([stage.label, stage.count, `${stage.percent}%`]);
      }

      rows.push([], ["Agent Leaderboard"]);
      rows.push([
        "Rank",
        "Agent",
        "Conversations",
        "Appointments",
        "Won",
        "Conversion Rate",
      ]);
      for (const agent of data?.leaderboard || []) {
        rows.push([
          agent.rank,
          agent.name,
          agent.conversations,
          agent.appointments,
          agent.won,
          agent.displayConversionRate,
        ]);
      }

      rows.push([], ["Today's Reminders (live)"]);
      rows.push(["Lead", "Task", "Due Time"]);
      for (const reminder of data?.reminders || []) {
        rows.push([reminder.leadName, reminder.task, reminder.timeLabel || ""]);
      }

      downloadCsv(
        `connectflow-dashboard_${range.fromKey}_to_${range.toKey}.csv`,
        rows
      );
    } finally {
      setExporting(false);
    }
  }

  const updatedLabel = data?.generatedAt
    ? formatClockInTimeZone(data.generatedAt, range.timeZone)
    : "";

  return (
    <div className="min-h-screen bg-slate-50/80">
      <DashboardHeader
        user={user}
        range={range}
        notifications={notifications}
        unreadCount={unreadCount}
        canPush={canPush}
        onExport={handleExport}
        exporting={exporting}
        isDemo={isDemo}
      />

      <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <StatCards stats={data?.stats || []} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="min-w-0 space-y-5 xl:col-span-2">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
              <div className="min-w-0 xl:col-span-3">
                <MessagesVolumeChart data={data?.messages} />
              </div>
              <div className="min-w-0 xl:col-span-2">
                <ConversionFunnel data={data?.funnel} />
              </div>
            </div>

            <AgentLeaderboard leaderboard={data?.leaderboard || []} />
          </div>

          <div className="min-w-0 space-y-5">
            {!isDemo ? (
              <AiAssistant
                defaultRange={
                  AI_RANGE_KEYS.includes(range.key) ? range.key : "7d"
                }
              />
            ) : null}
            <RecentNotifications
              initialNotifications={notifications}
              demo={isDemo}
            />
            <WhatsAppStatusCard
              whatsapp={whatsapp}
              timeZone={range.timeZone}
              isDemo={isDemo}
            />
            <TodaysReminders
              initialReminders={data?.reminders || []}
              isDemo={isDemo}
            />
          </div>
        </div>

        <footer className="flex flex-col gap-1 border-t border-slate-200/70 pb-2 pt-4 text-[11.5px] leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Analytics follow the selected date range in {range.timeZone}.
            Reminders, notifications and WhatsApp status are live.
          </p>
          {updatedLabel ? (
            <p className="shrink-0">Last updated at {updatedLabel}</p>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
