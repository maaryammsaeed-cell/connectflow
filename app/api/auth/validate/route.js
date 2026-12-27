import { jsonOk, readJson } from "@/app/lib/api";
import { limitIp } from "@/app/lib/rateLimit";
import {
  getPasswordChecks,
  validateEmail,
  validateName,
  validatePassword,
} from "@/app/lib/validate";

export const runtime = "nodejs";

function status(valid, message) {
  return { valid, message };
}

export async function POST(request) {
  const limited = limitIp(request, "auth:validate", {
    limit: 180,
    windowMs: 60 * 1000,
    message: "Too many validation requests. Please wait a moment.",
  });
  if (limited) return limited;

  const body = await readJson(request);
  const fields = {};

  if (typeof body.name === "string") {
    const message = validateName(body.name);
    fields.name = status(!message, message || "Full name looks good.");
  }

  if (typeof body.email === "string") {
    const message = validateEmail(body.email);
    fields.email = status(!message, message || "Email address looks valid.");
  }

  if (typeof body.password === "string") {
    const message = validatePassword(body.password);
    fields.password = status(!message, message || "Password is strong.");
    fields.password.checks = getPasswordChecks(body.password);
  }

  if (
    typeof body.password === "string" ||
    typeof body.confirmPassword === "string"
  ) {
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!confirmPassword) {
      fields.confirmPassword = status(
        false,
        "Please re-enter your password."
      );
    } else if (confirmPassword !== password) {
      fields.confirmPassword = status(false, "Passwords do not match.");
    } else {
      fields.confirmPassword = status(true, "Passwords match.");
    }
  }

  return jsonOk({ fields });
}
