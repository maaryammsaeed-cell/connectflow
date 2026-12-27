import mongoose from "mongoose";

// Daily AI question counters (one document per UTC day + scope).
// scope is "global" (shared free-tier pool) or "admin:<user id>".
const AiUsageSchema = new mongoose.Schema(
  {
    dayKey: { type: String, required: true },
    scope: { type: String, required: true },
    count: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

AiUsageSchema.index({ dayKey: 1, scope: 1 }, { unique: true });

export default mongoose.models.AiUsage ||
  mongoose.model("AiUsage", AiUsageSchema);
