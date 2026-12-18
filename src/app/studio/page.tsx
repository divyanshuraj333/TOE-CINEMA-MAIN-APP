"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Clock, Users, Heart, MessageSquare, Trash2, Upload, ExternalLink } from "lucide-react";
import type { CinemaItem } from "@/types/cinema";
import { useAuth } from "@/components/providers/AuthProvider";

interface StudioMetrics {
  totalViews: number;
  totalWatchHours: number;
  followersCount: number;
  totalLikes: number;
  totalComments: number;
  audienceRetention: number;
  avgWatchDurationSec: number;
}

export default function StudioPage() {
  const { user, loading } = useAuth();
  const [metrics, setMetrics] = useState<StudioMetrics | null>(null);
  const [items, setItems] = useState<CinemaItem[]>([]);

  const loadStudio = () => {
    fetch("/api/studio")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setMetrics(d.metrics);
          setItems(d.items || []);
        }
      });
  };

  useEffect(() => {
    if (user) loadStudio();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this release permanently?")) return;
    const res = await fetch(`/api/content?id=${id}`, { method: "DELETE" });
    if (res.ok) loadStudio();
  };

  const handleVisibility = async (id: string, visibility: string) => {
    await fetch("/api/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, visibility }),
    });
    loadStudio();
  };

  if (!loading && !user) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-32 pb-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Creator Studio</h1>
        <p className="text-sm text-[#A3A3A3] mt-2">Sign in to view analytics and manage your releases.</p>
        <Link
          href="/auth?redirect=/studio"
          className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-24 pb-20 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#F9C74F] font-semibold">
            CREATOR STUDIO
          </p>
          <h1 className="font-display font-extrabold text-3xl text-[#F8F8F8] mt-1">
            Performance & Releases
          </h1>
        </div>
        <Link
          href="/upload"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] font-semibold text-sm"
        >
          <Upload className="w-4 h-4" />
          New Upload
        </Link>
      </div>

      {/* Metrics Grid */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "Total Views", val: metrics.totalViews.toLocaleString(), icon: Eye },
            { label: "Watch Time (hrs)", val: metrics.totalWatchHours.toLocaleString(), icon: Clock },
            { label: "Followers", val: metrics.followersCount.toLocaleString(), icon: Users },
            { label: "Likes", val: metrics.totalLikes.toLocaleString(), icon: Heart },
            { label: "Comments", val: metrics.totalComments.toLocaleString(), icon: MessageSquare },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="p-5 rounded-xl bg-[#141414] border border-white/[0.08]"
              >
                <div className="flex items-center justify-between text-[#A3A3A3] text-xs">
                  <span>{m.label}</span>
                  <Icon className="w-4 h-4 text-[#F9C74F]" />
                </div>
                <p className="font-display font-bold text-2xl text-[#F8F8F8] mt-2">{m.val}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Audience Retention Chart */}
      {metrics && (
        <div className="p-6 rounded-xl bg-[#141414] border border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display font-bold text-base text-[#F8F8F8]">
                Audience Retention & Engagement
              </h2>
              <p className="text-xs text-[#A3A3A3]">
                Average retention: {metrics.audienceRetention}% • Avg watch duration:{" "}
                {Math.floor(metrics.avgWatchDurationSec / 60)}m {metrics.avgWatchDurationSec % 60}s
              </p>
            </div>
          </div>
          <div className="h-36 flex items-end gap-2">
            {[96, 88, 84, 79, 75, 73, 71, 68, 66, 62].map((pct, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className="w-full rounded-t bg-[#F9C74F]/85 hover:bg-[#F9C74F] transition-colors"
                  style={{ height: `${pct}%` }}
                  title={`${pct}% retention`}
                />
                <span className="text-[10px] text-[#A3A3A3]">{(i + 1) * 10}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Releases Management */}
      <div className="rounded-xl bg-[#141414] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h2 className="font-display font-bold text-base text-[#F8F8F8]">
            Your Uploads & Drafts ({items.length})
          </h2>
        </div>

        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#A3A3A3]">
            You haven&apos;t uploaded any AI films yet.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={item.landscapeThumbnail}
                    alt={item.title}
                    className="w-24 aspect-video rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F8F8F8] truncate">{item.title}</p>
                    <p className="text-xs text-[#A3A3A3] mt-0.5">
                      {item.contentType.replace("_", " ")} • {item.viewsCount.toLocaleString()} views •{" "}
                      <span className="text-[#F9C74F]">{item.approvalStatus}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <select
                    value={item.visibility}
                    onChange={(e) => handleVisibility(item.id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="private">Private</option>
                    <option value="draft">Draft</option>
                  </select>
                  <Link
                    href={`/watch/${item.slug}`}
                    aria-label="Open release"
                    className="p-2 rounded-lg bg-[#1B1B1B] text-[#A3A3A3] hover:text-[#F8F8F8]"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete release"
                    className="p-2 rounded-lg bg-[#1B1B1B] text-[#A3A3A3] hover:text-[#F9C74F]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
