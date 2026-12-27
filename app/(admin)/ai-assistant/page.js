import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import { aiResetInfo } from "@/app/lib/aiAgent";
import {
  AI_DAILY_ADMIN_LIMIT,
  AI_DEFAULT_RANGE,
  AI_RANGE_KEYS,
} from "@/app/lib/aiConstants";
import { connectDB } from "@/app/lib/db";
import { isValidTimeZone } from "@/app/lib/dashboardRange";
import AiUsage from "@/app/models/AiUsage";
import AiAssistantView from "./AiAssistantView";

export const metadata = {
  title: "Ask AI — ConnectFlow",
};

export const dynamic = "force-dynamic";

export default async function AiAssistantPage({ searchParams }) {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/ai-assistant");
  }
  if (!actor.isAdmin) {
    redirect("/inbox");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  await connectDB();

  const params = (await searchParams) || {};
  const requestedRange = typeof params.range === "string" ? params.range : "";
  const defaultRange = AI_RANGE_KEYS.includes(requestedRange)
    ? requestedRange
    : AI_DEFAULT_RANGE;

  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);
  const timeZone = isValidTimeZone(actor.business?.timezone)
    ? actor.business.timezone
    : "Asia/Karachi";

  const usage = await AiUsage.findOne({
    dayKey,
    scope: `admin:${actor.user._id}`,
  }).lean();
  const { resetLabel } = aiResetInfo(timeZone, now);

  const remaining = Math.max(
    0,
    AI_DAILY_ADMIN_LIMIT - (Number(usage?.count) || 0)
  );
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  return (
    <AiAssistantView
      adminName={actor.user.name || "Admin"}
      businessName={actor.business?.name || "Your business"}
      timeZone={timeZone}
      todayLabel={todayLabel}
      defaultRange={defaultRange}
      initialRemaining={remaining}
      dailyLimit={AI_DAILY_ADMIN_LIMIT}
      resetLabel={resetLabel}
    />
  );
}
