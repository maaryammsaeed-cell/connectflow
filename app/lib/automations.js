import { connectDB } from "@/app/lib/db";
import { listTeam } from "@/app/lib/access";
import { decryptSecret } from "@/app/lib/secrets";
import {
  isWhatsAppConnected,
  sendWhatsAppText,
  toWhatsAppNumber,
} from "@/app/lib/whatsapp";
import AutomationLog from "@/app/models/AutomationLog";
import AutomationSettings from "@/app/models/AutomationSettings";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

const OPTOUT_WORDS = new Set([
  "stop",
  "unsubscribe",
  "opt out",
  "opt-out",
  "cancel",
  "remove me",
  "band karein",
  "band karo",
  "mat bhejo",
]);

const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function timeToMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || "").trim());
  if (!match) return -1;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return -1;
  return hours * 60 + minutes;
}

function getZonedParts(date, timeZone) {
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "Asia/Karachi",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  }

  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) map[part.type] = part.value;

  return {
    day: DAY_INDEX[map.weekday] ?? date.getUTCDay(),
    minutes: Number(map.hour) * 60 + Number(map.minute),
  };
}

export function isWithinBusinessHours(settings, date = new Date()) {
  const hours = settings?.businessHours || {};
  const days = Array.isArray(hours.days) ? hours.days.map(Number) : [];
  const open = timeToMinutes(hours.open);
  const close = timeToMinutes(hours.close);

  if (open < 0 || close < 0 || open === close) return false;

  const { day, minutes } = getZonedParts(date, settings?.timezone);

  if (open < close) {
    return days.includes(day) && minutes >= open && minutes < close;
  }

  // Overnight hours (e.g., 18:00 - 02:00)
  if (minutes >= open && days.includes(day)) return true;
  if (minutes < close && days.includes((day + 6) % 7)) return true;
  return false;
}

export function matchKeyword(settings, text) {
  const normalized = String(text || "").trim().toLowerCase();
  if (!normalized) return null;

  const rules = Array.isArray(settings?.keywords) ? settings.keywords : [];

  for (const rule of rules) {
    if (!rule?.enabled) continue;

    const reply = String(rule.replyText || "").trim();
    if (!reply) continue;

    const words = Array.isArray(rule.keywords) ? rule.keywords : [];
    const matched = words.some((raw) => {
      const keyword = String(raw || "").trim().toLowerCase();
      if (!keyword) return false;
      return rule.matchType === "exact"
        ? normalized === keyword
        : normalized.includes(keyword);
    });

    if (matched) return rule;
  }

  return null;
}

async function writeLog(businessId, conversationId, type, status, detail, error = "") {
  try {
    await AutomationLog.create({
      businessId,
      conversationId,
      type,
      status,
      detail: String(detail || "").slice(0, 500),
      error: String(error || "").slice(0, 500),
    });
  } catch (logError) {
    console.error("[automations] log failed:", logError?.message);
  }
}

async function sendReply({ business, conversation, text, type }) {
  const body = String(text || "").trim();
  if (!body) return false;

  if (!isWhatsAppConnected(business)) {
    await writeLog(
      business._id,
      conversation._id,
      type,
      "failed",
      "WhatsApp is not connected"
    );
    return false;
  }

  let token;
  try {
    token = decryptSecret(business.whatsappTokenEnc);
  } catch {
    await writeLog(
      business._id,
      conversation._id,
      type,
      "failed",
      "Stored WhatsApp token could not be read"
    );
    return false;
  }

  const to = toWhatsAppNumber(conversation.customerPhone);
  if (!to) {
    await writeLog(
      business._id,
      conversation._id,
      type,
      "failed",
      "Invalid customer phone number"
    );
    return false;
  }

  try {
    const sent = await sendWhatsAppText({
      phoneNumberId: business.whatsappPhoneNumberId,
      token,
      to,
      body,
    });

    await Message.create({
      businessId: business._id,
      conversationId: conversation._id,
      direction: "out",
      body,
      status: "sent",
      waMessageId: sent?.id || "",
      automated: true,
      automationType: type,
    });

    conversation.lastMessage = body.slice(0, 140);
    conversation.lastMessageAt = new Date();
    conversation.lastMessageDirection = "out";
    await conversation.save();

    await writeLog(
      business._id,
      conversation._id,
      type,
      "sent",
      body.slice(0, 160)
    );
    return true;
  } catch (error) {
    await writeLog(
      business._id,
      conversation._id,
      type,
      "failed",
      error?.message || "Unable to send message",
      error?.code || ""
    );
    return false;
  }
}

async function assignConversation(business, conversation, settings) {
  const assignment = settings.assignment || {};
  if (!assignment.enabled) return;

  const ids = (Array.isArray(assignment.employeeIds)
    ? assignment.employeeIds
    : []
  ).map(String);
  if (ids.length === 0) return;

  const team = await listTeam(business._id);
  const byId = new Map(team.map((member) => [String(member.id), member]));
  const validIds = ids.filter((id) => byId.has(id));
  if (validIds.length === 0) return;

  const updated = await AutomationSettings.findOneAndUpdate(
    { businessId: business._id },
    { $inc: { "assignment.nextIndex": 1 } },
    { new: true }
  ).lean();

  const nextIndex = Number(updated?.assignment?.nextIndex) || 1;
  const chosenId = validIds[(nextIndex - 1) % validIds.length];
  const member = byId.get(chosenId);
  if (!member) return;

  conversation.assignedTo = member.name;
  conversation.assignedToId = member.id;
  await conversation.save();

  await writeLog(
    business._id,
    conversation._id,
    "assignment",
    "done",
    `Assigned to ${member.name}`
  );
}

export async function runInboundAutomation({
  business,
  conversation,
  message,
  isNewConversation = false,
}) {
  try {
    await connectDB();
    if (!business?._id || !conversation?._id || !message?._id) return;

    const settings = await AutomationSettings.findOne({
      businessId: business._id,
    }).lean();
    if (!settings) {
      await writeLog(
        business._id,
        conversation._id,
        "automation",
        "skipped",
        "Automations are not configured yet. Open Automations and press Save changes."
      );
      return;
    }

    const fresh = await Conversation.findById(conversation._id);
    if (!fresh) return;

    const inboundText = String(message.body || "").trim();
    const normalized = inboundText.toLowerCase();

    // Opt-out
    if (inboundText && OPTOUT_WORDS.has(normalized)) {
      fresh.optedOutAt = new Date();
      await fresh.save();
      await writeLog(
        business._id,
        fresh._id,
        "opt_out",
        "done",
        "Customer opted out of automation"
      );

      if (settings.enabled) {
        await sendReply({
          business,
          conversation: fresh,
          text: "You have been unsubscribed from automated messages.",
          type: "opt_out",
        });
      }
      return;
    }

    if (fresh.optedOutAt) return;
    if (!settings.enabled) {
      await writeLog(
        business._id,
        fresh._id,
        "automation",
        "skipped",
        "Automation master switch is OFF."
      );
      return;
    }

    // Lead assignment (new conversation only)
    if (isNewConversation) {
      await assignConversation(business, fresh, settings);
    }

    const now = new Date();
    const inHours = isWithinBusinessHours(settings, now);
    const away = settings.away || {};

    // Away message (outside business hours, with cooldown)
    if (!inHours && away.enabled && away.text) {
      const cooldownMs =
        Math.max(1, Number(away.cooldownHours) || 12) * 60 * 60 * 1000;
      const cutoff = new Date(now.getTime() - cooldownMs);

      const claimed = await Conversation.findOneAndUpdate(
        {
          _id: fresh._id,
          $or: [
            { awayLastSentAt: null },
            { awayLastSentAt: { $lte: cutoff } },
          ],
        },
        { $set: { awayLastSentAt: now } },
        { new: true }
      );

      if (!claimed) {
        await writeLog(
          business._id,
          fresh._id,
          "away",
          "skipped",
          `Away message already sent recently (cooldown ${Math.round(
            cooldownMs / (60 * 60 * 1000)
          )}h).`
        );
        return;
      }

      const sent = await sendReply({
        business,
        conversation: claimed,
        text: away.text,
        type: "away",
      });

      if (!sent) {
        await Conversation.updateOne(
          { _id: fresh._id, awayLastSentAt: now },
          { $set: { awayLastSentAt: null } }
        );
      }
      return;
    }

    // Keyword auto-reply — sirf business hours mein, aur welcome se pehle priority
    const matchedRule = matchKeyword(settings, inboundText);
    const rule = inHours ? matchedRule : null;
    if (rule) {
      const ruleId = String(rule._id || rule.name || "rule");
      const cutoff = new Date(now.getTime() - 15 * 1000);
      const previousRuleId = fresh.lastKeywordRuleId || "";
      const previousKeywordAt = fresh.lastKeywordAt || null;

      const claimedKeyword = await Conversation.findOneAndUpdate(
        {
          _id: fresh._id,
          $or: [
            { lastKeywordRuleId: { $ne: ruleId } },
            { lastKeywordAt: null },
            { lastKeywordAt: { $lte: cutoff } },
          ],
        },
        { $set: { lastKeywordRuleId: ruleId, lastKeywordAt: now } },
        { new: true }
      );

      if (!claimedKeyword) return;

      const sent = await sendReply({
        business,
        conversation: claimedKeyword,
        text: rule.replyText,
        type: "keyword",
      });

      if (!sent) {
        await Conversation.updateOne(
          { _id: fresh._id, lastKeywordRuleId: ruleId, lastKeywordAt: now },
          {
            $set: {
              lastKeywordRuleId: previousRuleId,
              lastKeywordAt: previousKeywordAt,
            },
          }
        );
      }
      return;
    }

    // Welcome message (once per customer, fallback jab keyword match na ho)
    const welcome = settings.welcome || {};
    if (welcome.enabled && welcome.text && !fresh.welcomeSentAt) {
      const claimed = await Conversation.findOneAndUpdate(
        { _id: fresh._id, welcomeSentAt: null },
        { $set: { welcomeSentAt: now } },
        { new: true }
      );

      if (claimed) {
        const sent = await sendReply({
          business,
          conversation: claimed,
          text: welcome.text,
          type: "welcome",
        });

        if (!sent) {
          await Conversation.updateOne(
            { _id: fresh._id, welcomeSentAt: now },
            { $set: { welcomeSentAt: null } }
          );
        }
        return;
      }
    }

    // Agar koi reply nahi gaya to wajah log karein taake UI mein dikhe.
    let skipReason = "No keyword rule matched and welcome message is disabled.";
    if (matchedRule && !inHours) {
      let localTime = "";
      try {
        localTime = new Intl.DateTimeFormat("en-GB", {
          weekday: "long",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: settings.timezone || "Asia/Karachi",
        }).format(now);
      } catch {
        localTime = "";
      }
      skipReason = `Keyword matched but it is outside business hours${
        localTime ? ` (${localTime})` : ""
      }. Add today to working days or adjust business hours.`;
    } else if (!inHours && !away.enabled) {
      skipReason =
        "Message arrived outside business hours and away message is disabled.";
    } else if (welcome.enabled && !welcome.text) {
      skipReason = "Welcome message is enabled but its text is empty.";
    } else if (welcome.enabled && fresh.welcomeSentAt) {
      skipReason =
        "Welcome message was already sent to this customer, and no keyword rule matched.";
    }

    await writeLog(
      business._id,
      fresh._id,
      "automation",
      "skipped",
      skipReason
    );
  } catch (error) {
    console.error("[automations] runInboundAutomation failed:", error);
    if (business?._id && conversation?._id) {
      await writeLog(
        business._id,
        conversation._id,
        "automation",
        "failed",
        `Automation error: ${error?.message || "Unknown error"}`,
        error?.code || ""
      );
    }
  }
}