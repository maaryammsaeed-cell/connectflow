import crypto from "node:crypto";

// Meta/WhatsApp access tokens ko DB mein plain text save nahi karte.
// AES-256-GCM (authenticated encryption) use hoti hai.
// Stored format: v1:<iv-hex>:<auth-tag-hex>:<ciphertext-hex>

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const VERSION = "v1";

function getKey() {
  const raw = String(process.env.WHATSAPP_ENCRYPTION_KEY || "").trim();

  if (!raw) {
    throw new Error(
      "WHATSAPP_ENCRYPTION_KEY is missing. Add a 64-character hex key to .env.local and restart the server."
    );
  }
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new Error(
      "WHATSAPP_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes)."
    );
  }

  return Buffer.from(raw, "hex");
}

// Plain text -> encrypted string. Khali value par khali string return hoti hai.
export function encryptSecret(plainText) {
  const text = String(plainText ?? "");
  if (!text) return "";

  const key = getKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

// Encrypted string -> plain text. Galat key ya tampered value par throw karta hai.
export function decryptSecret(value) {
  const payload = String(value ?? "");
  if (!payload) return "";

  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error("Encrypted secret has an invalid format.");
  }

  const [, ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const data = Buffer.from(dataHex, "hex");

  if (iv.length !== IV_BYTES || tag.length !== 16) {
    throw new Error("Encrypted secret is corrupted.");
  }

  const key = getKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  try {
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      "utf8"
    );
  } catch {
    throw new Error(
      "Could not decrypt secret. WHATSAPP_ENCRYPTION_KEY may be wrong or the stored value was modified."
    );
  }
}

// Check karne ke liye ke value encrypted format mein hai ya nahi
export function isEncryptedSecret(value) {
  return typeof value === "string" && value.startsWith(`${VERSION}:`);
}