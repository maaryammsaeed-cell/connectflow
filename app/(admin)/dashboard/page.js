import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";

export const metadata = {
  title: "Dashboard — ConnectFlow",
};

export default async function DashboardPage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/dashboard");
  }

  // Employee ka home My Inbox hai
  if (!actor.isAdmin) {
    redirect("/inbox");
  }

  const user = actor.user;

  if (!user.onboardingComplete) {
    redirect("/onboarding");
  }

  const businessId = actor.businessId;

  const [openConversations, customerPhones, pipelineLeads] = await Promise.all([
    Conversation.countDocuments({ businessId, status: "open" }),
    Conversation.distinct("customerPhone", { businessId }),
    Conversation.countDocuments({
      businessId,
      stage: { $nin: ["Won", "Lost"] },
    }),
  ]);

  const savedCustomers = customerPhones.filter(
    (phone) => String(phone || "").trim().length > 0
  ).length;

  const quickCards = [
    {
      icon: "💬",
      title: "Shared Inbox",
      value: String(openConversations),
      label: "open conversations",
    },
    {
      icon: "👤",
      title: "Customers",
      value: String(savedCustomers),
      label: "saved contacts",
    },
    {
      icon: "📊",
      title: "Leads",
      value: String(pipelineLeads),
      label: "in pipeline",
    },
  ];

  const whatsappNumber = user.business?.whatsappNumber
    ? `+92 ${user.business.whatsappNumber}`
    : "";
  const whatsappConnected = Boolean(user.business?.whatsappConnected);
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_TOKEN &&
      (process.env.WHATSAPP_PHONE_NUMBER_ID ||
        user.business?.whatsappPhoneNumberId)
  );

  const firstName = user.name.split(" ")[0];
  const joined = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <main>
        {/* Greeting */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {firstName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Your account is ready. Here is what is happening today.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Email verified
          </span>
        </div>

        {/* Quick stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {quickCards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-base">
                  {card.icon}
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {card.value}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">{card.label}</p>
              <p className="mt-3 text-xs font-medium text-slate-400">
                {card.title}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* Account panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <h2 className="text-base font-semibold text-slate-900">
              Your account
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Login details used for this workspace.
            </p>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Full name</dt>
                <dd className="font-medium text-slate-900">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Member since</dt>
                <dd className="font-medium text-slate-900">{joined}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Email status</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Verified
                </dd>
              </div>
            </dl>
          </section>

          {/* Next step */}
          <section className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white">
            <h2 className="text-base font-semibold">WhatsApp</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {whatsappConnected
                ? `WhatsApp${
                    whatsappNumber ? ` (${whatsappNumber})` : ""
                  } is connected. New customer messages will appear in your shared inbox.`
                : "WhatsApp integration is coming soon. Once available, you'll be able to connect your business number and receive messages here."}
            </p>
            {whatsappConnected && whatsappConfigured ? (
              <span className="mt-5 inline-flex rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                WhatsApp API connected
              </span>
            ) : whatsappConnected ? (
              <span className="mt-5 inline-flex rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300">
                Meta keys pending in .env.local
              </span>
            ) : (
              <span className="mt-5 inline-flex rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                Coming soon
              </span>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
