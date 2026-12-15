"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, ErrorAlert } from "@/app/components/ui";
import BusinessSetup from "./BusinessSetup";
import OnboardingSidebar from "./OnboardingSidebar";
import WhatsAppIntegration from "./WhatsAppIntegration";

/* ---------- (a) Lists ---------- */
const HEADINGS = {
  1: {
    title: "Tell us about your business",
    sub: "This will help us personalize your dashboard experience",
  },
  2: {
    title: "Business Setup",
    sub: "Tell us more about your business so we can customize your experience.",
  },
  3: {
    title: "Connect your WhatsApp",
    sub: "Connect your WhatsApp Business number to start messaging",
  },
};

const categories = [
  "Clinic / Healthcare",
  "Salon / Spa",
  "Retail Store",
  "Restaurant / Cafe",
  "Real Estate",
  "Education",
  "Other",
];

const countries = ["Pakistan", "India", "UAE", "Saudi Arabia", "United Kingdom", "United States"];

const timezones = [
  { value: "Asia/Karachi", label: "(GMT+05:00) Pakistan Standard Time" },
  { value: "Asia/Dubai", label: "(GMT+04:00) Gulf Standard Time" },
  { value: "Asia/Kolkata", label: "(GMT+05:30) India Standard Time" },
  { value: "Europe/London", label: "(GMT+00:00) London" },
];

/* ---------- chhota helper: label + input ---------- */
function Field({ id, label, required = true, icon, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label} {required ? <span className="text-red-500">*</span> : null}
      </label>
      <div className="relative">
        {children}
        {icon ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-slate-400">
            {icon}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default function OnboardingForm({ defaults }) {
  /* ---------- (b) Logic ---------- */
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(defaults);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState({});
  const [okFields, setOkFields] = useState({});
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setOkFields((prev) => ({ ...prev, [field]: false }));
  }

  async function checkField(field) {
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "check",
          step,
          business: form,
          fields: [field],
        }),
      });
      const data = await response.json().catch(() => ({}));
      const message = data.errors?.[field];
      setErrors((prev) => ({ ...prev, [field]: message }));
      setOkFields((prev) => ({ ...prev, [field]: !message }));
    } catch {
      setErrors((prev) => ({ ...prev, [field]: "Connection error. Try again." }));
    }
  }
  function validateStep2() {
    if (!form.category) return "Please select a business category.";
    if (!form.businessType) return "Please select a business type.";
    if (!form.employees) return "Please select number of employees.";
    if (!form.branches) return "Please select number of branches.";
    if (!(form.services || []).length) return "Please add at least one primary service.";
    if (!(form.workingDays || []).length) return "Please select at least one working day.";
    if (!form.openTime || !form.closeTime) return "Please set your business hours.";
    return "";
  }

  function validateStep1() {
    if (!form.name.trim()) return "Please enter your business name.";
    if (!form.category) return "Please select a business category.";
    if (!form.email.trim()) return "Please enter your business email.";
    if (!form.phone.trim()) return "Please enter your business phone number.";
    if (!form.address.trim()) return "Please enter your business address.";
    if (!form.city.trim()) return "Please enter your city.";
    if (!form.country) return "Please select your country.";
    if (!form.timezone) return "Please select your time zone.";
    return "";
  }

  async function onSubmit(event) {
    event.preventDefault();
    setNotice("");

    if (step === 1) {
      const message = validateStep1();
      if (message) {
        setError(message);
        return;
      }
      setError("");
      setStep(2);
      return;
    }

    if (step === 2) {
      const message = validateStep2();
      if (message) {
        setError(message);
        return;
      }
      setError("");
      setStep(3);
      return;
    }

    if (step === 3) {
      const digits = String(form.whatsappNumber || "").replace(/\D/g, "");
      if (!digits) {
        setErrors((prev) => ({ ...prev, whatsappNumber: "WhatsApp number is required." }));
        return;
      }
      if (digits.length < 10) {
        setErrors((prev) => ({ ...prev, whatsappNumber: "Enter a valid WhatsApp number." }));
        return;
      }

      setSaving(true);
      try {
        const response = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "save",
            step: 3,
            business: { ...form, whatsappNumber: digits },
            complete: true,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) {
          setErrors(data.errors || {});
          setError(data.error || "Please fix the highlighted fields.");
          return;
        }

        router.replace("/dashboard");
        router.refresh();
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setSaving(false);
      }
      return;
    }
  }

  function saveAndExit() {
    setNotice("Save & Exit will work after we connect the save API (next step).");
  }

  /* ---------- (c) Design ---------- */
  return (
    <div className="min-h-screen bg-[#f6faf7]">
      {/* 1. TOP HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-base text-white">
              💬
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold text-slate-900">ConnectFlow</span>
              <span className="block text-xs text-slate-500">WhatsApp CRM</span>
            </span>
          </div>

          <div className="ml-auto flex items-center gap-3 sm:gap-6">
            <span className="hidden items-center gap-1.5 text-sm font-medium text-emerald-700 sm:flex">
              🛡️ Secure Setup
            </span>
            <div className="w-32 sm:w-56">
              <p className="mb-1 text-xs font-semibold text-slate-700">Step {step} of 3</p>
              <div className="h-1.5 w-full rounded-full bg-slate-200">
                <div
                  className="h-1.5 rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${(step / 3) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* BODY: sidebar + card */}
<main className="px-4 py-8 lg:pl-[300px]">
        {/* 2. SIDEBAR */}
        <OnboardingSidebar
          step={step}
          onSelect={(nextStep) => {
            setError("");
            setStep(nextStep);
          }}
        />

        {/* 3. CARD */}
<section className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-2xl">
              🏪
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {HEADINGS[step].title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{HEADINGS[step].sub}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="mt-8" noValidate>
            <ErrorAlert>{error}</ErrorAlert>

            {notice ? (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                {notice}
              </p>
            ) : null}

            {/* STEP 1 — business information */}
            {step === 1 ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field id="name" label="Business Name" icon="🏪">
                    <input
                      id="name"
                      className={`${inputClass} pr-10`}
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      placeholder="e.g. City Dental Clinic"
                    />
                  </Field>
                </div>

                <Field id="category" label="Business Category">
                  <select
                    id="category"
                    className={inputClass}
                    value={form.category}
                    onChange={(event) => update("category", event.target.value)}
                  >
                    <option value="">Select your industry</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field id="email" label="Business Email" icon="✉️">
                  <input
                    id="email"
                    type="email"
                    className={`${inputClass} pr-10`}
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    placeholder="business@example.com"
                  />
                </Field>

                <Field id="phone" label="Business Phone">
                  <div className="flex">
                    <span className="flex items-center rounded-l-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
                      🇵🇰 +92
                    </span>
                    <input
                      id="phone"
                      className="w-full rounded-r-xl border border-l-0 border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="301 2345678"
                      inputMode="tel"
                    />
                  </div>
                </Field>

                <Field id="website" label="Business Website" required={false}>
                  <input
                    id="website"
                    className={inputClass}
                    value={form.website}
                    onChange={(event) => update("website", event.target.value)}
                    placeholder="www.yourbusiness.com"
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field id="address" label="Business Address" icon="📍">
                    <input
                      id="address"
                      className={`${inputClass} pr-10`}
                      value={form.address}
                      onChange={(event) => update("address", event.target.value)}
                      placeholder="Enter your complete business address"
                    />
                  </Field>
                </div>

                <Field id="city" label="City">
                  <input
                    id="city"
                    className={inputClass}
                    value={form.city}
                    onChange={(event) => update("city", event.target.value)}
                    placeholder="Enter city"
                  />
                </Field>

                <Field id="country" label="Country">
                  <select
                    id="country"
                    className={inputClass}
                    value={form.country}
                    onChange={(event) => update("country", event.target.value)}
                  >
                    {countries.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="sm:col-span-2">
                  <Field id="timezone" label="Time Zone">
                    <select
                      id="timezone"
                      className={inputClass}
                      value={form.timezone}
                      onChange={(event) => update("timezone", event.target.value)}
                    >
                      {timezones.map((zone) => (
                        <option key={zone.value} value={zone.value}>
                          {zone.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
            ) : null}

            {step === 2 ? <BusinessSetup form={form} update={update} /> : null}

            {step === 3 ? (
              <WhatsAppIntegration
                form={form}
                update={update}
                errors={errors}
                okFields={okFields}
                onCheck={checkField}
              />
            ) : null}

            {/* 4. FOOTER BUTTONS */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick={saveAndExit}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                💾 Save & Exit
              </button>

              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="ml-auto rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ← Back
                </button>
              ) : null}

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : step === 3 ? "Finish" : "Continue →"}
              </button>
            </div>

            <p className="mt-4 text-center text-xs text-slate-500">
              ⓘ You can always update this information later
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}