import Link from "next/link";
import { Icon, WhatsAppIcon } from "@/app/components/icons";

function formatConnectedDate(value, timeZone) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }
}

export default function WhatsAppStatusCard({
  whatsapp = {},
  timeZone,
  isDemo = false,
}) {
  const connected = Boolean(whatsapp.connected);
  const manageHref = isDemo
    ? "/demo/settings?tab=whatsapp"
    : "/settings?tab=whatsapp";
  const displayNumber =
    whatsapp.displayPhoneNumber || whatsapp.number || "WhatsApp number";
  const connectedLabel = connected
    ? formatConnectedDate(whatsapp.connectedAt, timeZone)
    : "";

  return (
    <section
      aria-label="WhatsApp connection status"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          WhatsApp Connection
        </h2>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
            connected
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? "bg-emerald-500" : "bg-amber-500"
            }`}
            aria-hidden="true"
          />
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>

      <div className="mt-4 flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            connected
              ? "bg-emerald-50 text-emerald-600"
              : "bg-slate-100 text-slate-400"
          }`}
        >
          <WhatsAppIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          {connected ? (
            <>
              <p className="truncate text-[13px] font-semibold text-slate-800">
                {displayNumber}
              </p>
              {whatsapp.verifiedName ? (
                <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                  {whatsapp.verifiedName}
                </p>
              ) : null}
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                {connectedLabel
                  ? `Connected on ${connectedLabel}. Messages are syncing with your inbox.`
                  : "Messages are syncing with your inbox."}
              </p>
            </>
          ) : (
            <>
              <p className="text-[13px] font-semibold text-slate-800">
                Connect your business number
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                Link WhatsApp Business to send and receive customer messages
                from ConnectFlow.
              </p>
            </>
          )}
        </div>
      </div>

      <Link
        href={manageHref}
        className={`mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-semibold transition ${
          connected
            ? "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            : "bg-emerald-700 text-white hover:bg-emerald-800"
        }`}
      >
        {connected ? "Manage Connection" : "Connect WhatsApp"}
        <Icon name="chevronRight" className="h-3.5 w-3.5" strokeWidth={2.2} />
      </Link>
    </section>
  );
}
