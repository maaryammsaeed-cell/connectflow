// Shared AI assistant constants — safe to import from client components.

export const AI_DEFAULT_RANGE = "7d";
export const AI_RANGE_KEYS = ["today", "7d", "30d", "90d", "month"];

export const AI_MAX_QUESTION_CHARS = 500;

// The Cloudflare Workers AI free tier is one shared daily Neuron pool per
// account. Keep conservative caps so the app stays inside the free quota.
export const AI_DAILY_ADMIN_LIMIT = 10;
export const AI_DAILY_GLOBAL_LIMIT = 60;

export const AI_DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";
