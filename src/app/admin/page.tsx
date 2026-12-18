"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, BadgeCheck, Ban, CheckCircle, XCircle, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { CinemaItem, UserProfile } from "@/types/cinema";

interface AdminData {
  analytics: {
    totalUsers: number;
    totalContent: number;
    totalViews: number;
    openReports: number;
    storageBytes: number;
  };
  users: UserProfile[];
  content: CinemaItem[];
  reports: Array<{ id: string; target_type: string; target_id: string; reason: string; status: string }>;
  auditLogs: Array<{ id: string; action: string; target_type: string; target_id: string; details: string; created_at: string }>;
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<"content" | "users" | "reports" | "audit">("content");

  const load = () => {
    fetch("/api/admin")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  };

  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user]);

  const act = async (action: string, targetId: string, value?: unknown) => {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, targetId, value }),
    });
    load();
  };

  if (!loading && (!user || user.role !== "admin")) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-32 pb-20 text-center">
        <Shield className="w-10 h-10 text-[#F9C74F] mx-auto mb-3" />
        <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Administrator Access Required</h1>
        <p className="text-sm text-[#A3A3A3] mt-2">
          This area is restricted to TOE CINEMA administrators.
        </p>
        <Link
          href="/auth?redirect=/admin"
          className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
        >
          Sign In as Admin
        </Link>
      </div>
    );
  }

  if (!data) return <div className="min-h-screen bg-[#090909] pt-28 text-center text-sm text-[#A3A3A3]">Loading Admin Panel...</div>;

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-24 pb-20 space-y-8">
      <div className="flex items-center gap-3">
        <Shield className="w-6 h-6 text-[#F9C74F]" />
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-[#F8F8F8]">
            TOE CINEMA Admin Panel
          </h1>
          <p className="text-xs text-[#A3A3A3]">Moderation, creator verification, featured curation, and audit logs.</p>
        </div>
      </div>

      {/* Platform Analytics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Users", val: data.analytics.totalUsers },
          { label: "Releases", val: data.analytics.totalContent },
          { label: "Platform Views", val: data.analytics.totalViews.toLocaleString() },
          { label: "Open Reports", val: data.analytics.openReports },
          { label: "Uploads Storage", val: `${(data.analytics.storageBytes / (1024 * 1024)).toFixed(2)} MB` },
        ].map((m) => (
          <div key={m.label} className="p-4 rounded-xl bg-[#141414] border border-white/[0.08]">
            <p className="text-xs text-[#A3A3A3]">{m.label}</p>
            <p className="font-display font-bold text-xl text-[#F8F8F8] mt-1">{m.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: "content", label: `Content (${data.content.length})` },
          { id: "users", label: `Users & Creators (${data.users.length})` },
          { id: "reports", label: `Reports (${data.reports.length})` },
          { id: "audit", label: `Audit Logs (${data.auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === t.id ? "bg-[#F9C74F] text-[#090909]" : "bg-[#141414] text-[#A3A3A3]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "content" && (
        <div className="rounded-xl bg-[#141414] border border-white/[0.08] divide-y divide-white/[0.06]">
          {data.content.map((c) => (
            <div key={c.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#F8F8F8]">{c.title}</p>
                <p className="text-xs text-[#A3A3A3]">
                  by {c.creatorName} • {c.contentType} • Status:{" "}
                  <span className="text-[#F9C74F]">{c.approvalStatus}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => act("set_approval", c.id, "approved")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] text-xs text-[#F8F8F8] hover:text-[#F9C74F]"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  onClick={() => act("set_approval", c.id, "rejected")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] text-xs text-[#A3A3A3]"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  onClick={() => act("toggle_featured", c.id, !c.isFeatured)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border ${
                    c.isFeatured ? "border-[#F9C74F] text-[#F9C74F]" : "border-white/10 text-[#A3A3A3]"
                  }`}
                >
                  <Star className="w-3.5 h-3.5" /> {c.isFeatured ? "Featured" : "Feature"}
                </button>
                <button
                  onClick={() => act("delete_content", c.id)}
                  className="p-1.5 rounded-lg bg-[#1B1B1B] text-[#A3A3A3] hover:text-[#F9C74F]"
                  aria-label="Delete content"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="rounded-xl bg-[#141414] border border-white/[0.08] divide-y divide-white/[0.06]">
          {data.users.map((u) => (
            <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-[#F8F8F8]">{u.name}</span>
                  {u.verifiedCreator && <BadgeCheck className="w-4 h-4 text-[#F9C74F]" />}
                </div>
                <p className="text-xs text-[#A3A3A3]">
                  @{u.username} • {u.email} • Role: {u.role}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => act("toggle_verify", u.id, !u.verifiedCreator)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    u.verifiedCreator
                      ? "bg-[#F9C74F]/15 border-[#F9C74F] text-[#F9C74F]"
                      : "bg-[#1B1B1B] border-white/10 text-[#F8F8F8]"
                  }`}
                >
                  {u.verifiedCreator ? "Verified" : "Verify Creator"}
                </button>
                {u.role !== "admin" && (
                  <button
                    onClick={() => act("toggle_suspend", u.id, !u.isSuspended)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B1B1B] text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {u.isSuspended ? "Unsuspend" : "Suspend"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "reports" && (
        <div className="rounded-xl bg-[#141414] border border-white/[0.08] divide-y divide-white/[0.06]">
          {data.reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#A3A3A3]">No reports submitted.</div>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#F8F8F8]">{r.reason}</p>
                  <p className="text-xs text-[#A3A3A3]">
                    {r.target_type} ({r.target_id}) • Status: {r.status}
                  </p>
                </div>
                {r.status !== "resolved" && (
                  <button
                    onClick={() => act("resolve_report", r.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
                  >
                    Resolve
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "audit" && (
        <div className="rounded-xl bg-[#141414] border border-white/[0.08] divide-y divide-white/[0.06]">
          {data.auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#A3A3A3]">No administrative actions logged yet.</div>
          ) : (
            data.auditLogs.map((l) => (
              <div key={l.id} className="p-4 text-xs flex items-center justify-between">
                <div>
                  <span className="font-semibold text-[#F9C74F]">{l.action}</span>{" "}
                  <span className="text-[#F8F8F8]">({l.target_type}: {l.target_id})</span>
                  <p className="text-[#A3A3A3] mt-0.5">{l.details}</p>
                </div>
                <span className="text-[#A3A3A3]">{l.created_at}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
