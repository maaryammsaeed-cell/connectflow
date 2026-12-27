"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  labelClass,
  ErrorAlert,
  FieldError,
  fieldInputClass,
} from "@/app/components/ui";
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
  {
    value: "Asia/Karachi",
    label: "(GMT+05:00) Pakistan Standard Time — Lahore",
  },
  { value: "Asia/Dubai", label: "(GMT+04:00) Gulf Standard Time" },
  { value: "Asia/Kolkata", label: "(GMT+05:30) India Standard Time" },
  { value: "Europe/London", label: "(GMT+00:00) London" },
];

/* ---------- chhota helper: label + input ---------- */
function Field({ id, label, required = true, icon, error, children }) {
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
      <FieldError>{error}</FieldError>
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
    setErrors((prev) => {
      const next = { ...prev, [field]: undefined };
      if (field === "openTime" || field === "closeTime") {
        next.businessHours = undefined;
      }
      return next;
    });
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
    const nextErrors = {};
    if (!form.category) nextErrors.category = "Please select a business category.";
    if (!form.businessType) nextErrors.businessType = "Please select a business type.";
    if (!form.employees) nextErrors.employees = "Please select number of employees.";
    if (!form.branches) nextErrors.branches = "Please select number of branches.";
    if (!(form.services || []).length) {
      nextErrors.services = "Please add at least one primary service.";
    } else if ((form.services || []).length > 10) {
      nextErrors.services = "Maximum 10 services allowed.";
    }
    if (!(form.workingDays || []).length) {
      nextErrors.workingDays = "Please select at least one working day.";
    }
    if (!form.openTime || !form.closeTime) {
      nextErrors.businessHours = "Please set your business hours.";
    } else if (form.openTime >= form.closeTime) {
      nextErrors.businessHours = "Closing time must be after opening time.";
    }
    if (String(form.description || "").length > 500) {
      nextErrors.description = "Description must be under 500 characters.";
    }
    const year = String(form.yearEstablished || "").trim();
    if (year) {
      const parsed = Number(year);
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(parsed) || parsed < 1900 || parsed > currentYear) {
        nextErrors.yearEstablished = `Enter a year between 1900 and ${currentYear}.`;
      }
    }
    return nextErrors;
  }

  function validateStep1() {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Please enter your business name.";
    if (!form.category) nextErrors.category = "Please select a business category.";
    if (!form.email.trim()) nextErrors.email = "Please enter your business email.";
    if (!form.phone.trim()) nextErrors.phone = "Please enter your business phone number.";
    if (!form.address.trim()) nextErrors.address = "Please enter your business address.";
    if (!form.city.trim()) nextErrors.city = "Please enter your city.";
    if (!form.country) nextErrors.country = "Please select your country.";
    if (!form.timezone) nextErrors.timezone = "Please select your time zone.";
    return nextErrors;
  }

  const STEP1_FIELDS = [
    "name",
    "category",
    "email",
    "phone",
    "website",
    "address",
    "city",
    "country",
    "timezone",
  ];

  const STEP2_FIELDS = [
    "category",
    "businessType",
    "employees",
    "branches",
    "services",
    "workingDays",
    "businessHours",
    "description",
    "yearEstablished",
    "otherServices",
    "currency",
  ];

  async function finishOnboarding() {
    setSaving(true);
    setError("");
    try {
      const digits = String(form.whatsappNumber || "").replace(/\D/g, "");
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
        const fieldErrors = data.errors || {};
        setErrors(fieldErrors);
        if (STEP1_FIELDS.some((field) => fieldErrors[field])) {
          setStep(1);
        } else if (STEP2_FIELDS.some((field) => fieldErrors[field])) {
          setStep(2);
        }
        setError(
          Object.keys(fieldErrors).length > 0
            ? ""
            : data.error || "Something went wrong. Please try again."
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    setNotice("");

    if (step === 1) {
      const nextErrors = validateStep1();
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setError("");
        return;
      }
      setErrors({});
      setError("");
      setStep(2);
      return;
    }

    if (step === 2) {
      const step1Errors = validateStep1();
      const step2Errors = validateStep2();
      const nextErrors = { ...step1Errors, ...step2Errors };
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setError("");
        if (Object.keys(step1Errors).length > 0) setStep(1);
        return;
      }
      setErrors({});
      setError("");
      setStep(3);
      return;
    }

    if (step === 3) {
      const nextErrors = {};
      const digits = String(form.whatsappNumber || "").replace(/\D/g, "");
      if (!digits) {
        nextErrors.whatsappNumber = "WhatsApp number is required.";
      } else if (digits.length < 10) {
        nextErrors.whatsappNumber = "Enter a valid WhatsApp number.";
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setError("");
        return;
      }
      setErrors({});
      setError("");
      await finishOnboarding();
      return;
    }
  }

  function saveAndExit() {
    setNotice("Save & Exit will work after we connect the save API (next step).");
  }

  const flowStep = step;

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
              <p className="mb-1 text-xs font-semibold text-slate-700">
                Step {flowStep} of 3
              </p>
              <div className="h-1.5 w-full rounded-full bg-slate-200">
                <div
                  className="h-1.5 rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${(flowStep / 3) * 100}%` }}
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
            setErrors({});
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
            {notice ? (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                {notice}
              </p>
            ) : null}

            {/* STEP 1 — business information */}
            {step === 1 ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field id="name" label="Business Name" icon="🏪" error={errors.name}>
                    <input
                      id="name"
                      className={`${fieldInputClass(Boolean(errors.name))} pr-10`}
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      placeholder="e.g. City Dental Clinic"
                    />
                  </Field>
                </div>

                <Field id="category" label="Business Category" error={errors.category}>
                  <select
                    id="category"
                    className={fieldInputClass(Boolean(errors.category))}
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

                <Field id="email" label="Business Email" icon="✉️" error={errors.email}>
                  <input
                    id="email"
                    type="email"
                    className={`${fieldInputClass(Boolean(errors.email))} pr-10`}
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    placeholder="business@example.com"
                  />
                </Field>

                <Field id="phone" label="Business Phone" error={errors.phone}>
                  <div className="flex">
                    <span className="flex items-center rounded-l-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
                      🇵🇰 +92
                    </span>
                    <input
                      id="phone"
                      className={`w-full rounded-r-xl border border-l-0 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
                        errors.phone
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
                      }`}
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="301 2345678"
                      inputMode="tel"
                    />
                  </div>
                </Field>

                <Field id="website" label="Business Website" required={false} error={errors.website}>
                  <input
                    id="website"
                    className={fieldInputClass(Boolean(errors.website))}
                    value={form.website}
                    onChange={(event) => update("website", event.target.value)}
                    placeholder="www.yourbusiness.com"
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field id="address" label="Business Address" icon="📍" error={errors.address}>
                    <input
                      id="address"
                      className={`${fieldInputClass(Boolean(errors.address))} pr-10`}
                      value={form.address}
                      onChange={(event) => update("address", event.target.value)}
                      placeholder="Enter your complete business address"
                    />
                  </Field>
                </div>

                <Field id="city" label="City" error={errors.city}>
                  <input
                    id="city"
                    className={fieldInputClass(Boolean(errors.city))}
                    value={form.city}
                    onChange={(event) => update("city", event.target.value)}
                    placeholder="Enter city"
                  />
                </Field>

                <Field id="country" label="Country" error={errors.country}>
                  <select
                    id="country"
                    className={fieldInputClass(Boolean(errors.country))}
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
                  <Field id="timezone" label="Time Zone" error={errors.timezone}>
                    <select
                      id="timezone"
                      className={fieldInputClass(Boolean(errors.timezone))}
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

            {step === 2 ? (
              <BusinessSetup form={form} update={update} errors={errors} />
            ) : null}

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
            {error ? (
              <div className="mt-6">
                <ErrorAlert>{error}</ErrorAlert>
              </div>
            ) : null}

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