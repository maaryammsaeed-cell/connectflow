#!/usr/bin/env node
// Backfill Conversation.stageHistory for legacy records that have no history yet.
// Uses createdAt for the initial "New Lead" entry and updatedAt for the current
// stage entry, so range reports have a best-effort timeline until new stage
// changes are tracked automatically.
//
// Usage: npm run backfill:stage-history
// Idempotent: only conversations with a missing or empty stageHistory are touched.

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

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

function buildHistory(doc) {
  const currentStage = doc.stage || "New Lead";
  const createdAt = doc.createdAt || doc._id?.getTimestamp?.() || new Date();
  const updatedAt = doc.updatedAt || createdAt;
  const createdBy = doc.createdBy || null;

  const history = [
    {
      stage: "New Lead",
      changedAt: new Date(createdAt),
      changedBy: createdBy,
    },
  ];

  if (currentStage !== "New Lead") {
    history.push({
      stage: currentStage,
      changedAt: new Date(updatedAt),
      changedBy: null,
    });
  }

  return history;
}

async function main() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI missing. Add it to .env.local first.");
  }

  await mongoose.connect(uri);
  const conversations = mongoose.connection.db.collection("conversations");

  const filter = {
    $or: [
      { stageHistory: { $exists: false } },
      { stageHistory: null },
      { stageHistory: { $size: 0 } },
    ],
  };

  const cursor = conversations.find(filter, {
    projection: {
      _id: 1,
      stage: 1,
      createdAt: 1,
      updatedAt: 1,
      createdBy: 1,
    },
  });

  let scanned = 0;
  let updated = 0;
  let batch = [];

  async function flush() {
    if (batch.length === 0) return;
    const result = await conversations.bulkWrite(batch, { ordered: false });
    updated += result.modifiedCount || 0;
    batch = [];
  }

  for await (const doc of cursor) {
    scanned += 1;
    batch.push({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: { stageHistory: buildHistory(doc) } },
      },
    });

    if (batch.length >= 500) {
      await flush();
    }
  }

  await flush();

  console.log(
    JSON.stringify(
      {
        ok: true,
        scanned,
        updated,
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
