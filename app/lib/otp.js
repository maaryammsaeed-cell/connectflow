import { sendMail } from "./mailer";
import { generateOtp, hashOtp } from "./auth";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute

/* ------------------------------------------------------------------ */
/*  Email template                                                     */
/* ------------------------------------------------------------------ */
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

function otpEmailHtml({ name, code }) {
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
                <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
                  Use the code below to verify your email address and finish signing in to ConnectFlow.
                </p>
                <div style="text-align:center;margin:0 0 22px;">
                  <div style="display:inline-block;padding:14px 26px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;font-size:30px;font-weight:700;letter-spacing:10px;color:#047857;">
                    ${code}
                  </div>
                </div>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">
                  This code expires in ${OTP_TTL_MINUTES} minutes. Never share it with anyone.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                  If you did not request this code, you can safely ignore this email.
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

function otpEmailText({ name, code }) {
  return [
    `Hi ${name},`,
    "",
    `Your ConnectFlow verification code is: ${code}`,
    "",
    `This code expires in ${OTP_TTL_MINUTES} minutes. Never share it with anyone.`,
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
export function resendWaitSeconds(user) {
  if (!user?.otpLastSentAt) return 0;

  const elapsed = Date.now() - new Date(user.otpLastSentAt).getTime();
  if (elapsed >= RESEND_COOLDOWN_MS) return 0;

  return Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
}

/**
 * Naya OTP banata hai, DB mein sirf uska hash save karta hai,
 * phir email bhejta hai. Email fail ho to EMAIL_SEND_FAILED throw hota hai.
 */
export async function issueOtp(user) {
  const code = generateOtp();

  user.otpHash = hashOtp(code, user.email);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  user.otpAttempts = 0;
  user.otpLastSentAt = new Date();
  await user.save();

  try {
    await sendMail({
      to: user.email,
      subject: `${code} is your ConnectFlow verification code`,
      html: otpEmailHtml({ name: user.name, code }),
      text: otpEmailText({ name: user.name, code }),
    });
  } catch (error) {
    console.error("[auth] OTP email send failed:", error.message);

    // Local dev mein SMTP na ho to code server console mein dikh jayega
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[auth] DEV OTP for ${user.email} => ${code}`);
    }

    const failure = new Error("EMAIL_SEND_FAILED");
    failure.code = "EMAIL_SEND_FAILED";
    throw failure;
  }

  return code;
}
