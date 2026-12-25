import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getActor } from "@/app/lib/access";
import WebhookLog from "@/app/models/WebhookLog";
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

export default async function SettingsPage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/settings");

  // Admin jab tak onboarding complete na kare, settings edit na kar sake
  if (actor.isAdmin && !actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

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

  // WhatsApp diagnostics (sirf admin ke liye) — env values kabhi expose nahi hotin
  let webhookLogs = [];
  let webhookUrl = "/api/whatsapp/webhook";
  try {
    const hostHeader = (await headers()).get("host");
    if (hostHeader) {
      const proto = hostHeader.startsWith("localhost") ? "http" : "https";
      webhookUrl = `${proto}://${hostHeader}/api/whatsapp/webhook`;
    }
    // Sirf is business ke webhook logs — doosre tenants ke events nahi
    webhookLogs = await WebhookLog.find({ businessId: actor.businessId })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
  } catch {
    webhookLogs = [];
  }

  const diagnostics = {
    webhookUrl,
    // Per-business credentials hi count hote hain — global env token/ID
    // kisi business ko connected nahi dikhate.
    tokenSet: Boolean(business.whatsappTokenEnc),
    phoneNumberIdSet: Boolean(business.whatsappPhoneNumberId),
    appSecretSet: Boolean(process.env.WHATSAPP_APP_SECRET),
    verifyTokenSet: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
    logs: JSON.parse(
      JSON.stringify(
        webhookLogs.map((log) => ({
          id: String(log._id),
          outcome: log.outcome,
          phoneNumberId: log.phoneNumberId || "",
          messagesSeen: log.messagesSeen || 0,
          messagesSaved: log.messagesSaved || 0,
          duplicates: log.duplicates || 0,
          statusesSeen: log.statusesSeen || 0,
          statusesUpdated: log.statusesUpdated || 0,
          unmatchedPhoneNumberIds: log.unmatchedPhoneNumberIds || [],
          error: log.error || "",
          createdAt: log.createdAt,
        }))
      )
    ),
  };

  return (
    <SettingsView
      initialBusiness={initialBusiness}
      initialWhatsapp={initialWhatsapp}
      workspace={workspace}
      account={account}
      diagnostics={diagnostics}
      canManage={actor.isAdmin}
    />
  );
}
