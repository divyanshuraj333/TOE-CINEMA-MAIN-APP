"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import type { NotificationItem } from "@/types/cinema";
import { useAuth } from "@/components/providers/AuthProvider";

export default function NotificationsPage() {
  const { user, refreshUser } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : { notifications: [] }))
      .then((d) => setItems(d.notifications || []));
  }, [user]);

  const markAllRead = async () => {
    await fetch("/api/notifications", { method: "PATCH" });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await refreshUser();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 pt-24 pb-16">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-[#F9C74F]" />
          <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Notifications</h1>
        </div>
        {items.length > 0 && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F7E2BC] hover:border-[#F9C74F]/40"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        )}
      </div>

      {!user ? (
        <p className="text-sm text-[#A3A3A3]">
          <Link href="/auth?redirect=/notifications" className="text-[#F9C74F] underline">
            Sign in
          </Link>{" "}
          to receive notifications for new episodes and creator uploads.
        </p>
      ) : items.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#141414] border border-white/[0.06] text-center text-sm text-[#A3A3A3]">
          You are all caught up.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Link
              key={n.id}
              href={n.link || "/"}
              className={`block p-4 rounded-xl border transition-colors ${
                n.isRead
                  ? "bg-[#141414] border-white/[0.06]"
                  : "bg-[#1B1B1B] border-[#F9C74F]/30"
              }`}
            >
              <p className="text-sm font-semibold text-[#F8F8F8]">{n.title}</p>
              <p className="text-xs text-[#A3A3A3] mt-1">{n.message}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
