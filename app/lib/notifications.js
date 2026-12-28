import { sendNotification, setVapidDetails } from "web-push";
import { connectDB } from "@/app/lib/db";
import { sendMail } from "@/app/lib/mailer";
import { renderNotificationEmail } from "@/app/lib/notificationTemplates";
import {
  EMPLOYEE_NOTIFICATION_TYPES,
  OWNER_NOTIFICATION_TYPES,
  mergeNotificationPreferences,
} from "@/app/lib/notificationDefaults";
import Business from "@/app/models/Business";
import Notification from "@/app/models/Notification";
import NotificationEmailClaim from "@/app/models/NotificationEmailClaim";
import NotificationPreference from "@/app/models/NotificationPreference";
import PushSubscription from "@/app/models/PushSubscription";
import User from "@/app/models/User";

/* ------------------------------------------------------------------ */
/*  Web push setup                                                     */
/* ------------------------------------------------------------------ */

let vapidReady = false;

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY || "";
  if (!publicKey || !privateKey) return false;

  if (!vapidReady) {
    const subject =
      process.env.VAPID_SUBJECT ||
      process.env.SMTP_FROM ||
      "mailto:notifications@connectflow.local";
    setVapidDetails(subject, publicKey, privateKey);
    vapidReady = true;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/*  Preferences                                                        */
/* ------------------------------------------------------------------ */

export async function getNotificationPreferences(businessId) {
  await connectDB();
  const doc = await NotificationPreference.findOne({ businessId }).lean();
  return mergeNotificationPreferences(doc);
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function businessIdOf(business) {
  return business?._id || business;
}

function displayName(conversation) {
  return (
    conversation?.customerName ||
    conversation?.customerPhone ||
    "Unknown customer"
  );
}

function dateKeyInTimeZone(date = new Date(), timeZone = "Asia/Karachi") {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatDateTime(value, timeZone) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timeZone || undefined,
    });
  } catch {
    return date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

export function matchesUrgentKeyword(text, keywords = []) {
  const haystack = String(text || "").toLowerCase();
  if (!haystack) return "";

  for (const raw of keywords) {
    const keyword = String(raw || "").trim().toLowerCase();
    if (!keyword) continue;

    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (pattern.test(haystack)) return keyword;
  }

  return "";
}

/* ------------------------------------------------------------------ */
/*  Channel delivery                                                   */
/* ------------------------------------------------------------------ */

async function deliverEmail({ notification, owner, business }) {
  // When a notification has an email dedupe key (e.g. urgent inquiries),
  // only the first notification for that key may send an email.
  let emailClaimKey = "";
  if (notification.emailDedupeKey) {
    emailClaimKey = `${notification.businessId}:${owner._id}:${notification.emailDedupeKey}`;
    try {
      await NotificationEmailClaim.create({
        key: emailClaimKey,
        businessId: notification.businessId,
        recipientId: owner._id,
        notificationId: notification._id,
      });
    } catch (error) {
      if (error?.code === 11000) return; // Email already sent for this key
      console.error(
        "[notifications] email dedupe claim failed:",
        error?.message || error
      );
      return;
    }
  }

  // Atomic claim blocks concurrent sends for the same event.
  const claimed = await Notification.findOneAndUpdate(
    { _id: notification._id, emailClaimedAt: null },
    { $set: { emailClaimedAt: new Date() } },
    { new: true }
  ).lean();
  if (!claimed) {
    // No send will happen from this call; free the dedupe slot if we took it.
    if (emailClaimKey) {
      await NotificationEmailClaim.deleteOne({ key: emailClaimKey }).catch(
        () => {}
      );
    }
    return;
  }

  try {
    const { subject, html, text } = renderNotificationEmail({
      title: notification.title,
      body: notification.body,
      link: notification.link,
      businessName: business?.name || "",
      appUrl: process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "",
    });

    await sendMail({ to: owner.email, subject, html, text });

    await Notification.updateOne(
      { _id: notification._id },
      { $set: { emailSentAt: new Date(), emailError: "" } }
    );
  } catch (error) {
    console.error("[notifications] email failed:", error?.message || error);
    await Notification.updateOne(
      { _id: notification._id },
      {
        $set: {
          emailClaimedAt: null,
          emailError: clip(error?.message || "Email delivery failed", 300),
        },
      }
    ).catch(() => {});

    // Free the dedupe slot so a later urgent message can retry the email.
    if (emailClaimKey) {
      await NotificationEmailClaim.deleteOne({ key: emailClaimKey }).catch(
        () => {}
      );
    }
  }
}

async function deliverPush({ notification, owner }) {
  if (!configureWebPush()) return;

  const subscriptions = await PushSubscription.find({
    businessId: notification.businessId,
    userId: owner._id,
  }).lean();
  if (subscriptions.length === 0) return;

  const payload = JSON.stringify({
    title: notification.title || "ConnectFlow",
    body: notification.body || "",
    url: notification.link || "/dashboard",
    tag: String(notification._id),
  });

  let sentAny = false;

  for (const sub of subscriptions) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.keys?.p256dh, auth: sub.keys?.auth },
        },
        payload,
        { TTL: 3600 }
      );
      sentAny = true;
    } catch (error) {
      const status = error?.statusCode;
      if (status === 404 || status === 410) {
        // Subscription is gone (permission revoked / browser data cleared).
        await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
      } else {
        console.error(
          "[notifications] push failed:",
          status || error?.message || error
        );
      }
    }
  }

  if (sentAny) {
    await Notification.updateOne(
      { _id: notification._id },
      { $set: { pushSentAt: new Date() } }
    ).catch(() => {});
  }
}

/* ------------------------------------------------------------------ */
/*  Core dispatchers                                                   */
/* ------------------------------------------------------------------ */

// Notify the business owner. Respects the business's per-event preferences
// for in-app, email and browser push. Duplicate events are ignored.
export async function notifyOwner({
  businessId,
  type,
  title,
  body = "",
  link = "",
  entityId = "",
  dedupeKey,
  emailDedupeKey = "",
}) {
  try {
    if (!businessId || !OWNER_NOTIFICATION_TYPES.includes(type)) return null;
    if (!dedupeKey) return null;

    await connectDB();

    const preferences = await getNotificationPreferences(businessId);
    const channels = preferences.events[type] || {};
    if (!channels.inApp && !channels.email && !channels.push) {
      return null;
    }

    const business = await Business.findById(businessId).lean();
    if (!business?.ownerId) return null;

    const owner = await User.findById(business.ownerId).lean();
    if (!owner || owner.active === false) return null;

    let notification;
    try {
      notification = await Notification.create({
        businessId,
        recipientId: owner._id,
        type,
        title: clip(title, 140),
        body: clip(body, 600),
        link: clip(link, 300),
        entityId: clip(entityId, 120),
        dedupeKey: clip(dedupeKey, 200),
        emailDedupeKey: clip(emailDedupeKey, 200),
        inApp: Boolean(channels.inApp),
      });
    } catch (error) {
      if (error?.code === 11000) return null; // Already notified for this event
      console.error("[notifications] create owner notification failed:", error?.message);
      return null;
    }

    const tasks = [];
    if (channels.email && owner.email) {
      tasks.push(deliverEmail({ notification, owner, business }));
    }
    if (channels.push) {
      tasks.push(deliverPush({ notification, owner }));
    }
    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }

    return notification;
  } catch (error) {
    console.error("[notifications] notifyOwner failed:", error?.message || error);
    return null;
  }
}

// In-app only notification for an employee of the business.
// Employees never receive email or browser push notifications.
export async function notifyEmployee({
  businessId,
  recipientId,
  type,
  title,
  body = "",
  link = "",
  entityId = "",
  dedupeKey,
}) {
  try {
    if (!businessId || !recipientId || !dedupeKey) return null;
    if (!EMPLOYEE_NOTIFICATION_TYPES.includes(type)) return null;

    await connectDB();

    const [business, recipient] = await Promise.all([
      Business.findById(businessId).lean(),
      User.findById(recipientId).lean(),
    ]);
    if (!business || !recipient) return null;
    if (recipient.active === false || recipient.role !== "employee") return null;

    const belongsToBusiness =
      String(recipient.businessId || "") === String(businessId) ||
      String(recipient.ownerId || "") === String(business.ownerId || "");
    if (!belongsToBusiness) return null;

    try {
      return await Notification.create({
        businessId,
        recipientId: recipient._id,
        type,
        title: clip(title, 140),
        body: clip(body, 600),
        link: clip(link, 300),
        entityId: clip(entityId, 120),
        dedupeKey: clip(dedupeKey, 200),
        inApp: true,
      });
    } catch (error) {
      if (error?.code === 11000) return null;
      console.error("[notifications] create employee notification failed:", error?.message);
      return null;
    }
  } catch (error) {
    console.error("[notifications] notifyEmployee failed:", error?.message || error);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Event helpers (called from server event points)                    */
/* ------------------------------------------------------------------ */

export async function notifyLeadCreated({ business, lead, actorId = null }) {
  const businessId = businessIdOf(business);
  const leadId = String(lead?._id || "");
  const name = displayName(lead);
  const link = leadId ? `/inbox?c=${leadId}` : "/leads";

  const details = [];
  if (lead?.customerPhone) details.push(lead.customerPhone);
  if (lead?.source) details.push(`Source: ${lead.source}`);
  if (lead?.service) details.push(`Service: ${lead.service}`);

  await notifyOwner({
    businessId,
    type: "lead_created",
    title: `New lead: ${name}`,
    body: details.join(" · "),
    link,
    entityId: leadId,
    dedupeKey: `lead_created:${leadId}`,
  });

  if (lead?.assignedToId) {
    await notifyLeadAssigned({
      business,
      conversation: lead,
      employeeId: lead.assignedToId,
      actorId,
      dedupeSuffix: "initial",
    });
  }
}

export async function notifyLeadAssigned({
  business,
  conversation,
  employeeId,
  actorId = null,
  dedupeSuffix = "",
}) {
  if (!conversation?._id || !employeeId) return;
  if (actorId && String(actorId) === String(employeeId)) return;

  const name = displayName(conversation);
  const details = [];
  if (conversation.customerPhone) details.push(conversation.customerPhone);
  if (conversation.service) details.push(`Service: ${conversation.service}`);

  await notifyEmployee({
    businessId: businessIdOf(business),
    recipientId: employeeId,
    type: "lead_assigned",
    title: `Lead assigned: ${name}`,
    body: details.join(" · "),
    link: `/inbox?c=${conversation._id}`,
    entityId: String(conversation._id),
    dedupeKey: `lead_assigned:${conversation._id}:${employeeId}:${
      dedupeSuffix || new Date().toISOString()
    }`,
  });
}

export async function notifyAppointmentFromStage({
  business,
  conversation,
  previousStage,
}) {
  if (!conversation || conversation.stage !== "Appointment Set") return;
  if (previousStage === "Appointment Set") return;

  const name = displayName(conversation);
  const details = ["Stage changed to Appointment Set"];
  if (conversation.service) details.push(`Service: ${conversation.service}`);

  await notifyOwner({
    businessId: businessIdOf(business),
    type: "appointment_scheduled",
    title: `Appointment set: ${name}`,
    body: details.join(" · "),
    link: `/inbox?c=${conversation._id}`,
    entityId: String(conversation._id),
    dedupeKey: `appointment:stage:${conversation._id}:${Date.now()}`,
  });
}

export async function notifyReminderScheduled({
  business,
  conversation,
  reminderAt,
  reminderText = "",
  actorId = null,
}) {
  if (!conversation?._id || !reminderAt) return;

  const businessId = businessIdOf(business);
  const when = formatDateTime(reminderAt, business?.timezone);
  const name = displayName(conversation);
  const iso = new Date(reminderAt).toISOString();
  const text = clip(reminderText, 160);
  const bodyParts = [when ? `Due: ${when}` : "", text].filter(Boolean);
  const body = bodyParts.join(" · ");

  await notifyOwner({
    businessId,
    type: "appointment_scheduled",
    title: `Reminder scheduled: ${name}`,
    body,
    link: `/inbox?c=${conversation._id}`,
    entityId: String(conversation._id),
    dedupeKey: `appointment:reminder:${conversation._id}:${iso}`,
  });

  const employeeId = conversation.assignedToId;
  if (employeeId && (!actorId || String(actorId) !== String(employeeId))) {
    await notifyEmployee({
      businessId,
      recipientId: employeeId,
      type: "reminder_assigned",
      title: `Reminder set: ${name}`,
      body,
      link: "/reminders",
      entityId: String(conversation._id),
      dedupeKey: `reminder_assigned:${conversation._id}:${employeeId}:${iso}`,
    });
  }
}

export async function notifyUrgentInquiry({ business, conversation, message }) {
  if (!business || !conversation?._id || !message) return;

  const businessId = businessIdOf(business);
  const preferences = await getNotificationPreferences(businessId);
  const keywords = preferences.urgentKeywords || [];
  if (keywords.length === 0) return;

  const matched = matchesUrgentKeyword(message.body, keywords);
  if (!matched) return;

  const preferencesForEvent = preferences.events.urgent_inquiry || {};
  if (!preferencesForEvent.inApp && !preferencesForEvent.email && !preferencesForEvent.push) {
    return;
  }

  const dayKey = dateKeyInTimeZone(new Date(), business.timezone);
  const name = displayName(conversation);
  const excerpt = clip(message.body, 240);
  const messageKey = String(message._id || message.waMessageId || Date.now());

  await notifyOwner({
    businessId,
    type: "urgent_inquiry",
    title: `Urgent inquiry: ${name}`,
    body: `Matched "${matched}" — "${excerpt}"`,
    link: `/inbox?c=${conversation._id}`,
    entityId: String(conversation._id),
    // Har urgent message apni alag in-app + browser push notification banati
    // hai, lekin email sirf ek baar (per conversation per day) jati hai.
    dedupeKey: `urgent:${conversation._id}:${messageKey}`,
    emailDedupeKey: `urgent:${conversation._id}:${dayKey}`,
  });
}
