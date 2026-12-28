import { getActor, resolveAssigneeId } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { notifyLeadCreated } from "@/app/lib/notifications";
import Conversation from "@/app/models/Conversation";
import { INBOX_STAGES } from "@/app/lib/inbox";
import { LEAD_SOURCES, phoneDigits } from "@/app/lib/leads";
import { limitKey } from "@/app/lib/rateLimit";
import { leadCreateSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

// Add a new lead manually (Conversation acts as the lead record)
export async function POST(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const limited = limitKey("leads:create", `${actor.businessId}:${actor.user._id}`, {
    limit: 60,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  if (!actor.user.onboardingComplete) {
    return jsonError("Please complete onboarding first.", 403);
  }

  const raw = await readJson(request);
  const parsed = validateBody(leadCreateSchema, raw);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const data = parsed.data;
  const customerName = data.customerName;
  const customerPhone = data.customerPhone;

  if (!customerName) {
    return jsonError("Lead name is required.", 400);
  }

  if (!customerPhone) {
    return jsonError("Phone number is required.", 400);
  }

  if (phoneDigits(customerPhone).length < 7) {
    return jsonError("Phone number is not valid.", 400);
  }

  const service = data.service;

  const stage = INBOX_STAGES.includes(data.stage) ? data.stage : "New Lead";

  let assignedTo = "";
  let assignedToId = null;

  if (actor.isAdmin) {
    assignedTo =
      typeof data.assignedTo === "string"
        ? data.assignedTo.trim().slice(0, 80)
        : "";
    assignedToId = assignedTo
      ? await resolveAssigneeId(actor.businessId, assignedTo)
      : null;
    if (assignedTo && !assignedToId) {
      return jsonError(
        "You can only assign leads to an active employee.",
        400
      );
    }
  } else {
    // A lead created by an employee is automatically assigned to them
    assignedTo = actor.user.name;
    assignedToId = actor.user._id;
  }

  const source = LEAD_SOURCES.includes(data.source) ? data.source : "Manual";

  const existing = await Conversation.findOne({
    businessId: actor.businessId,
    customerPhone,
  }).lean();

  if (existing) {
    return jsonError("A lead with this number already exists.", 409);
  }

  const lead = await Conversation.create({
    businessId: actor.businessId,
    customerName,
    customerPhone,
    service,
    source,
    stage,
    assignedTo,
    assignedToId,
    createdBy: actor.user._id,
    status: "open",
  });

  await notifyLeadCreated({
    business: actor.business,
    lead,
    actorId: actor.user._id,
  });

  return jsonOk({
    lead: {
      _id: String(lead._id),
      customerName: lead.customerName,
      customerPhone: lead.customerPhone,
      service: lead.service,
      source: lead.source,
      stage: lead.stage,
      assignedTo: lead.assignedTo,
    },
  });
}