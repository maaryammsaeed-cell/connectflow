import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import {
  AI_DAILY_ADMIN_LIMIT,
  AI_DAILY_GLOBAL_LIMIT,
  AI_DEFAULT_RANGE,
  AI_MAX_QUESTION_CHARS,
  AI_RANGE_KEYS,
} from "@/app/lib/aiConstants";
import {
  AiError,
  aiResetInfo,
  getAiConfig,
  runAssistant,
} from "@/app/lib/aiAgent";
import { createAiToolContext } from "@/app/lib/aiTools";
import { connectDB } from "@/app/lib/db";
import { isValidTimeZone } from "@/app/lib/dashboardRange";
import { limitKey } from "@/app/lib/rateLimit";
import AiUsage from "@/app/models/AiUsage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function reserveDailyQuestion(scope, dayKey, limit) {
  const filter = { dayKey, scope, count: { $lt: limit } };
  const update = { $inc: { count: 1 } };

  try {
    const doc = await AiUsage.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "after",
      lean: true,
      setDefaultsOnInsert: false,
    });
    if (doc) return { allowed: true, used: Number(doc.count) || 1 };
    return { allowed: false, used: limit };
  } catch (error) {
    if (error?.code !== 11000) throw error;

    // Someone else inserted the counter first, or it already reached the limit.
    const doc = await AiUsage.findOneAndUpdate(filter, update, {
      returnDocument: "after",
      lean: true,
    });
    if (doc) return { allowed: true, used: Number(doc.count) || 1 };
    return { allowed: false, used: limit };
  }
}

async function releaseDailyQuestion(scope, dayKey) {
  try {
    await AiUsage.updateOne(
      { dayKey, scope, count: { $gt: 0 } },
      { $inc: { count: -1 } }
    );
  } catch (error) {
    console.error(
      "AI quota rollback failed:",
      error?.message || error
    );
  }
}

export async function POST(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);
  if (!actor.isAdmin) {
    return jsonError("The AI assistant is available to admins only.", 403);
  }
  if (!actor.user?.onboardingComplete) {
    return jsonError("Please complete onboarding first.", 403);
  }

  if (!getAiConfig()) {
    console.error(
      "AI assistant is not configured: missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN."
    );
    return jsonError("The AI assistant is not configured yet.", 503, {
      code: "AI_NOT_CONFIGURED",
    });
  }

  const body = await readJson(request);
  const question =
    typeof body.question === "string"
      ? body.question.replace(/\s+/g, " ").trim()
      : "";

  if (!question) return jsonError("Please enter a question.", 400);
  if (question.length > AI_MAX_QUESTION_CHARS) {
    return jsonError(
      `Question must be ${AI_MAX_QUESTION_CHARS} characters or fewer.`,
      400
    );
  }

  const defaultRange = AI_RANGE_KEYS.includes(body.range)
    ? body.range
    : AI_DEFAULT_RANGE;

  const burstLimited = limitKey(
    "ai:ask:burst",
    `${actor.businessId}:${actor.user._id}`,
    {
      limit: 5,
      windowMs: 60 * 1000,
      message: "Too many AI requests. Please wait a minute and try again.",
    }
  );
  if (burstLimited) return burstLimited;

  await connectDB();
  const now = new Date();
  const timeZone = isValidTimeZone(actor.business?.timezone)
    ? actor.business.timezone
    : "Asia/Karachi";
  const { resetAt, resetLabel } = aiResetInfo(timeZone, now);
  const dayKey = now.toISOString().slice(0, 10);
  const adminScope = `admin:${actor.user._id}`;

  const globalQuota = await reserveDailyQuestion(
    "global",
    dayKey,
    AI_DAILY_GLOBAL_LIMIT
  );
  if (!globalQuota.allowed) {
    return jsonError(
      `Daily AI limit reached. Please try again after ${resetLabel}.`,
      429,
      {
        code: "AI_LIMIT",
        resetAt,
        remaining: 0,
        dailyLimit: AI_DAILY_ADMIN_LIMIT,
      }
    );
  }

  const adminQuota = await reserveDailyQuestion(
    adminScope,
    dayKey,
    AI_DAILY_ADMIN_LIMIT
  );
  if (!adminQuota.allowed) {
    await releaseDailyQuestion("global", dayKey);
    return jsonError(
      `You have reached today's AI question limit (${AI_DAILY_ADMIN_LIMIT} questions). Please try again after ${resetLabel}.`,
      429,
      {
        code: "AI_LIMIT",
        resetAt,
        remaining: 0,
        dailyLimit: AI_DAILY_ADMIN_LIMIT,
      }
    );
  }

  const remaining = Math.max(0, AI_DAILY_ADMIN_LIMIT - adminQuota.used);

  try {
    const ctx = createAiToolContext(actor, { defaultRange });
    const result = await runAssistant({ question, ctx });

    return jsonOk({
      answer: result.answer,
      sources: result.toolsUsed,
      remaining,
      dailyLimit: AI_DAILY_ADMIN_LIMIT,
    });
  } catch (error) {
    // The question produced no answer, so give the daily quota back.
    await Promise.all([
      releaseDailyQuestion(adminScope, dayKey),
      releaseDailyQuestion("global", dayKey),
    ]);
    const remainingAfter = Math.min(
      AI_DAILY_ADMIN_LIMIT,
      remaining + 1
    );

    if (error instanceof AiError) {
      if (error.log) console.error("AI assistant error:", error.log);
      return jsonError(error.message, error.status, {
        code: error.code,
        remaining: remainingAfter,
        dailyLimit: AI_DAILY_ADMIN_LIMIT,
      });
    }

    console.error("AI assistant unexpected error:", error?.message || error);
    return jsonError(
      "The AI assistant is temporarily unavailable. Please try again later.",
      500,
      {
        code: "AI_ERROR",
        remaining: remainingAfter,
        dailyLimit: AI_DAILY_ADMIN_LIMIT,
      }
    );
  }
}
