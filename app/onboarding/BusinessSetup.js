"use client";

import { useState } from "react";
import { inputClass, labelClass } from "@/app/components/ui";

const businessTypes = ["Private Clinic", "Hospital", "Franchise", "Solo Practice", "Other"];
const employeeOptions = ["1-5", "5-10", "10-50", "50-200", "200+"];
const branchOptions = ["1 Branch", "2-5 Branches", "6-10 Branches", "10+ Branches"];
const currencies = [
  "PKR - Pakistani Rupee",
  "USD - US Dollar",
  "AED - UAE Dirham",
  "INR - Indian Rupee",
  "GBP - British Pound",
];
const serviceOptions = [
  "Teeth Cleaning",
  "Braces",
  "Dental Implants",
  "Root Canal",
  "Whitening",
  "General Checkup",
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function SectionTitle({ children }) {
  return <h3 className="text-base font-semibold text-slate-900">{children}</h3>;
}

function Field({ id, label, required = true, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label} {required ? <span className="text-red-500">*</span> : null}
      </label>
      {children}
    </div>
  );
}

export default function BusinessSetup({ form, update }) {
  const [otherDraft, setOtherDraft] = useState("");

  const services = form.services || [];
  const otherServices = form.otherServices || [];
  const workingDays = form.workingDays || [];

  function addService(value) {
    const clean = value.trim();
    if (!clean || services.includes(clean)) return;
    update("services", [...services, clean]);
  }

  function removeService(value) {
    update("services", services.filter((item) => item !== value));
  }

  function addOtherService() {
    const clean = otherDraft.trim();
    if (!clean || otherServices.includes(clean)) return;
    update("otherServices", [...otherServices, clean]);
    setOtherDraft("");
  }

  function removeOtherService(value) {
    update("otherServices", otherServices.filter((item) => item !== value));
  }

  function toggleDay(day) {
    if (workingDays.includes(day)) {
      update("workingDays", workingDays.filter((item) => item !== day));
    } else {
      update("workingDays", [...workingDays, day]);
    }
  }

  return (
    <div className="mt-6 space-y-7">
      {/* 1. Industry & Business Type */}
      <div className="space-y-4">
        <SectionTitle>Industry &amp; Business Type</SectionTitle>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="category2" label="Business Category">
            <select
              id="category2"
              className={inputClass}
              value={form.category || ""}
              onChange={(event) => update("category", event.target.value)}
            >
              <option value="">Select category</option>
              {[
                "Clinic / Healthcare",
                "Salon / Spa",
                "Retail Store",
                "Restaurant / Cafe",
                "Real Estate",
                "Education",
                "Other",
              ].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>

          <Field id="businessType" label="Business Type">
            <select
              id="businessType"
              className={inputClass}
              value={form.businessType || ""}
              onChange={(event) => update("businessType", event.target.value)}
            >
              <option value="">Select type</option>
              {businessTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 px-4 py-3 text-xs leading-relaxed text-slate-600 ring-1 ring-emerald-100">
          <span>💡</span>
          <p>We will customize your CRM experience based on your industry.</p>
        </div>
      </div>

      {/* 2. Business Details */}
      <div className="space-y-4">
        <SectionTitle>Business Details</SectionTitle>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="employees" label="Number of Employees">
            <select
              id="employees"
              className={inputClass}
              value={form.employees || ""}
              onChange={(event) => update("employees", event.target.value)}
            >
              <option value="">Select employees</option>
              {employeeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field id="branches" label="Number of Branches">
            <select
              id="branches"
              className={inputClass}
              value={form.branches || ""}
              onChange={(event) => update("branches", event.target.value)}
            >
              <option value="">Select branches</option>
              {branchOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field id="yearEstablished" label="Year Established" required={false}>
            <input
              id="yearEstablished"
              className={inputClass}
              value={form.yearEstablished || ""}
              onChange={(event) => update("yearEstablished", event.target.value)}
              placeholder="2021"
              inputMode="numeric"
            />
          </Field>

          <Field id="currency" label="Currency" required={false}>
            <select
              id="currency"
              className={inputClass}
              value={form.currency || currencies[0]}
              onChange={(event) => update("currency", event.target.value)}
            >
              {currencies.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {/* 3. Services & Offerings */}
      <div className="space-y-4">
        <SectionTitle>Services &amp; Offerings</SectionTitle>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="primaryServices" label="Primary Services">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <div className="flex flex-wrap gap-2">
                {services.length === 0 ? (
                  <span className="py-1 text-xs text-slate-400">No services added yet</span>
                ) : (
                  services.map((service) => (
                    <span
                      key={service}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100"
                    >
                      {service}
                      <button
                        type="button"
                        onClick={() => removeService(service)}
                        className="text-emerald-600 hover:text-emerald-900"
                        aria-label={`Remove ${service}`}
                      >
                        ×
                      </button>
                    </span>
                  ))
                )}
              </div>

              <select
                value=""
                onChange={(event) => addService(event.target.value)}
                className="mt-2 w-full bg-transparent py-1 text-xs text-slate-500 outline-none"
              >
                <option value="">+ Add a service</option>
                {serviceOptions
                  .filter((service) => !services.includes(service))
                  .map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
              </select>
            </div>
          </Field>

          <Field id="otherServices" label="Other Services" required={false}>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <input
                id="otherServices"
                value={otherDraft}
                onChange={(event) => setOtherDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addOtherService();
                  }
                }}
                placeholder="Add other services"
                className="w-full bg-transparent py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />

              {otherServices.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {otherServices.map((service) => (
                    <span
                      key={service}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100"
                    >
                      {service}
                      <button
                        type="button"
                        onClick={() => removeOtherService(service)}
                        className="text-emerald-600 hover:text-emerald-900"
                        aria-label={`Remove ${service}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Press Enter to add multiple services
            </p>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="workingDays" label="Working Days">
            <div className="flex flex-wrap gap-2 pt-1">
              {DAYS.map((day) => {
                const active = workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-emerald-700 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field id="businessHours" label="Business Hours">
            <div className="flex items-center gap-2">
              <input
                type="time"
                className={inputClass}
                value={form.openTime || "09:00"}
                onChange={(event) => update("openTime", event.target.value)}
              />
              <span className="text-slate-400">-</span>
              <input
                type="time"
                className={inputClass}
                value={form.closeTime || "18:00"}
                onChange={(event) => update("closeTime", event.target.value)}
              />
            </div>
          </Field>
        </div>

        <Field id="description" label="Business Description" required={false}>
          <textarea
            id="description"
            rows={4}
            maxLength={500}
            className={inputClass}
            value={form.description || ""}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Write a short description about your business..."
          />
          <p className="mt-1 text-right text-xs text-slate-400">
            {(form.description || "").length}/500
          </p>
        </Field>
      </div>
    </div>
  );
}