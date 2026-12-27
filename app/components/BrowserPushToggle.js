"use client";

import { useCallback, useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function browserSupported() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext !== false &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export default function BrowserPushToggle({ className = "" }) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    if (!browserSupported()) {
      setStatus("unsupported");
      return;
    }
    if (!publicKey) {
      setStatus("unavailable");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;
      if (subscription) {
        setStatus("subscribed");
      } else {
        setStatus(Notification.permission === "granted" ? "unsubscribed" : "default");
      }
    } catch {
      setStatus("default");
    }
  }, [publicKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function enable() {
    if (status === "busy" || !publicKey) return;
    setStatus("busy");
    setMessage("");

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "default");
        if (permission === "denied") {
          setMessage("Notifications are blocked in your browser settings.");
        }
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const raw = subscription.toJSON();
      const response = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: raw.endpoint,
          keys: raw.keys,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        await subscription.unsubscribe().catch(() => {});
        setStatus("unsubscribed");
        setMessage(data.error || "Could not enable browser notifications.");
        return;
      }

      setStatus("subscribed");
      setMessage("Browser notifications are enabled on this device.");
    } catch (error) {
      setStatus("unsubscribed");
      setMessage(error?.message || "Could not enable browser notifications.");
    }
  }

  async function disable() {
    if (status === "busy") return;
    setStatus("busy");
    setMessage("");

    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;

      if (subscription) {
        const endpoint = subscription.endpoint;
        await fetch("/api/notifications/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        }).catch(() => {});
        await subscription.unsubscribe().catch(() => {});
      }

      setStatus("unsubscribed");
      setMessage("Browser notifications are disabled on this device.");
    } catch (error) {
      setStatus("subscribed");
      setMessage(error?.message || "Could not disable browser notifications.");
    }
  }

  if (status === "loading") {
    return (
      <p className={`text-xs text-slate-400 ${className}`}>
        Checking browser notification status...
      </p>
    );
  }

  if (status === "unsupported") {
    return (
      <p className={`text-xs text-slate-500 ${className}`}>
        This browser or device does not support push notifications. In-app
        notifications still work.
      </p>
    );
  }

  if (status === "unavailable") {
    return (
      <p className={`text-xs text-slate-500 ${className}`}>
        Browser push is not configured on the server yet.
      </p>
    );
  }

  const subscribed = status === "subscribed";
  const busy = status === "busy";
  const denied = status === "denied";

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={subscribed ? disable : enable}
          disabled={busy || denied}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            subscribed
              ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              : "bg-emerald-600 text-white hover:bg-emerald-700"
          }`}
        >
          {busy
            ? "Please wait..."
            : subscribed
              ? "Disable browser notifications"
              : "Enable browser notifications"}
        </button>
        {subscribed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Enabled
          </span>
        ) : null}
        {denied ? (
          <span className="text-xs font-medium text-amber-700">
            Blocked in browser settings
          </span>
        ) : null}
      </div>
      {message ? (
        <p className="mt-1.5 text-xs text-slate-500">{message}</p>
      ) : null}
    </div>
  );
}
