import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "./constants";

/* ------------------------------------------------------------------ */
/*  Secret                                                             */
/* ------------------------------------------------------------------ */
function authSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing. Check your .env.local file.");
  }
  return secret;
}

/* ------------------------------------------------------------------ */
/*  Password hashing (scrypt — koi extra dependency nahi)              */
/* ------------------------------------------------------------------ */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash) return false;

  const [scheme, saltHex, hashHex] = String(storedHash).split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);

  return (
    expected.length === actual.length &&
    crypto.timingSafeEqual(expected, actual)
  );
}

/* ------------------------------------------------------------------ */
/*  Session token (HS256 JWT, node crypto se)                          */
/* ------------------------------------------------------------------ */
function signToken(payload, ttlSeconds) {
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  ).toString("base64url");

  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds })
  ).toString("base64url");

  const data = `${header}.${body}`;
  const signature = crypto
    .createHmac("sha256", authSecret())
    .update(data)
    .digest("base64url");

  return `${data}.${signature}`;
}

function readToken(token) {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;

  const expected = crypto
    .createHmac("sha256", authSecret())
    .update(`${header}.${body}`)
    .digest("base64url");

  const given = Buffer.from(signature);
  const valid = Buffer.from(expected);

  if (given.length !== valid.length || !crypto.timingSafeEqual(given, valid)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Cookie helpers                                                     */
/* ------------------------------------------------------------------ */
export async function createSession(user) {
  const token = signToken(
    { sub: String(user._id), email: user.email, name: user.name },
    SESSION_TTL_SECONDS
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function getSession() {
  const store = await cookies();
  const payload = readToken(store.get(SESSION_COOKIE)?.value);
  if (!payload?.sub) return null;

  return { id: payload.sub, email: payload.email, name: payload.name };
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/* ------------------------------------------------------------------ */
/*  6-digit OTP                                                        */
/* ------------------------------------------------------------------ */
export function generateOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

// OTP ko email + secret ke saath bind karke hash karte hain
export function hashOtp(code, email) {
  return crypto
    .createHmac("sha256", authSecret())
    .update(`${String(email).toLowerCase()}:${code}`)
    .digest("hex");
}

export function otpMatches(code, email, storedHash) {
  if (!storedHash || !code) return false;

  const given = Buffer.from(hashOtp(code, email), "hex");
  const expected = Buffer.from(storedHash, "hex");

  return (
    given.length === expected.length &&
    crypto.timingSafeEqual(given, expected)
  );
}
