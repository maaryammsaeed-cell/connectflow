import crypto from "node:crypto";
import { sendMail } from "./mailer";

export const INVITE_TTL_HOURS = 72;

export function generateInviteToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

export function inviteExpiryDate(hours = INVITE_TTL_HOURS) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function isLocalBaseUrl(value) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
    String(value || "")
  );
}

// Request se website ka base URL nikalta hai (email link ke liye).
// Agar configured URL local/LAN address hai lekin request public host se
// aa rahi hai (e.g. production), to public request host ko prefer karte hain.
export function baseUrlFromRequest(request) {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "";
  const forwardedHost = String(request.headers.get("x-forwarded-host") || "")
    .split(",")[0]
    .trim();
  const host = forwardedHost || request.headers.get("host") || "";
  const proto =
    String(request.headers.get("x-forwarded-proto") || "")
      .split(",")[0]
      .trim() ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const requestBase = host ? `${proto}://${host}` : "";
  const publicHost = Boolean(host) && !isLocalBaseUrl(requestBase);
  const origin = request.headers.get("origin");

  if (configured && !(isLocalBaseUrl(configured) && publicHost)) {
    return configured.replace(/\/+$/, "");
  }
  if (publicHost) return requestBase;
  if (origin) return origin.replace(/\/+$/, "");
  if (requestBase) return requestBase;

  return (configured || "http://localhost:3000").replace(/\/+$/, "");
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char];
  });
}

function inviteEmailHtml({ name, businessName, inviterName, inviteUrl }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#059669;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700;letter-spacing:.3px;">
                ConnectFlow
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 8px;font-size:15px;font-weight:600;color:#0f172a;">Hi ${escapeHtml(name)},</p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                  <strong>${escapeHtml(inviterName)}</strong> (${escapeHtml(businessName)}) has invited you to join their team on ConnectFlow.
                </p>
                <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
                  Click the button below to set your password and activate your staff account.
                </p>
                <div style="text-align:center;margin:0 0 22px;">
                  <a href="${escapeHtml(inviteUrl)}" style="display:inline-block;padding:12px 26px;border-radius:10px;background:#059669;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                    Accept invite &amp; set password
                  </a>
                </div>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">
                  This invite link expires in ${INVITE_TTL_HOURS} hours and can be used only once.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                  If the button does not work, copy and paste this link in your browser:<br />
                  <span style="word-break:break-all;color:#047857;">${escapeHtml(inviteUrl)}</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">
                ConnectFlow · WhatsApp CRM for small businesses
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function inviteEmailText({ name, businessName, inviterName, inviteUrl }) {
  return [
    `Hi ${name},`,
    "",
    `${inviterName} (${businessName}) has invited you to join their team on ConnectFlow.`,
    "",
    `Set your password and activate your account here:`,
    inviteUrl,
    "",
    `This invite link expires in ${INVITE_TTL_HOURS} hours and can be used only once.`,
  ].join("\n");
}

/**
 * Invite email bhejta hai. SMTP fail ho to EMAIL_SEND_FAILED throw hota hai
 * (dev mein link console par print hota hai taake testing ho sake).
 */
export async function sendInviteEmail({
  to,
  name,
  businessName,
  inviterName,
  inviteUrl,
}) {
  try {
    await sendMail({
      to,
      subject: `${inviterName} invited you to join ${businessName} on ConnectFlow`,
      html: inviteEmailHtml({ name, businessName, inviterName, inviteUrl }),
      text: inviteEmailText({ name, businessName, inviterName, inviteUrl }),
    });
  } catch (error) {
    console.error("[team] Invite email send failed:", error.message);

    if (process.env.NODE_ENV !== "production") {
      console.warn(`[team] DEV INVITE LINK for ${to} => ${inviteUrl}`);
    }

    const failure = new Error("EMAIL_SEND_FAILED");
    failure.code = "EMAIL_SEND_FAILED";
    throw failure;
  }
}
