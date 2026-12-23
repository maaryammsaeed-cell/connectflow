"use client";

import { labelClass } from "@/app/components/ui";

export default function WhatsAppIntegration({
  form = {},
  update,
  errors = {},
  okFields = {},
  onCheck,
}) {
  const error = errors?.whatsappNumber;
  const success = okFields?.whatsappNumber;

  return (
    <div className="mt-6 space-y-5">
      <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 px-4 py-3 text-xs leading-relaxed text-slate-600 ring-1 ring-emerald-100">
        <span>💬</span>
        <p>
          Add your WhatsApp Business number. This number will appear on the
          dashboard and will be used to receive messages.
        </p>
      </div>

      <div>
        <label htmlFor="whatsappNumber" className={labelClass}>
          WhatsApp Number <span className="text-red-500">*</span>
        </label>

        <div className="flex">
          <span className="flex items-center rounded-l-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
            🇵🇰 +92
          </span>
          <input
            id="whatsappNumber"
            type="tel"
            className={`w-full rounded-r-xl border border-l-0 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
              error
                ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                : success
                  ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100"
                  : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
            }`}
            value={form.whatsappNumber || ""}
            onChange={(event) => update?.("whatsappNumber", event.target.value)}
            onBlur={() => onCheck?.("whatsappNumber")}
            placeholder="300 1234567"
            inputMode="tel"
            aria-invalid={Boolean(error)}
          />
        </div>

        {error ? (
          <p className="mt-1 text-xs font-medium text-red-600">✕ {error}</p>
        ) : success ? (
          <p className="mt-1 text-xs font-medium text-emerald-600">✓ Looks good</p>
        ) : (
          <p className="mt-1.5 text-xs text-slate-400">
            Enter your WhatsApp number without the country code, e.g. 3001234567
          </p>
        )}
      </div>
    </div>
  );
}