function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function absoluteUrl(appUrl, link) {
  if (!link) return "";
  if (/^https?:\/\//i.test(link)) return link;
  const base = String(appUrl || "").replace(/\/+$/, "");
  if (!base) return "";
  return `${base}${link.startsWith("/") ? "" : "/"}${link}`;
}

export function renderNotificationEmail({
  title,
  body,
  link,
  businessName,
  appUrl,
}) {
  const safeTitle = escapeHtml(title || "Notification");
  const safeBody = escapeHtml(body || "");
  const safeBusiness = escapeHtml(businessName || "ConnectFlow");
  const url = absoluteUrl(appUrl, link);
  const safeUrl = escapeHtml(url);

  const subject = `${businessName ? `${businessName} — ` : ""}${title || "Notification"}`;

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:24px">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#059669;font-weight:700">
          ${safeBusiness}
        </p>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a">${safeTitle}</h1>
        ${safeBody ? `<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155">${safeBody}</p>` : ""}
        ${
          safeUrl
            ? `<a href="${safeUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:10px">Open in ConnectFlow</a>`
            : ""
        }
        <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#94a3b8">
          You are receiving this email because important business notifications are enabled in your ConnectFlow notification settings.
        </p>
      </div>
    </div>
  `.trim();

  const textLines = [
    businessName ? `${businessName}` : "",
    title || "Notification",
    "",
    body || "",
    url ? `\nOpen in ConnectFlow: ${url}` : "",
  ].filter((line) => line !== "");

  return { subject, html, text: textLines.join("\n") };
}
