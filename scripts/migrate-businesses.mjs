#!/usr/bin/env node
// Migrate legacy User.business (embedded) -> Business collection (tenant)
// aur purane businessId (admin._id) wale records ko naye Business._id par shift karta hai.
//
// Usage: npm run migrate:businesses
// Idempotent hai — dobara chalane se duplicate nahi bante.

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const LEGACY_BUSINESS_FIELDS = [
  "name",
  "category",
  "email",
  "phone",
  "website",
  "address",
  "city",
  "country",
  "timezone",
  "businessType",
  "employees",
  "branches",
  "yearEstablished",
  "currency",
  "services",
  "otherServices",
  "workingDays",
  "openTime",
  "closeTime",
  "description",
  "whatsappNumber",
  "whatsappConnected",
  "whatsappConnectedAt",
  "whatsappPhoneNumberId",
  "whatsappWabaId",
];

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eq = line.indexOf("=");
    if (eq === -1) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function normalizeWhatsapp(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const local = digits.replace(/^92/, "").replace(/^0+/, "");
  return local.slice(-10);
}

function pickLegacyBusiness(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const field of LEGACY_BUSINESS_FIELDS) {
    if (raw[field] !== undefined) out[field] = raw[field];
  }
  if (out.whatsappNumber) {
    out.whatsappNumber = normalizeWhatsapp(out.whatsappNumber);
  }
  return out;
}

async function main() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI missing. Add it to .env.local first.");
  }

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const users = db.collection("users");
  const businesses = db.collection("businesses");
  const conversations = db.collection("conversations");
  const messages = db.collection("messages");
  const webhooklogs = db.collection("webhooklogs");

  const admins = await users
    .find({ role: { $ne: "employee" } })
    .sort({ createdAt: 1 })
    .toArray();

  const summary = {
    admins: admins.length,
    businessesCreated: 0,
    businessesReused: 0,
    adminsLinked: 0,
    employeesLinked: 0,
    conversationsRepointed: 0,
    messagesRepointed: 0,
    webhookLogsRepointed: 0,
    legacyFieldsCleared: 0,
  };

  for (const admin of admins) {
    const now = new Date();
    let business = await businesses.findOne({ ownerId: admin._id });

    if (!business) {
      const legacy = pickLegacyBusiness(admin.business);
      const doc = {
        ownerId: admin._id,
        name: "",
        category: "",
        email: admin.email || "",
        phone: "",
        website: "",
        address: "",
        city: "",
        country: "Pakistan",
        timezone: "Asia/Karachi",
        businessType: "",
        employees: "",
        branches: "",
        yearEstablished: "",
        currency: "PKR - Pakistani Rupee",
        services: [],
        otherServices: [],
        workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        openTime: "09:00",
        closeTime: "18:00",
        description: "",
        whatsappNumber: "",
        whatsappConnected: false,
        whatsappConnectedAt: null,
        whatsappPhoneNumberId: "",
        whatsappWabaId: "",
        whatsappTokenEnc: "",
        whatsappDisplayNumber: "",
        whatsappVerifiedAt: null,
        ...legacy,
        createdAt: legacy.createdAt || admin.createdAt || now,
        updatedAt: now,
      };
      delete doc._id;

      try {
        const result = await businesses.insertOne(doc);
        business = { ...doc, _id: result.insertedId };
        summary.businessesCreated += 1;
      } catch (error) {
        if (error?.code !== 11000) throw error;
        business = await businesses.findOne({ ownerId: admin._id });
        summary.businessesReused += 1;
      }
    } else {
      summary.businessesReused += 1;
    }

    if (!business) continue;

    // Admin ko business se link karo + legacy embedded field hatao
    const adminUpdate = await users.updateOne(
      { _id: admin._id },
      { $set: { businessId: business._id, updatedAt: now } }
    );
    if (adminUpdate.modifiedCount) summary.adminsLinked += 1;

    // Legacy tenant data (businessId = admin._id) -> Business._id
    const convResult = await conversations.updateMany(
      { businessId: admin._id },
      { $set: { businessId: business._id } }
    );
    summary.conversationsRepointed += convResult.modifiedCount || 0;

    const msgResult = await messages.updateMany(
      { businessId: admin._id },
      { $set: { businessId: business._id } }
    );
    summary.messagesRepointed += msgResult.modifiedCount || 0;

    const logResult = await webhooklogs.updateMany(
      { businessId: admin._id },
      { $set: { businessId: business._id } }
    );
    summary.webhookLogsRepointed += logResult.modifiedCount || 0;

    // Employees ko bhi business se link karo
    const employeeResult = await users.updateMany(
      { role: "employee", ownerId: admin._id },
      { $set: { businessId: business._id, updatedAt: now } }
    );
    summary.employeesLinked += employeeResult.modifiedCount || 0;
  }

  // Kisi bhi user par bacha hua legacy embedded business field clean karo
  const cleanup = await users.updateMany(
    { business: { $exists: true } },
    { $unset: { business: "" } }
  );
  summary.legacyFieldsCleared = cleanup.modifiedCount || 0;

  console.log("Business migration complete:");
  console.log(JSON.stringify(summary, null, 2));
}

main()
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
