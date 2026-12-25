import { connectDB } from "@/app/lib/db";
import { getSession } from "@/app/lib/auth";
import { ensureBusinessForAdmin } from "@/app/lib/business";
import Business from "@/app/models/Business";
import User from "@/app/models/User";

// Session se current user nikalta hai aur uske role/business ka context deta hai.
// Har actor ke paas apna Business (tenant) hota hai; employee ka business uska
// admin (ownerId) hota hai. Purane embedded data ko ensureBusinessForAdmin
// lazily migrate kar deta hai.
export async function getActor() {
  const session = await getSession();
  if (!session) return null;

  await connectDB();
  const user = await User.findById(session.id).lean();
  if (!user) return null;

  // Deactivate kiye gaye employee ka access band
  if (user.active === false) return null;

  const isAdmin = user.role !== "employee";

  if (isAdmin) {
    const business = await ensureBusinessForAdmin(user);
    if (!business) return null;
    return {
      user,
      owner: user,
      business,
      isAdmin: true,
      businessId: business._id,
    };
  }

  // Employee ke liye admin (business owner) ka record bhi chahiye
  const owner = user.ownerId ? await User.findById(user.ownerId).lean() : null;
  if (!owner || owner.active === false) return null;

  const business = await ensureBusinessForAdmin(owner);
  if (!business) return null;

  // Employee ka businessId hamesha owner ke business se linked rahe
  if (String(user.businessId || "") !== String(business._id)) {
    await User.updateOne(
      { _id: user._id },
      { $set: { businessId: business._id } }
    );
  }

  return {
    user,
    owner,
    business,
    isAdmin: false,
    businessId: business._id,
  };
}

// Sirf admin (business owner) ke liye — employee ko null milta hai
export async function getAdminActor() {
  const actor = await getActor();
  if (!actor || !actor.isAdmin) return null;
  return actor;
}

// Conversations ka scope:
// - Admin: poore business ki saari conversations
// - Employee: sirf apni assigned conversations (purane naam-based records bhi)
export function conversationScope(actor) {
  const base = { businessId: actor.businessId };
  if (actor.isAdmin) return base;

  return {
    ...base,
    $or: [
      { assignedToId: actor.user._id },
      { assignedToId: null, assignedTo: actor.user.name },
    ],
  };
}

// Business ke active team members (admin + active employees)
export async function listTeam(businessId) {
  await connectDB();

  const business = await Business.findById(businessId).lean();
  if (!business) return [];

  const [admin, employees] = await Promise.all([
    business.ownerId ? User.findById(business.ownerId).lean() : null,
    User.find({
      role: "employee",
      active: true,
      $or: [
        { businessId },
        { businessId: null, ownerId: business.ownerId },
      ],
    })
      .sort({ name: 1 })
      .lean(),
  ]);

  const members = [];
  if (admin) {
    members.push({
      id: String(admin._id),
      name: admin.name,
      role: "admin",
    });
  }
  for (const employee of employees) {
    members.push({
      id: String(employee._id),
      name: employee.name,
      role: "employee",
    });
  }
  return members;
}

// Naam se assignee ka User _id dhoondta hai (business ka admin ya active employee)
export async function resolveAssigneeId(businessId, name) {
  const clean = String(name || "").trim();
  if (!clean) return null;

  await connectDB();

  const business = await Business.findById(businessId).lean();
  if (!business) return null;

  const member = await User.findOne({
    name: clean,
    $or: [
      { _id: business.ownerId },
      { businessId, role: "employee", active: true },
    ],
  }).lean();

  return member ? member._id : null;
}
