import crypto from "node:crypto";
import { NextResponse } from "next/server";

// In-memory fixed-window rate limiter.
// Single Node process (dev / one server instance) ke liye kaafi hai.
// Multiple instances / serverless par isay Redis/Upstash par shift karna hoga.

const buckets =
  globalThis.__connectflowRateLimits ||
  (globalThis.__connectflowRateLimits = new Map());

function fingerprint(value) {
  return crypto
    .createHash("sha256")
    .update(String(value || "unknown"))
    .digest("hex")
    .slice(0, 24);
}

export function getClientIp(request) {
  const forwarded = request?.headers?.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request?.headers?.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit({ bucket, identifier, limit, windowMs }) {
  const now = Date.now();
  const key = `${bucket}:${identifier}`;

  let entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    buckets.set(key, entry);
  }

  entry.count += 1;

  if (buckets.size > 5000) {
    for (const [entryKey, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(entryKey);
    }
  }

  return {
    allowed: entry.count <= limit,
    limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    resetAt: entry.resetAt,
  };
}

function rateLimitResponse(result, message) {
  return NextResponse.json(
    {
      ok: false,
      error:
        message || "Too many requests. Please wait a moment and try again.",
      retryAfter: result.retryAfterSec,
    },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSec) },
    }
  );
}

export function limitKey(
  bucket,
  identifier,
  { limit, windowMs, message } = {}
) {
  const result = checkRateLimit({
    bucket,
    identifier: fingerprint(identifier),
    limit,
    windowMs,
  });

  return result.allowed ? null : rateLimitResponse(result, message);
}

export function limitIp(request, bucket, options = {}) {
  const { scope = "", ...rest } = options;
  const ip = getClientIp(request);
  const identifier = scope ? `${ip}:${scope}` : ip;
  return limitKey(bucket, identifier, rest);
}
