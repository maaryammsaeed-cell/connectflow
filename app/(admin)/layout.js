import { getActor, conversationScope } from "@/app/lib/access";
import { serializeNotification } from "@/app/lib/notificationView";
import Conversation from "@/app/models/Conversation";
import Notification from "@/app/models/Notification";
import AdminSidebar from "@/app/components/AdminSidebar";
import EmployeeHeaderControls from "@/app/components/EmployeeHeaderControls";
import NotificationsBell from "@/app/components/NotificationsBell";

export default async function AdminLayout({ children }) {
  const actor = await getActor();
  let user = null;
  let counts = {};
  let notifications = [];

  if (actor) {
    user = {
      name: actor.user.name,
      email: actor.user.email,
      businessName: actor.business?.name || "",
      role: actor.isAdmin ? "admin" : "employee",
      availability: actor.user.availability || "Available",
    };

    const notificationScope = {
      businessId: actor.businessId,
      recipientId: actor.user._id,
      inApp: true,
    };

    const [inboxUnread, notificationsUnread, latestNotifications] =
      await Promise.all([
        Conversation.countDocuments({
          ...conversationScope(actor),
          unreadCount: { $gt: 0 },
        }),
        Notification.countDocuments({
          ...notificationScope,
          readAt: null,
        }),
        Notification.find(notificationScope)
          .sort({ createdAt: -1 })
          .limit(20)
          .lean(),
      ]);

    counts = {
      inbox: inboxUnread,
      notifications: notificationsUnread,
    };
    notifications = latestNotifications.map(serializeNotification);
  }

  const isEmployee = user?.role === "employee";

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar user={user} counts={counts} />
      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-14 items-center bg-emerald-700 px-4">
          {isEmployee ? (
            <div className="flex w-full items-center justify-between gap-3">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
                Employee Panel (Staff View)
              </p>
              <div className="flex items-center gap-2 sm:gap-3">
                {actor ? (
                  <NotificationsBell
                    initialNotifications={notifications}
                    initialUnread={counts.notifications || 0}
                    canPush={false}
                  />
                ) : null}
                <EmployeeHeaderControls
                  availability={user.availability}
                  unreadCount={counts.inbox || 0}
                  userName={user.name}
                />
              </div>
            </div>
          ) : (
            <div className="flex w-full items-center justify-between gap-3">
              <p className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90 sm:block">
                Business Admin Panel (Admin View)
              </p>
              <div className="ml-auto flex items-center gap-2">
                {actor ? (
                  <NotificationsBell
                    initialNotifications={notifications}
                    initialUnread={counts.notifications || 0}
                    canPush={Boolean(actor.isAdmin)}
                  />
                ) : null}
              </div>
            </div>
          )}
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
