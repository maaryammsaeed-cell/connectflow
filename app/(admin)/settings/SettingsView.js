"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FieldError,
  fieldInputClass,
  labelClass,
} from "@/app/components/ui";

const CATEGORIES = [
  "Clinic / Healthcare",
  "Salon / Spa",
  "Retail Store",
  "Restaurant / Cafe",
  "Real Estate",
  "Education",
  "Other",
];

const COUNTRIES = [
  "Pakistan",
  "India",
  "UAE",
  "Saudi Arabia",
  "United Kingdom",
  "United States",
];

const TIMEZONES = [
  { value: "Asia/Karachi", label: "(GMT+05:00) Pakistan Standard Time" },
  { value: "Asia/Dubai", label: "(GMT+04:00) Gulf Standard Time" },
  { value: "Asia/Kolkata", label: "(GMT+05:30) India Standard Time" },
  { value: "Europe/London", label: "(GMT+00:00) London" },
];

const BUSINESS_TYPES = [
  "Private Clinic",
  "Hospital",
  "Franchise",
  "Solo Practice",
  "Other",
];

const EMPLOYEE_OPTIONS = ["1-5", "5-10", "10-50", "50-200", "200+"];
const BRANCH_OPTIONS = [
  "1 Branch",
  "2-5 Branches",
  "6-10 Branches",
  "10+ Branches",
];

const CURRENCIES = [
  "PKR - Pakistani Rupee",
  "USD - US Dollar",
  "AED - UAE Dirham",
  "INR - Indian Rupee",
  "GBP - British Pound",
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const SERVICE_OPTIONS_BY_CATEGORY = {
  "Clinic / Healthcare": [
    "General Checkup",
    "Consultation",
    "Teeth Cleaning",
    "Braces",
    "Dental Implants",
    "Root Canal",
    "Whitening",
    "Vaccination",
    "Lab Tests",
  ],
  "Salon / Spa": [
    "Haircut & Styling",
    "Hair Coloring",
    "Facial & Cleanup",
    "Manicure & Pedicure",
    "Massage & Spa",
    "Bridal Makeup",
  ],
  "Retail Store": [
    "In-store Shopping",
    "Home Delivery",
    "Online Orders",
    "Custom Orders",
    "Gift Cards",
    "Wholesale",
  ],
  "Restaurant / Cafe": [
    "Dine-in",
    "Takeaway",
    "Food Delivery",
    "Catering",
    "Table Reservation",
    "Online Ordering",
  ],
  "Real Estate": [
    "Property Sales",
    "Property Rentals",
    "Property Management",
    "Property Valuation",
    "Investment Advisory",
    "Consultation",
  ],
  Education: [
    "Admissions",
    "Online Classes",
    "Test Preparation",
    "Tutoring",
    "Career Counseling",
    "Certification Courses",
  ],
  Other: [
    "Consultation",
    "Sales",
    "Customer Support",
    "Installation",
    "Maintenance",
    "Delivery",
  ],
};

const PROFILE_FIELDS = [
  "name",
  "category",
  "email",
  "phone",
  "website",
  "address",
  "city",
  "country",
  "timezone",
  "description",
];

const OPERATION_FIELDS = [
  "businessType",
  "employees",
  "branches",
  "yearEstablished",
  "currency",
  "services",
  "otherServices",
  "workingDays",
  "openTime",
  "closeTime",
];

const ICON_PATHS = {
  profile: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6",
  operations:
    "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  whatsapp:
    "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  account:
    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  check: "M20 6L9 17l-5-5",
  close: "M18 6L6 18M6 6l12 12",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  arrow: "M5 12h14M12 5l7 7-7 7",
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function pickFields(source, fields) {
  const result = {};
  for (const field of fields) {
    const value = source?.[field];
    result[field] = Array.isArray(value) ? [...value] : value ?? "";
  }
  return result;
}

function getServiceOptions(category) {
  const options =
    SERVICE_OPTIONS_BY_CATEGORY[category] || SERVICE_OPTIONS_BY_CATEGORY.Other;
  return [...options, "Other"];
}

function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describeWebhookLog(log) {
  if (log.outcome === "invalid_signature") {
    return {
      label: "Invalid signature",
      tone: "bg-rose-50 text-rose-700 ring-rose-200",
      detail: "Meta ki request ka signature match nahi hua — APP_SECRET check karo.",
    };
  }
  if (log.outcome === "bad_json") {
    return {
      label: "Bad request",
      tone: "bg-rose-50 text-rose-700 ring-rose-200",
      detail: "Request body JSON nahi thi.",
    };
  }
  if (log.outcome === "processing_error") {
    return {
      label: "Processing error",
      tone: "bg-rose-50 text-rose-700 ring-rose-200",
      detail: log.error || "Webhook process karte waqt error aaya.",
    };
  }
  if ((log.unmatchedPhoneNumberIds || []).length > 0) {
    return {
      label: "No business matched",
      tone: "bg-amber-50 text-amber-700 ring-amber-200",
      detail: `Phone number ID ${log.unmatchedPhoneNumberIds.join(
        ", "
      )} kisi connected business se match nahi hua. Settings → WhatsApp Integration se ye number dobara connect karo.`,
    };
  }
  if (log.messagesSaved > 0) {
    return {
      label: `${log.messagesSaved} message${
        log.messagesSaved > 1 ? "s" : ""
      } saved`,
      tone: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      detail: "Customer ka message inbox mein save ho gaya.",
    };
  }
  if (log.duplicates > 0) {
    return {
      label: "Duplicate ignored",
      tone: "bg-slate-100 text-slate-600 ring-slate-200",
      detail: "Ye message pehle se save tha (Meta retry).",
    };
  }
  if (log.statusesSeen > 0) {
    return {
      label: "Delivery status update",
      tone: "bg-slate-100 text-slate-600 ring-slate-200",
      detail: "Sirf message ka sent/delivered/read status aaya tha.",
    };
  }
  return {
    label: "Event received",
    tone: "bg-slate-100 text-slate-600 ring-slate-200",
    detail: "Webhook aaya lekin koi naya message nahi tha.",
  };
}

function Field({
  id,
  label,
  required = false,
  error,
  hint,
  className = "",
  children,
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}{" "}
        {required ? <span className="text-red-500">*</span> : null}
      </label>
      {children}
      {hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
      <FieldError>{error}</FieldError>
    </div>
  );
}

function SaveBar({ dirty, saving, savedLabel, onReset, saveLabel = "Save changes" }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
        {dirty ? (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            You have unsaved changes
          </>
        ) : (
          <>
            <Icon name="check" className="h-3.5 w-3.5 text-emerald-600" />
            {savedLabel}
          </>
        )}
      </p>

      <div className="flex items-center gap-2">
        {dirty ? (
          <button
            type="button"
            onClick={onReset}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Discard
          </button>
        ) : null}
        <button
          type="submit"
          disabled={!dirty || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : saveLabel}
        </button>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title, description, badge }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-500">
            {description}
          </p>
        </div>
      </div>
      {badge}
    </div>
  );
}

export default function SettingsView({
  initialBusiness,
  initialWhatsapp,
  workspace,
  account,
  diagnostics,
  canManage,
}) {
  const router = useRouter();

  const tabs = canManage
    ? [
        {
          id: "profile",
          label: "Business Profile",
          icon: "profile",
          hint: "Identity & contact details",
        },
        {
          id: "operations",
          label: "Operations",
          icon: "operations",
          hint: "Services & working hours",
        },
        {
          id: "whatsapp",
          label: "WhatsApp Integration",
          icon: "whatsapp",
          hint: "Business number",
        },
        {
          id: "system",
          label: "System Status",
          icon: "shield",
          hint: "WhatsApp diagnostics",
        },
        {
          id: "account",
          label: "Account & Workspace",
          icon: "account",
          hint: "Workspace overview",
        },
      ]
    : [
        {
          id: "account",
          label: "Account & Workspace",
          icon: "account",
          hint: "Workspace overview",
        },
      ];

  const [tab, setTab] = useState(tabs[0].id);
  const [saved, setSaved] = useState(initialBusiness);
  const [form, setForm] = useState(initialBusiness);
  const [errors, setErrors] = useState({});
  const [savingSection, setSavingSection] = useState("");
  const [notice, setNotice] = useState(null);
  const [otherDraft, setOtherDraft] = useState("");

  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [whatsappInput, setWhatsappInput] = useState(
    initialWhatsapp.number || ""
  );
  const [connectForm, setConnectForm] = useState({
    phoneNumberId: initialWhatsapp.phoneNumberId || "",
    wabaId: initialWhatsapp.wabaId || "",
    accessToken: "",
  });
  const [connectErrors, setConnectErrors] = useState({});
  const [connectError, setConnectError] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const profileDirty =
    JSON.stringify(pickFields(form, PROFILE_FIELDS)) !==
    JSON.stringify(pickFields(saved, PROFILE_FIELDS));
  const operationsDirty =
    JSON.stringify(pickFields(form, OPERATION_FIELDS)) !==
    JSON.stringify(pickFields(saved, OPERATION_FIELDS));
  const whatsappDirty =
    String(whatsappInput || "").trim() !== String(whatsapp.number || "");

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      if (field === "openTime" || field === "closeTime") {
        delete next.businessHours;
      }
      return next;
    });
  }

  function discard(fields) {
    setForm((prev) => ({ ...prev, ...pickFields(saved, fields) }));
    setErrors({});
  }

  async function saveBusiness(fields, successMessage) {
    if (savingSection) return;
    setSavingSection(tab);
    setErrors({});
    setNotice(null);

    const payload = pickFields(form, fields);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "business", business: payload }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setErrors(data.errors || {});
        setNotice({
          tone: "error",
          text: data.error || "Could not save changes. Please try again.",
        });
        return;
      }

      const serverBusiness = data.business || {};
      setSaved((prev) => ({ ...prev, ...serverBusiness }));
      setForm((prev) => ({
        ...prev,
        ...pickFields({ ...payload, ...serverBusiness }, fields),
      }));
      setNotice({ tone: "ok", text: successMessage });
      router.refresh();
    } catch {
      setNotice({
        tone: "error",
        text: "Network error. Please check your connection and try again.",
      });
    } finally {
      setSavingSection("");
    }
  }

  async function saveWhatsapp(event) {
    event.preventDefault();
    if (savingSection) return;

    setSavingSection("whatsapp");
    setErrors({});
    setNotice(null);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "whatsapp",
          whatsappNumber: whatsappInput,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setErrors(data.errors || {});
        setNotice({
          tone: "error",
          text: data.error || "Could not update the WhatsApp number.",
        });
        return;
      }

      // Sirf business contact number badla hai; Meta connection waisi hi rehti hai
      const nextNumber = data.whatsappNumber || "";
      setWhatsapp((prev) => ({ ...prev, number: nextNumber }));
      setWhatsappInput(nextNumber);
      setNotice({
        tone: "ok",
        text: data.changed
          ? "WhatsApp business contact number updated."
          : "WhatsApp business contact number saved.",
      });
      router.refresh();
    } catch {
      setNotice({
        tone: "error",
        text: "Network error. Please check your connection and try again.",
      });
    } finally {
      setSavingSection("");
    }
  }

  function updateConnectField(field, value) {
    setConnectForm((prev) => ({ ...prev, [field]: value }));
    setConnectErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setConnectError("");
  }

  async function connectWhatsapp(event) {
    event.preventDefault();
    if (connecting) return;

    setConnecting(true);
    setConnectError("");
    setConnectErrors({});
    setNotice(null);

    try {
      const response = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(connectForm),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setConnectErrors(data.errors || {});
        setConnectError(
          data.error ||
            "Could not connect WhatsApp. Please check the credentials and try again."
        );
        return;
      }

      const status = data.status || {};
      setWhatsapp(status);
      setConnectForm({
        phoneNumberId: status.phoneNumberId || connectForm.phoneNumberId,
        wabaId: status.wabaId || connectForm.wabaId,
        accessToken: "",
      });
      setNotice({ tone: "ok", text: "WhatsApp connected successfully." });
      router.refresh();
    } catch {
      setConnectError(
        "Network error. Please check your connection and try again."
      );
    } finally {
      setConnecting(false);
    }
  }

  async function disconnectWhatsapp() {
    if (disconnecting || connecting) return;
    if (
      !window.confirm(
        "Disconnect WhatsApp from this workspace? You will stop receiving new messages until you reconnect."
      )
    ) {
      return;
    }

    setDisconnecting(true);
    setConnectError("");
    setConnectErrors({});
    setNotice(null);

    try {
      const response = await fetch("/api/whatsapp/disconnect", {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setConnectError(
          data.error || "Could not disconnect WhatsApp. Please try again."
        );
        return;
      }

      const status = data.status || {};
      setWhatsapp(status);
      setConnectForm({
        phoneNumberId: "",
        wabaId: "",
        accessToken: "",
      });
      setNotice({ tone: "ok", text: "WhatsApp disconnected." });
      router.refresh();
    } catch {
      setConnectError(
        "Network error. Please check your connection and try again."
      );
    } finally {
      setDisconnecting(false);
    }
  }

  function addService(value) {
    const clean = String(value || "").trim();
    const services = form.services || [];
    if (!clean || services.includes(clean)) return;
    update("services", [...services, clean]);
  }

  function removeService(value) {
    update(
      "services",
      (form.services || []).filter((item) => item !== value)
    );
  }

  function addOtherService() {
    const clean = otherDraft.trim();
    const otherServices = form.otherServices || [];
    if (!clean || otherServices.includes(clean)) return;
    update("otherServices", [...otherServices, clean]);
    setOtherDraft("");
  }

  function removeOtherService(value) {
    update(
      "otherServices",
      (form.otherServices || []).filter((item) => item !== value)
    );
  }

  function toggleDay(day) {
    const workingDays = form.workingDays || [];
    if (workingDays.includes(day)) {
      update(
        "workingDays",
        workingDays.filter((item) => item !== day)
      );
    } else {
      update("workingDays", [...workingDays, day]);
    }
  }

  const services = form.services || [];
  const otherServices = form.otherServices || [];
  const workingDays = form.workingDays || [];
  const serviceOptions = getServiceOptions(form.category);

  const prefixInputClass = (hasError) =>
    `w-full rounded-r-xl border border-l-0 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
      hasError
        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
        : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
    }`;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50/70">
      <div className="mx-auto max-w-[1160px] px-5 py-7 sm:px-6">
        {/* Page header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link
                href={canManage ? "/dashboard" : "/inbox"}
                className="transition hover:text-emerald-700"
              >
                {canManage ? "Dashboard" : "Inbox"}
              </Link>
              <span>/</span>
              <span className="text-slate-500">Settings</span>
            </div>
            <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-slate-900">
              Settings
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500">
              Manage your business profile, operations, and WhatsApp integration
              from one place.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">
              {(workspace.name || "W").trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="max-w-[190px] truncate text-sm font-semibold text-slate-900">
                {workspace.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {canManage ? "Workspace admin" : "Employee access"}
              </p>
            </div>
          </div>
        </div>

        {!canManage ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
            <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed">
              Business profile, operations, and WhatsApp settings are managed by
              the workspace owner. You can view your account and workspace
              details below.
            </p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
          {/* Section navigation */}
          <aside className="h-fit lg:sticky lg:top-20">
            <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Workspace settings
              </p>
              <nav className="mt-1 flex gap-1 overflow-x-auto lg:flex-col">
                {tabs.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setErrors({});
                      }}
                      className={`flex shrink-0 items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition lg:w-full ${
                        active
                          ? "bg-emerald-50 ring-1 ring-emerald-100"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Icon name={item.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold ${
                            active ? "text-emerald-800" : "text-slate-700"
                          }`}
                        >
                          {item.label}
                          {item.id === "whatsapp" && whatsapp.connected ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          ) : null}
                        </span>
                        <span className="mt-0.5 hidden text-[11px] text-slate-400 lg:block">
                          {item.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="mt-4 hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Icon name="shield" className="h-3.5 w-3.5 text-emerald-600" />
                Admin only changes
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Only the workspace owner can update business details and the
                WhatsApp number.
              </p>
            </div>
          </aside>

          {/* Section content */}
          <div className="min-w-0">
            {tab === "profile" && canManage ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveBusiness(
                    PROFILE_FIELDS,
                    "Business profile updated successfully."
                  );
                }}
                noValidate
                className="space-y-5"
              >
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="profile"
                    title="Business profile"
                    description="Core details about your business shown across the workspace."
                  />

                  <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
                    <div className="sm:col-span-2">
                      <Field
                        id="name"
                        label="Business name"
                        required
                        error={errors.name}
                      >
                        <input
                          id="name"
                          value={form.name || ""}
                          onChange={(event) =>
                            update("name", event.target.value)
                          }
                          className={fieldInputClass(Boolean(errors.name))}
                          placeholder="e.g. City Dental Clinic"
                        />
                      </Field>
                    </div>

                    <Field
                      id="category"
                      label="Business category"
                      required
                      error={errors.category}
                    >
                      <select
                        id="category"
                        value={form.category || ""}
                        onChange={(event) =>
                          update("category", event.target.value)
                        }
                        className={fieldInputClass(Boolean(errors.category))}
                      >
                        <option value="">Select category</option>
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field
                      id="email"
                      label="Business email"
                      required
                      error={errors.email}
                      hint="Used for business communication, separate from your login email."
                    >
                      <input
                        id="email"
                        type="email"
                        value={form.email || ""}
                        onChange={(event) =>
                          update("email", event.target.value)
                        }
                        className={fieldInputClass(Boolean(errors.email))}
                        placeholder="business@example.com"
                      />
                    </Field>

                    <Field
                      id="phone"
                      label="Business phone"
                      required
                      error={errors.phone}
                    >
                      <div className="flex">
                        <span className="flex items-center rounded-l-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
                          🇵🇰 +92
                        </span>
                        <input
                          id="phone"
                          type="tel"
                          value={form.phone || ""}
                          onChange={(event) =>
                            update("phone", event.target.value)
                          }
                          className={prefixInputClass(Boolean(errors.phone))}
                          placeholder="301 2345678"
                          inputMode="tel"
                        />
                      </div>
                    </Field>

                    <Field
                      id="website"
                      label="Business website"
                      error={errors.website}
                      hint="Include http:// or https://"
                    >
                      <input
                        id="website"
                        value={form.website || ""}
                        onChange={(event) =>
                          update("website", event.target.value)
                        }
                        className={fieldInputClass(Boolean(errors.website))}
                        placeholder="https://www.yourbusiness.com"
                      />
                    </Field>

                    <div className="sm:col-span-2">
                      <Field
                        id="address"
                        label="Business address"
                        required
                        error={errors.address}
                      >
                        <input
                          id="address"
                          value={form.address || ""}
                          onChange={(event) =>
                            update("address", event.target.value)
                          }
                          className={fieldInputClass(Boolean(errors.address))}
                          placeholder="Enter your complete business address"
                        />
                      </Field>
                    </div>

                    <Field
                      id="city"
                      label="City"
                      required
                      error={errors.city}
                    >
                      <input
                        id="city"
                        value={form.city || ""}
                        onChange={(event) => update("city", event.target.value)}
                        className={fieldInputClass(Boolean(errors.city))}
                        placeholder="Enter city"
                      />
                    </Field>

                    <Field
                      id="country"
                      label="Country"
                      required
                      error={errors.country}
                    >
                      <select
                        id="country"
                        value={form.country || ""}
                        onChange={(event) =>
                          update("country", event.target.value)
                        }
                        className={fieldInputClass(Boolean(errors.country))}
                      >
                        <option value="">Select country</option>
                        {COUNTRIES.map((country) => (
                          <option key={country} value={country}>
                            {country}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <div className="sm:col-span-2">
                      <Field
                        id="timezone"
                        label="Time zone"
                        required
                        error={errors.timezone}
                      >
                        <select
                          id="timezone"
                          value={form.timezone || ""}
                          onChange={(event) =>
                            update("timezone", event.target.value)
                          }
                          className={fieldInputClass(Boolean(errors.timezone))}
                        >
                          <option value="">Select time zone</option>
                          {TIMEZONES.map((zone) => (
                            <option key={zone.value} value={zone.value}>
                              {zone.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>

                    <div className="sm:col-span-2">
                      <Field
                        id="description"
                        label="Business description"
                        error={errors.description}
                      >
                        <textarea
                          id="description"
                          rows={4}
                          maxLength={500}
                          value={form.description || ""}
                          onChange={(event) =>
                            update("description", event.target.value)
                          }
                          className={fieldInputClass(
                            Boolean(errors.description)
                          )}
                          placeholder="Write a short description about your business..."
                        />
                        <p className="mt-1 text-right text-xs text-slate-400">
                          {(form.description || "").length}/500
                        </p>
                      </Field>
                    </div>
                  </div>

                  <SaveBar
                    dirty={profileDirty}
                    saving={savingSection === "profile"}
                    savedLabel="All profile changes saved"
                    onReset={() => discard(PROFILE_FIELDS)}
                  />
                </section>
              </form>
            ) : null}

            {tab === "operations" && canManage ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveBusiness(
                    OPERATION_FIELDS,
                    "Operations and services updated successfully."
                  );
                }}
                noValidate
              >
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="operations"
                    title="Operations & offerings"
                    description="Business setup details entered during onboarding. Keep them current for accurate workspace context."
                  />

                  <div className="space-y-8 px-5 py-6 sm:px-6">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Company details
                      </h3>
                      <div className="mt-4 grid gap-5 sm:grid-cols-2">
                        <Field
                          id="businessType"
                          label="Business type"
                          required
                          error={errors.businessType}
                        >
                          <select
                            id="businessType"
                            value={form.businessType || ""}
                            onChange={(event) =>
                              update("businessType", event.target.value)
                            }
                            className={fieldInputClass(
                              Boolean(errors.businessType)
                            )}
                          >
                            <option value="">Select business type</option>
                            {BUSINESS_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field
                          id="employees"
                          label="Number of employees"
                          required
                          error={errors.employees}
                        >
                          <select
                            id="employees"
                            value={form.employees || ""}
                            onChange={(event) =>
                              update("employees", event.target.value)
                            }
                            className={fieldInputClass(
                              Boolean(errors.employees)
                            )}
                          >
                            <option value="">Select employees</option>
                            {EMPLOYEE_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field
                          id="branches"
                          label="Number of branches"
                          required
                          error={errors.branches}
                        >
                          <select
                            id="branches"
                            value={form.branches || ""}
                            onChange={(event) =>
                              update("branches", event.target.value)
                            }
                            className={fieldInputClass(
                              Boolean(errors.branches)
                            )}
                          >
                            <option value="">Select branches</option>
                            {BRANCH_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field
                          id="yearEstablished"
                          label="Year established"
                          error={errors.yearEstablished}
                        >
                          <input
                            id="yearEstablished"
                            value={form.yearEstablished || ""}
                            onChange={(event) =>
                              update("yearEstablished", event.target.value)
                            }
                            className={fieldInputClass(
                              Boolean(errors.yearEstablished)
                            )}
                            placeholder="2021"
                            inputMode="numeric"
                          />
                        </Field>

                        <Field
                          id="currency"
                          label="Currency"
                          error={errors.currency}
                        >
                          <select
                            id="currency"
                            value={form.currency || ""}
                            onChange={(event) =>
                              update("currency", event.target.value)
                            }
                            className={fieldInputClass(Boolean(errors.currency))}
                          >
                            {CURRENCIES.map((currency) => (
                              <option key={currency} value={currency}>
                                {currency}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-7">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Services &amp; offerings
                      </h3>
                      <div className="mt-4 grid gap-5 sm:grid-cols-2">
                        <Field
                          id="primaryServices"
                          label="Primary services"
                          required
                          error={errors.services}
                        >
                          <div
                            className={`rounded-xl border bg-white px-3 py-2.5 ${
                              errors.services
                                ? "border-red-400"
                                : "border-slate-200"
                            }`}
                          >
                            <div className="flex flex-wrap gap-2">
                              {services.length === 0 ? (
                                <span className="py-1 text-xs text-slate-400">
                                  No services added yet
                                </span>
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
                                      className="text-emerald-600 transition hover:text-emerald-900"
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
                              onChange={(event) =>
                                addService(event.target.value)
                              }
                              className="mt-2 w-full border-t border-slate-100 bg-transparent pt-2 text-xs text-slate-500 outline-none"
                            >
                              <option value="">+ Add a service</option>
                              {serviceOptions
                                .filter(
                                  (service) => !services.includes(service)
                                )
                                .map((service) => (
                                  <option key={service} value={service}>
                                    {service}
                                  </option>
                                ))}
                            </select>
                          </div>
                        </Field>

                        <Field
                          id="otherServices"
                          label="Other services"
                          error={errors.otherServices}
                        >
                          <div
                            className={`rounded-xl border bg-white px-3 py-2.5 ${
                              errors.otherServices
                                ? "border-red-400"
                                : "border-slate-200"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                id="otherServices"
                                value={otherDraft}
                                onChange={(event) =>
                                  setOtherDraft(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    addOtherService();
                                  }
                                }}
                                placeholder="Add other services"
                                className="min-w-0 flex-1 bg-transparent py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                              />
                              <button
                                type="button"
                                onClick={addOtherService}
                                disabled={!otherDraft.trim()}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                              >
                                Add
                              </button>
                            </div>

                            {otherServices.length > 0 ? (
                              <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-2">
                                {otherServices.map((service) => (
                                  <span
                                    key={service}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                                  >
                                    {service}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeOtherService(service)
                                      }
                                      className="text-slate-500 transition hover:text-slate-900"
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
                            Press Enter or click Add to include multiple
                            services.
                          </p>
                        </Field>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-7">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Working hours
                      </h3>
                      <div className="mt-4 grid gap-5 sm:grid-cols-2">
                        <Field
                          id="workingDays"
                          label="Working days"
                          required
                          error={errors.workingDays}
                        >
                          <div className="flex flex-wrap gap-2">
                            {DAYS.map((day) => {
                              const active = workingDays.includes(day);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => toggleDay(day)}
                                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    active
                                      ? "bg-emerald-700 text-white shadow-sm"
                                      : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </Field>

                        <Field
                          id="businessHours"
                          label="Business hours"
                          required
                          error={errors.businessHours}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              aria-label="Opening time"
                              value={form.openTime || "09:00"}
                              onChange={(event) =>
                                update("openTime", event.target.value)
                              }
                              className={fieldInputClass(
                                Boolean(errors.businessHours)
                              )}
                            />
                            <span className="text-slate-400">-</span>
                            <input
                              type="time"
                              aria-label="Closing time"
                              value={form.closeTime || "18:00"}
                              onChange={(event) =>
                                update("closeTime", event.target.value)
                              }
                              className={fieldInputClass(
                                Boolean(errors.businessHours)
                              )}
                            />
                          </div>
                        </Field>
                      </div>
                    </div>
                  </div>

                  <SaveBar
                    dirty={operationsDirty}
                    saving={savingSection === "operations"}
                    savedLabel="All operations changes saved"
                    onReset={() => discard(OPERATION_FIELDS)}
                  />
                </section>
              </form>
            ) : null}

            {tab === "whatsapp" && canManage ? (
              <div className="space-y-5">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="whatsapp"
                    title="WhatsApp integration"
                    description="Connect your WhatsApp Business number through Meta Cloud API to receive and reply to customer messages."
                    badge={
                      whatsapp.connected ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Connected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                          Not connected
                        </span>
                      )
                    }
                  />

                  <div className="px-5 py-6 sm:px-6">
                    <div
                      className={`flex items-start gap-3 rounded-2xl border px-4 py-4 ${
                        whatsapp.connected
                          ? "border-emerald-200 bg-emerald-50/60"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                        💬
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {whatsapp.connected
                            ? `WhatsApp connected${
                                whatsapp.displayPhoneNumber
                                  ? ` · +${whatsapp.displayPhoneNumber}`
                                  : ""
                              }`
                            : "WhatsApp not connected"}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {whatsapp.connected
                            ? `${
                                whatsapp.verifiedName
                                  ? `${whatsapp.verifiedName} · `
                                  : ""
                              }Customer messages on this number appear in your Shared Inbox.${
                                whatsapp.verifiedAt
                                  ? ` Verified on ${formatDateTime(
                                      whatsapp.verifiedAt
                                    )}.`
                                  : ""
                              }`
                            : "Add your Meta Cloud API credentials below. We verify them with Meta before saving."}
                        </p>
                        {whatsapp.connected ? (
                          <dl className="mt-3 grid gap-x-6 gap-y-1 text-[11px] text-slate-500 sm:grid-cols-2">
                            <div className="flex gap-1.5">
                              <dt className="font-semibold text-slate-600">
                                Phone Number ID:
                              </dt>
                              <dd className="font-mono">
                                {whatsapp.phoneNumberId}
                              </dd>
                            </div>
                            <div className="flex gap-1.5">
                              <dt className="font-semibold text-slate-600">
                                WABA ID:
                              </dt>
                              <dd className="font-mono">{whatsapp.wabaId}</dd>
                            </div>
                            <div className="flex gap-1.5">
                              <dt className="font-semibold text-slate-600">
                                Access token:
                              </dt>
                              <dd>
                                {whatsapp.hasStoredToken
                                  ? "Stored securely (encrypted)"
                                  : "—"}
                              </dd>
                            </div>
                          </dl>
                        ) : null}
                      </div>
                    </div>

                    {connectError ? (
                      <div
                        role="alert"
                        className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                      >
                        {connectError}
                      </div>
                    ) : null}

                    <form
                      onSubmit={connectWhatsapp}
                      noValidate
                      className="mt-6"
                    >
                      <h3 className="text-sm font-semibold text-slate-900">
                        {whatsapp.connected
                          ? "Update Meta credentials"
                          : "Connect with Meta credentials"}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Meta App Dashboard → WhatsApp → API Setup se ye values
                        copy karo. Permanent System User token use karna behtar
                        hai (temporary token 24 hours mein expire hota hai).
                      </p>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <Field
                          id="whatsappPhoneNumberId"
                          label="Phone Number ID"
                          required
                          error={connectErrors.phoneNumberId}
                          hint="Meta → API Setup → Phone number ID"
                        >
                          <input
                            id="whatsappPhoneNumberId"
                            type="text"
                            inputMode="numeric"
                            value={connectForm.phoneNumberId}
                            onChange={(event) =>
                              updateConnectField(
                                "phoneNumberId",
                                event.target.value
                              )
                            }
                            className={fieldInputClass(
                              Boolean(connectErrors.phoneNumberId)
                            )}
                            placeholder="e.g. 123456789012345"
                            autoComplete="off"
                            aria-invalid={Boolean(connectErrors.phoneNumberId)}
                          />
                        </Field>

                        <Field
                          id="whatsappWabaId"
                          label="WhatsApp Business Account (WABA) ID"
                          required
                          error={connectErrors.wabaId}
                          hint="Meta → API Setup → WhatsApp Business Account ID"
                        >
                          <input
                            id="whatsappWabaId"
                            type="text"
                            inputMode="numeric"
                            value={connectForm.wabaId}
                            onChange={(event) =>
                              updateConnectField("wabaId", event.target.value)
                            }
                            className={fieldInputClass(
                              Boolean(connectErrors.wabaId)
                            )}
                            placeholder="e.g. 123456789012345"
                            autoComplete="off"
                            aria-invalid={Boolean(connectErrors.wabaId)}
                          />
                        </Field>
                      </div>

                      <div className="mt-4">
                        <Field
                          id="whatsappAccessToken"
                          label="Access token"
                          required
                          error={connectErrors.accessToken}
                          hint={
                            whatsapp.connected
                              ? "Token dobara enter karo — purana token security ke liye kabhi wapas nahi dikhaya jata."
                              : "Permanent System User token (recommended)."
                          }
                        >
                          <input
                            id="whatsappAccessToken"
                            type="password"
                            value={connectForm.accessToken}
                            onChange={(event) =>
                              updateConnectField(
                                "accessToken",
                                event.target.value
                              )
                            }
                            className={fieldInputClass(
                              Boolean(connectErrors.accessToken)
                            )}
                            placeholder="Paste Meta access token"
                            autoComplete="new-password"
                            spellCheck={false}
                            aria-invalid={Boolean(connectErrors.accessToken)}
                          />
                        </Field>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={connecting}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {connecting
                            ? "Verifying with Meta..."
                            : whatsapp.connected
                              ? "Verify & update connection"
                              : "Test & connect WhatsApp"}
                        </button>

                        {whatsapp.connected ? (
                          <button
                            type="button"
                            onClick={disconnectWhatsapp}
                            disabled={disconnecting || connecting}
                            className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {disconnecting
                              ? "Disconnecting..."
                              : "Disconnect"}
                          </button>
                        ) : null}
                      </div>
                    </form>
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="account"
                    title="WhatsApp Business contact number"
                    description="Shown across your workspace as your business contact number."
                  />
                  <div className="px-5 py-6 sm:px-6">
                    <form onSubmit={saveWhatsapp} noValidate>
                      <Field
                        id="whatsappNumber"
                        label="WhatsApp Business number"
                        required
                        error={errors.whatsappNumber}
                        hint="Enter the number without the country code, e.g. 3001234567."
                      >
                        <div className="flex max-w-md">
                          <span className="flex items-center rounded-l-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
                            🇵🇰 +92
                          </span>
                          <input
                            id="whatsappNumber"
                            type="tel"
                            value={whatsappInput}
                            onChange={(event) => {
                              setWhatsappInput(event.target.value);
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.whatsappNumber;
                                return next;
                              });
                            }}
                            className={prefixInputClass(
                              Boolean(errors.whatsappNumber)
                            )}
                            placeholder="300 1234567"
                            inputMode="tel"
                            aria-invalid={Boolean(errors.whatsappNumber)}
                          />
                        </div>
                      </Field>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={!whatsappDirty || savingSection === "whatsapp"}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingSection === "whatsapp"
                            ? "Saving..."
                            : whatsapp.number
                              ? "Update number"
                              : "Save number"}
                        </button>

                        {whatsappDirty && whatsapp.number ? (
                          <button
                            type="button"
                            onClick={() => {
                              setWhatsappInput(whatsapp.number || "");
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.whatsappNumber;
                                return next;
                              });
                            }}
                            disabled={savingSection === "whatsapp"}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </div>
                    </form>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="text-sm font-semibold text-slate-900">
                    How WhatsApp integration works
                  </h3>
                  <ul className="mt-4 space-y-3 text-sm text-slate-600">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                      Meta App Dashboard → WhatsApp → API Setup se Phone
                      Number ID, WhatsApp Business Account (WABA) ID aur access
                      token copy karo.
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                      Test &amp; connect par hum Meta se verify karte hain ke
                      number aur WABA asal mein ek hi hain, phir app ko WABA
                      par subscribe karte hain. Token server par encrypted
                      save hota hai.
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                      Iske baad customer messages Shared Inbox mein aate
                      hain, aur replies isi connected number se jate hain.
                    </li>
                  </ul>
                  <p className="mt-5 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-500">
                    Webhook callback URL (System Status tab) ko Meta App →
                    WhatsApp → Configuration mein subscribe karna zaroori hai —
                    warna incoming messages inbox mein nahi aayenge. Business
                    contact number badalne se Meta connection par asar nahi
                    padta.
                  </p>
                </section>
              </div>
            ) : null}

            {tab === "system" && canManage && diagnostics ? (
              <div className="space-y-5">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="shield"
                    title="WhatsApp system status"
                    description="Is business ki WhatsApp configuration aur is number par aane wale latest webhook events."
                  />

                  <div className="grid gap-3 px-5 py-6 sm:grid-cols-2 sm:px-6">
                    {[
                      ["Business access token (encrypted)", diagnostics.tokenSet],
                      ["Business Phone Number ID", diagnostics.phoneNumberIdSet],
                      ["Meta App secret (shared)", diagnostics.appSecretSet],
                      ["Webhook verify token (shared)", diagnostics.verifyTokenSet],
                    ].map(([label, ok]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm"
                      >
                        <span className="text-slate-600">{label}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            ok ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              ok ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {ok ? "Configured" : "Missing"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Webhook callback URL
                    </p>
                    <code className="mt-1 block break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 ring-1 ring-slate-100">
                      {diagnostics.webhookUrl}
                    </code>
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="whatsapp"
                    title="Recent webhook events"
                    description="Pipeline check karne ke liye apne phone se is business ke connected number par message bhejo aur ye page refresh karo."
                  />

                  {diagnostics.logs.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-slate-400 sm:px-6">
                      Is business ke liye abhi tak koi webhook event record nahi hua.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {diagnostics.logs.map((log) => {
                        const info = describeWebhookLog(log);
                        return (
                          <li key={log.id} className="px-5 py-4 sm:px-6">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${info.tone}`}
                              >
                                {info.label}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatDateTime(log.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm text-slate-600">
                              {info.detail}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {log.phoneNumberId
                                ? `Phone number ID: ${log.phoneNumberId}`
                                : "Phone number ID: —"}
                              {log.statusesSeen > 0
                                ? ` · Status updates: ${log.statusesSeen}`
                                : ""}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <p className="px-1 text-xs leading-relaxed text-slate-400">
                  Agar message bhejne ke baad bhi yahan koi naya event nahi
                  aata, to Meta webhook deliver nahi kar raha — Meta App →
                  WhatsApp → Configuration → Webhook check karo. Events 7 din
                  baad automatically delete ho jate hain.
                </p>
              </div>
            ) : null}

            {tab === "account" ? (
              <div className="space-y-5">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="account"
                    title="Account details"
                    description="Your personal login and role in this workspace."
                  />
                  <dl className="divide-y divide-slate-100 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Full name</dt>
                      <dd className="font-medium text-slate-900">
                        {account.name}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Login email</dt>
                      <dd className="font-medium text-slate-900">
                        {account.email}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Role</dt>
                      <dd>
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                          {account.roleLabel}
                        </span>
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Email status</dt>
                      <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Verified
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Member since</dt>
                      <dd className="font-medium text-slate-900">
                        {account.joinedLabel}
                      </dd>
                    </div>
                  </dl>
                  <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
                    <Link
                      href="/profile"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
                    >
                      View my profile
                      <Icon name="arrow" className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="shield"
                    title="Workspace overview"
                    description="Summary of this business workspace."
                  />
                  <dl className="divide-y divide-slate-100 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Workspace name</dt>
                      <dd className="font-medium text-slate-900">
                        {workspace.name}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Workspace ID</dt>
                      <dd className="font-mono text-xs font-semibold text-slate-700">
                        {workspace.id}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Workspace owner</dt>
                      <dd className="font-medium text-slate-900">
                        {workspace.ownerName}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">Onboarding completed</dt>
                      <dd className="font-medium text-slate-900">
                        {workspace.onboardingLabel || "—"}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                      <dt className="text-slate-500">WhatsApp integration</dt>
                      <dd>
                        {workspace.whatsappConnected ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Connected{workspace.whatsappNumber
                              ? ` · +92 ${workspace.whatsappNumber}`
                              : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Not connected
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>

                {!canManage ? (
                  <p className="px-1 text-xs leading-relaxed text-slate-400">
                    Need to update your availability status? Use the status
                    dropdown in the top header.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[70] flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            notice.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <Icon
            name={notice.tone === "error" ? "close" : "check"}
            className="h-4 w-4 shrink-0"
          />
          {notice.text}
        </div>
      ) : null}
    </div>
  );
}
