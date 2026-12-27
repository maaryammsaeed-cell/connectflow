import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import { getNotificationPreferences } from "@/app/lib/notifications";
import { publicWhatsAppStatus } from "@/app/lib/whatsapp";
import SettingsView from "./SettingsView";

export const metadata = {
  title: "Settings — ConnectFlow",
};

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function SettingsPage({ searchParams }) {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/settings");

  // Admin jab tak onboarding complete na kare, settings edit na kar sake
  if (actor.isAdmin && !actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  const params = (await searchParams) || {};
  const initialTab =
    actor.isAdmin && params.tab === "whatsapp" ? "whatsapp" : "";

  const admin = actor.owner;
  const business = actor.business || {};
  const user = actor.user;

  const initialBusiness = {
    name: business.name || "",
    category: business.category || "",
    email: business.email || "",
    phone: business.phone || "",
    website: business.website || "",
    address: business.address || "",
    city: business.city || "",
    country: business.country || "Pakistan",
    timezone: business.timezone || "Asia/Karachi",
    description: business.description || "",
    businessType: business.businessType || "",
    employees: business.employees || "",
    branches: business.branches || "",
    yearEstablished: business.yearEstablished || "",
    currency: business.currency || "PKR - Pakistani Rupee",
    services: Array.isArray(business.services) ? business.services : [],
    otherServices: Array.isArray(business.otherServices)
      ? business.otherServices
      : [],
    workingDays: Array.isArray(business.workingDays)
      ? business.workingDays
      : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    openTime: business.openTime || "09:00",
    closeTime: business.closeTime || "18:00",
  };

  const initialWhatsapp = publicWhatsAppStatus(business);

  const workspace = {
    name: business.name || "Your business",
    id: String(business._id || "").slice(-8).toUpperCase(),
    ownerName: admin.name,
    ownerEmail: admin.email,
    onboardingLabel: formatDate(admin.onboardingCompletedAt),
    whatsappConnected: initialWhatsapp.connected,
    whatsappNumber: initialWhatsapp.number,
  };

  const account = {
    name: user.name,
    email: user.email,
    roleLabel: actor.isAdmin ? "Owner / Admin" : "Employee",
    joinedLabel: formatDate(user.createdAt) || "—",
  };

  const initialNotificationPreferences = actor.isAdmin
    ? await getNotificationPreferences(actor.businessId)
    : null;

  return (
    <SettingsView
      initialBusiness={initialBusiness}
      initialWhatsapp={initialWhatsapp}
      workspace={workspace}
      account={account}
      initialNotificationPreferences={initialNotificationPreferences}
      canManage={actor.isAdmin}
      initialTab={initialTab}
    />
  );
}
