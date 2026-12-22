import { connectDB } from "@/app/lib/db";
import { getSession } from "@/app/lib/auth";
import User from "@/app/models/User";

// Session se current user nikalta hai aur uske role/business ka context deta hai.
// Employee ka business uska admin hota hai (ownerId), admin ka apna.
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
    return { user, admin: user, isAdmin: true, businessId: user._id };
  }

  // Employee ke liye admin (business owner) ka record bhi chahiye
  const owner = user.ownerId ? await User.findById(user.ownerId).lean() : null;
  if (!owner || owner.active === false) return null;

  return { user, admin: owner, isAdmin: false, businessId: owner._id };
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

  const [admin, employees] = await Promise.all([
    User.findById(businessId).lean(),
    User.find({
      ownerId: businessId,
      role: "employee",
      active: true,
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

// Naam se assignee ka User _id dhoondta hai (admin ya active employee)
export async function resolveAssigneeId(businessId, name) {
  const clean = String(name || "").trim();
  if (!clean) return null;

  await connectDB();
  const member = await User.findOne({
    name: clean,
    $or: [
      { _id: businessId },
      { ownerId: businessId, role: "employee", active: true },
    ],
  }).lean();

  return member ? member._id : null;
}
