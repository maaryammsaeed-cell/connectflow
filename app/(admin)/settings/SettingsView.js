"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FieldError,
  fieldInputClass,
  labelClass,
} from "@/app/components/ui";
import BrowserPushToggle from "@/app/components/BrowserPushToggle";
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENTS,
  defaultNotificationPreferences,
} from "@/app/lib/notificationDefaults";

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
  {
    value: "Asia/Karachi",
    label: "(GMT+05:00) Pakistan Standard Time — Lahore",
  },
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
  notifications:
    "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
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

function SaveBar({
  dirty,
  saving,
  savedLabel,
  onReset,
  saveLabel = "Save changes",
}) {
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

function parseKeywords(value) {
  const seen = new Set();
  const out = [];
  for (const part of String(value || "").split(/[,\n]/)) {
    const keyword = part.trim().toLowerCase().slice(0, 40);
    if (!keyword || seen.has(keyword)) continue;
    seen.add(keyword);
    out.push(keyword);
    if (out.length >= 20) break;
  }
  return out;
}

function scrollToFirstError(errors) {
  const keys = Object.keys(errors || {}).filter((key) => errors[key]);
  if (keys.length === 0) return;

  const aliases = { businessHours: "openTime" };

  requestAnimationFrame(() => {
    for (const key of keys) {
      const element = document.getElementById(aliases[key] || key);
      if (!element) continue;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof element.focus === "function") {
        element.focus({ preventScroll: true });
      }
      break;
    }
  });
}

export default function SettingsView({
  initialBusiness,
  initialWhatsapp,
  workspace,
  account,
  initialNotificationPreferences,
  canManage,
  initialTab = "",
}) {
  const router = useRouter();

  const initialPrefs =
    initialNotificationPreferences || defaultNotificationPreferences();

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
        id: "notifications",
        label: "Notifications",
        icon: "notifications",
        hint: "Alerts & channels",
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

  const [tab, setTab] = useState(initialTab || tabs[0].id);
  const [saved, setSaved] = useState(initialBusiness);
  const [form, setForm] = useState(initialBusiness);
  const [errors, setErrors] = useState({});
  const [savingSection, setSavingSection] = useState("");
  const [notice, setNotice] = useState(null);
  const [otherDraft, setOtherDraft] = useState("");

  const [whatsapp, setWhatsapp] = useState(initialWhatsapp || {});
  const [whatsappInput, setWhatsappInput] = useState(
    initialWhatsapp?.number || ""
  );
  const [disconnecting, setDisconnecting] = useState(false);

  const [waForm, setWaForm] = useState({
    phoneNumberId: "",
    wabaId: "",
    accessToken: "",
  });
  const [connectingWa, setConnectingWa] = useState(false);

  const [notifEvents, setNotifEvents] = useState(initialPrefs.events);
  const [savedNotifEvents, setSavedNotifEvents] = useState(initialPrefs.events);
  const [urgentInput, setUrgentInput] = useState(
    (initialPrefs.urgentKeywords || []).join(", ")
  );
  const [savedUrgentInput, setSavedUrgentInput] = useState(
    (initialPrefs.urgentKeywords || []).join(", ")
  );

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
    String(whatsappInput || "").trim() !==
    String(whatsapp.number || "").trim();
  const notificationsDirty =
    JSON.stringify(notifEvents) !== JSON.stringify(savedNotifEvents) ||
    JSON.stringify(parseKeywords(urgentInput)) !==
      JSON.stringify(parseKeywords(savedUrgentInput));

  function toggleChannel(eventKey, channel) {
    setNotifEvents((prev) => ({
      ...prev,
      [eventKey]: {
        ...(prev?.[eventKey] || {}),
        [channel]: !prev?.[eventKey]?.[channel],
      },
    }));
  }

  async function saveNotifications(event) {
    event.preventDefault();
    if (savingSection) return;
    setSavingSection("notifications");
    setErrors({});
    setNotice(null);

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          events: notifEvents,
          urgentKeywords: parseKeywords(urgentInput),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setErrors(data.errors || {});
        setNotice({
          tone: "error",
          text: data.error || "Could not save notification settings.",
        });
        return;
      }

      const prefs = data.preferences || {
        events: notifEvents,
        urgentKeywords: parseKeywords(urgentInput),
      };
      setNotifEvents(prefs.events);
      setSavedNotifEvents(prefs.events);
      const savedKeywords = (prefs.urgentKeywords || []).join(", ");
      setUrgentInput(savedKeywords);
      setSavedUrgentInput(savedKeywords);
      setNotice({ tone: "ok", text: "Notification settings saved." });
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
        const nextErrors = data.errors || {};
        setErrors(nextErrors);
        scrollToFirstError(nextErrors);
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
          whatsappNumber: whatsappInput.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        const nextErrors = data.errors || {};
        setErrors(nextErrors);
        scrollToFirstError(nextErrors);
        setNotice({
          tone: "error",
          text: data.error || "Could not update the WhatsApp number.",
        });
        return;
      }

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

  async function connectWhatsapp(event) {
    event.preventDefault();
    if (connectingWa) return;
    setConnectingWa(true);
    setNotice(null);

    try {
      const response = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(waForm),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setNotice({
          tone: "error",
          text: data.error || "Could not connect WhatsApp.",
        });
        return;
      }

      const nextStatus = data.status || { connected: true };
      setWhatsapp((prev) => ({ ...prev, ...nextStatus }));
      if (nextStatus.number) {
        setWhatsappInput(nextStatus.number);
      }
      setWaForm({ phoneNumberId: "", wabaId: "", accessToken: "" });
      setNotice({ tone: "ok", text: "WhatsApp connected successfully!" });
      router.refresh();
    } catch {
      setNotice({
        tone: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setConnectingWa(false);
    }
  }

  async function disconnectWhatsapp() {
    if (disconnecting) return;
    if (
      !window.confirm(
        "Disconnect WhatsApp from this workspace? You will stop receiving new messages until we reconnect it for you."
      )
    ) {
      return;
    }

    setDisconnecting(true);
    setNotice(null);

    try {
      const response = await fetch("/api/whatsapp/disconnect", {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setNotice({
          tone: "error",
          text: data.error || "Could not disconnect WhatsApp. Please try again.",
        });
        return;
      }

      const status = data.status || { connected: false };
      setWhatsapp((prev) => ({ ...prev, ...status }));
      setNotice({ tone: "ok", text: "WhatsApp disconnected." });
      router.refresh();
    } catch {
      setNotice({
        tone: "error",
        text: "Network error. Please check your connection and try again.",
      });
    } finally {
      setDisconnecting(false);
    }
  }

  function addService(value) {
    const clean = String(value || "").trim();
    const services = form.services || [];
    if (
      !clean ||
      services.some((item) => item.toLowerCase() === clean.toLowerCase())
    ) {
      return;
    }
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
    if (
      !clean ||
      otherServices.some((item) => item.toLowerCase() === clean.toLowerCase())
    ) {
      return;
    }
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
    `w-full rounded-r-xl border border-l-0 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${hasError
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
              {(workspace?.name || "W").trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="max-w-[190px] truncate text-sm font-semibold text-slate-900">
                {workspace?.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {canManage ? "Workspace admin" : "Employee access"}
              </p>
            </div>
          </div>
        </div>

        {notice ? (
          <div
            role="status"
            className={`mt-5 rounded-2xl border px-4 py-3 text-sm font-medium ${notice.tone === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
          >
            {notice.text}
          </div>
        ) : null}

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
                      className={`flex shrink-0 items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition lg:w-full ${active
                          ? "bg-emerald-50 ring-1 ring-emerald-100"
                          : "hover:bg-slate-50"
                        }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${active
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-500"
                          }`}
                      >
                        <Icon name={item.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold ${active ? "text-emerald-800" : "text-slate-700"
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
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        id="businessType"
                        label="Business type"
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
                          <option value="">Select currency</option>
                          {CURRENCIES.map((cur) => (
                            <option key={cur} value={cur}>
                              {cur}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field
                        id="employees"
                        label="Team size"
                        error={errors.employees}
                      >
                        <select
                          id="employees"
                          value={form.employees || ""}
                          onChange={(event) =>
                            update("employees", event.target.value)
                          }
                          className={fieldInputClass(Boolean(errors.employees))}
                        >
                          <option value="">Select team size</option>
                          {EMPLOYEE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field
                        id="branches"
                        label="Branches"
                        error={errors.branches}
                      >
                        <select
                          id="branches"
                          value={form.branches || ""}
                          onChange={(event) =>
                            update("branches", event.target.value)
                          }
                          className={fieldInputClass(Boolean(errors.branches))}
                        >
                          <option value="">Select branches</option>
                          {BRANCH_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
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
                          type="text"
                          value={form.yearEstablished || ""}
                          onChange={(event) =>
                            update("yearEstablished", event.target.value)
                          }
                          className={fieldInputClass(
                            Boolean(errors.yearEstablished)
                          )}
                          placeholder="e.g. 2019"
                        />
                      </Field>
                    </div>

                    {/* Services */}
                    <div>
                      <label className={labelClass}>Services</label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {serviceOptions.map((item) => {
                          const selected = services.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() =>
                                selected ? removeService(item) : addService(item)
                              }
                              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${selected
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-4 flex gap-2">
                        <input
                          value={otherDraft}
                          onChange={(e) => setOtherDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addOtherService();
                            }
                          }}
                          placeholder="Add custom service..."
                          className={fieldInputClass(false)}
                        />
                        <button
                          type="button"
                          onClick={addOtherService}
                          className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Add
                        </button>
                      </div>

                      {otherServices.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {otherServices.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                            >
                              {item}
                              <button
                                type="button"
                                onClick={() => removeOtherService(item)}
                                className="text-slate-400 hover:text-slate-700"
                                aria-label={`Remove ${item}`}
                              >
                                <Icon name="close" className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {/* Working days & hours */}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Working days</label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {DAYS.map((day) => {
                            const active = workingDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleDay(day)}
                                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${active
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <Field
                        id="openTime"
                        label="Opening time"
                        error={errors.openTime || errors.businessHours}
                      >
                        <input
                          id="openTime"
                          type="time"
                          value={form.openTime || ""}
                          onChange={(e) => update("openTime", e.target.value)}
                          className={fieldInputClass(
                            Boolean(errors.openTime || errors.businessHours)
                          )}
                        />
                      </Field>

                      <Field
                        id="closeTime"
                        label="Closing time"
                        error={errors.closeTime || errors.businessHours}
                      >
                        <input
                          id="closeTime"
                          type="time"
                          value={form.closeTime || ""}
                          onChange={(e) => update("closeTime", e.target.value)}
                          className={fieldInputClass(
                            Boolean(errors.closeTime || errors.businessHours)
                          )}
                        />
                      </Field>
                    </div>
                  </div>

                  <SaveBar
                    dirty={operationsDirty}
                    saving={savingSection === "operations"}
                    savedLabel="Operations settings saved"
                    onReset={() => discard(OPERATION_FIELDS)}
                  />
                </section>
              </form>
            ) : null}

            {tab === "whatsapp" && canManage ? (
              <div className="space-y-5">
                {/* Business contact number */}
                <form
                  onSubmit={saveWhatsapp}
                  noValidate
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <SectionHeader
                    icon="whatsapp"
                    title="WhatsApp business contact number"
                    description="Display number stored on your workspace profile. Saving this does not reset your Meta API connection."
                    badge={
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${whatsapp.connected
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                          }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${whatsapp.connected
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                            }`}
                        />
                        {whatsapp.connected ? "Connected" : "Not connected"}
                      </span>
                    }
                  />

                  <div className="px-5 py-6 sm:px-6">
                    <Field
                      id="whatsappNumber"
                      label="WhatsApp number"
                      error={errors.whatsappNumber}
                      hint="Include country code if applicable, e.g. 923001234567."
                    >
                      <input
                        id="whatsappNumber"
                        type="tel"
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        className={fieldInputClass(
                          Boolean(errors.whatsappNumber)
                        )}
                        placeholder="e.g. 923001234567"
                      />
                    </Field>
                  </div>

                  <SaveBar
                    dirty={whatsappDirty}
                    saving={savingSection === "whatsapp"}
                    savedLabel="WhatsApp contact number saved"
                    onReset={() => {
                      setWhatsappInput(whatsapp.number || "");
                      setErrors({});
                    }}
                  />
                </form>

                {/* Meta Cloud API connection */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <SectionHeader
                    icon="whatsapp"
                    title="Meta WhatsApp Cloud API"
                    description="Connect or manage your Meta WhatsApp Business credentials for live inbox messages."
                  />

                  <div className="px-5 py-6 sm:px-6">
                    {whatsapp.connected ? (
                      <div className="space-y-4">
                        <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-medium text-slate-400">
                              Phone Number ID
                            </p>
                            <p className="mt-0.5 font-mono text-sm text-slate-800">
                              {whatsapp.phoneNumberId || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-400">
                              WABA ID
                            </p>
                            <p className="mt-0.5 font-mono text-sm text-slate-800">
                              {whatsapp.wabaId || "—"}
                            </p>
                          </div>
                          {whatsapp.connectedAt ? (
                            <div className="sm:col-span-2">
                              <p className="text-xs font-medium text-slate-400">
                                Connected at
                              </p>
                              <p className="mt-0.5 text-sm text-slate-700">
                                {formatDateTime(whatsapp.connectedAt)}
                              </p>
                            </div>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={disconnectWhatsapp}
                          disabled={disconnecting}
                          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          {disconnecting
                            ? "Disconnecting..."
                            : "Disconnect WhatsApp"}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={connectWhatsapp} className="mt-5 space-y-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Phone Number ID
                          </label>
                          <input
                            required
                            value={waForm.phoneNumberId}
                            onChange={(e) =>
                              setWaForm((p) => ({
                                ...p,
                                phoneNumberId: e.target.value.trim(),
                              }))
                            }
                            placeholder="e.g. 123456789012345"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            WhatsApp Business Account (WABA) ID
                          </label>
                          <input
                            required
                            value={waForm.wabaId}
                            onChange={(e) =>
                              setWaForm((p) => ({
                                ...p,
                                wabaId: e.target.value.trim(),
                              }))
                            }
                            placeholder="e.g. 987654321098765"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Access Token
                          </label>
                          <input
                            required
                            type="password"
                            autoComplete="off"
                            value={waForm.accessToken}
                            onChange={(e) =>
                              setWaForm((p) => ({
                                ...p,
                                accessToken: e.target.value.trim(),
                              }))
                            }
                            placeholder="Meta permanent / temporary access token"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={connectingWa}
                          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {connectingWa ? "Connecting..." : "Connect WhatsApp"}
                        </button>
                      </form>
                    )}
                  </div>
                </section>
              </div>
            ) : null}

            {tab === "notifications" && canManage ? (
              <form
                onSubmit={saveNotifications}
                noValidate
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <SectionHeader
                  icon="notifications"
                  title="Notification preferences"
                  description="Choose which events trigger in-app, email, and browser push notifications. Each channel can be enabled or disabled independently."
                />

                <div className="space-y-8 px-5 py-6 sm:px-6">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                          <th className="pb-3 pr-4 font-semibold">Event</th>
                          {NOTIFICATION_CHANNELS.map((channel) => (
                            <th
                              key={channel.key}
                              className="w-28 pb-3 text-center font-semibold"
                            >
                              {channel.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {NOTIFICATION_EVENTS.map((eventItem) => (
                          <tr key={eventItem.key}>
                            <td className="py-4 pr-4 align-top">
                              <p className="font-semibold text-slate-800">
                                {eventItem.label}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                                {eventItem.description}
                              </p>
                            </td>
                            {NOTIFICATION_CHANNELS.map((channel) => {
                              const checked = Boolean(
                                notifEvents?.[eventItem.key]?.[channel.key]
                              );
                              return (
                                <td
                                  key={channel.key}
                                  className="py-4 text-center align-middle"
                                >
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={checked}
                                    aria-label={`${eventItem.label} — ${channel.label}`}
                                    onClick={() =>
                                      toggleChannel(eventItem.key, channel.key)
                                    }
                                    className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                                      checked ? "bg-emerald-600" : "bg-slate-200"
                                    }`}
                                  >
                                    <span
                                      className={`h-5 w-5 rounded-full bg-white shadow transition ${
                                        checked ? "translate-x-5" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Field
                    id="urgentKeywords"
                    label="Urgent inquiry keywords"
                    error={errors.urgentKeywords}
                    hint="Comma-separated words or short phrases. Incoming WhatsApp messages containing any of these trigger an urgent inquiry notification."
                  >
                    <input
                      id="urgentKeywords"
                      value={urgentInput}
                      onChange={(event) => setUrgentInput(event.target.value)}
                      className={fieldInputClass(Boolean(errors.urgentKeywords))}
                      placeholder="urgent, emergency, asap"
                    />
                  </Field>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-sm font-semibold text-slate-800">
                      Browser push notifications (this device)
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      Browser permission is asked when you turn this on. You can
                      enable or disable it for each device independently.
                    </p>
                    <div className="mt-3">
                      <BrowserPushToggle />
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-500">
                    Incoming and outgoing WhatsApp messages never trigger email
                    notifications on their own. Only new leads, scheduled
                    appointments or reminders, and urgent inquiries use the
                    channels above. Employees receive in-app notifications only
                    for their assigned leads and reminders.
                  </p>
                </div>

                <SaveBar
                  dirty={notificationsDirty}
                  saving={savingSection === "notifications"}
                  savedLabel="Notification settings saved"
                  onReset={() => {
                    setNotifEvents(savedNotifEvents);
                    setUrgentInput(savedUrgentInput);
                    setErrors({});
                  }}
                />
              </form>
            ) : null}

            {tab === "account" ? (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <SectionHeader
                  icon="account"
                  title="Account & workspace"
                  description="Read-only details for your signed-in profile and active workspace."
                />

                <div className="grid gap-4 px-5 py-6 sm:grid-cols-2 sm:px-6">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-medium text-slate-400">Name</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {account?.name || "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-medium text-slate-400">
                      Login Email
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {account?.email || "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-medium text-slate-400">
                      Workspace
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {workspace?.name || "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-medium text-slate-400">Role</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {canManage ? "Owner / Admin" : "Employee"}
                    </p>
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}