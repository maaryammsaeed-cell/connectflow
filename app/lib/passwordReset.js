import crypto from "node:crypto";
import { sendMail } from "./mailer";

export const RESET_TTL_MINUTES = 30;
export const RESET_COOLDOWN_MS = 60 * 1000; // 1 minute between reset emails

export function generateResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

export function resetExpiryDate(minutes = RESET_TTL_MINUTES) {
  return new Date(Date.now() + minutes * 60 * 1000);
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

function resetEmailHtml({ name, resetUrl }) {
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
                  We received a request to reset the password for your ConnectFlow account.
                </p>
                <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
                  Click the button below to choose a new password.
                </p>
                <div style="text-align:center;margin:0 0 22px;">
                  <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 26px;border-radius:10px;background:#059669;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                    Reset password
                  </a>
                </div>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">
                  This link expires in ${RESET_TTL_MINUTES} minutes and can be used only once.
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">
                  If you did not request a password reset, you can safely ignore this email. Your password will stay the same.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                  If the button does not work, copy and paste this link in your browser:<br />
                  <span style="word-break:break-all;color:#047857;">${escapeHtml(resetUrl)}</span>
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

function resetEmailText({ name, resetUrl }) {
  return [
    `Hi ${name},`,
    "",
    "We received a request to reset the password for your ConnectFlow account.",
    "",
    "Choose a new password here:",
    resetUrl,
    "",
    `This link expires in ${RESET_TTL_MINUTES} minutes and can be used only once.`,
    "If you did not request a password reset, you can safely ignore this email.",
  ].join("\n");
}

/**
 * Password reset email bhejta hai. SMTP fail ho to EMAIL_SEND_FAILED throw hota hai
 * (dev mein link console par print hota hai taake testing ho sake).
 */
export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  try {
    await sendMail({
      to,
      subject: "Reset your ConnectFlow password",
      html: resetEmailHtml({ name, resetUrl }),
      text: resetEmailText({ name, resetUrl }),
    });
  } catch (error) {
    console.error("[auth] Password reset email send failed:", error.message);

    if (process.env.NODE_ENV !== "production") {
      console.warn(`[auth] DEV PASSWORD RESET LINK for ${to} => ${resetUrl}`);
    }

    const failure = new Error("EMAIL_SEND_FAILED");
    failure.code = "EMAIL_SEND_FAILED";
    throw failure;
  }
}
