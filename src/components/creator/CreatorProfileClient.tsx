"use client";

import React, { useState } from "react";
import { BadgeCheck, Globe } from "lucide-react";
import type { CinemaItem, UserProfile } from "@/types/cinema";
import { MovieCard } from "@/components/home/MovieCard";
import { useAuth } from "@/components/providers/AuthProvider";

interface CreatorProfileClientProps {
  creator: UserProfile;
  items: CinemaItem[];
  initialFollowing: boolean;
}

export function CreatorProfileClient({
  creator,
  items,
  initialFollowing,
}: CreatorProfileClientProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<"home" | "movies" | "series" | "shorts" | "about">("home");
  const [following, setFollowing] = useState(initialFollowing);
  const [followersCount, setFollowersCount] = useState(creator.followersCount);

  const movies = items.filter((i) => i.contentType === "movie" || i.contentType === "short_film");
  const series = items.filter((i) => i.contentType === "series");
  const shorts = items.filter((i) => i.contentType === "short_series");

  const handleFollow = async () => {
    if (!user) {
      window.location.href = `/auth?redirect=/creator/${creator.username}`;
      return;
    }
    const res = await fetch("/api/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorId: creator.id }),
    });
    if (res.ok) {
      const data = await res.json();
      setFollowing(data.following);
      setFollowersCount((c) => (data.following ? c + 1 : Math.max(0, c - 1)));
    }
  };

  const displayed =
    tab === "movies" ? movies : tab === "series" ? series : tab === "shorts" ? shorts : items;

  return (
    <div className="min-h-screen bg-[#090909] pt-16 pb-20">
      {/* Cover Banner */}
      <div className="relative h-52 md:h-72 w-full overflow-hidden bg-[#101010]">
        <img
          src={creator.coverUrl || "/media/posters/solaris-echo-landscape.svg"}
          alt={creator.name}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/30 to-transparent" />
      </div>

      <div className="max-w-[1440px] mx-auto px-4 md:px-8 -mt-14 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="flex items-end gap-5">
            <img
              src={creator.avatarUrl || "/media/posters/solaris-echo-portrait.svg"}
              alt={creator.name}
              className="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover border-2 border-[#F9C74F]/60 bg-[#141414]"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-extrabold text-2xl md:text-3xl text-[#F8F8F8]">
                  {creator.name}
                </h1>
                {creator.verifiedCreator && (
                  <BadgeCheck className="w-5 h-5 text-[#F9C74F]" />
                )}
              </div>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                @{creator.username} • {followersCount.toLocaleString()} followers •{" "}
                {creator.totalViews.toLocaleString()} total views
              </p>
            </div>
          </div>

          {user?.id !== creator.id && (
            <button
              onClick={handleFollow}
              className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                following
                  ? "bg-[#1B1B1B] border border-white/[0.12] text-[#F8F8F8]"
                  : "bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909]"
              }`}
            >
              {following ? "Following" : "Follow"}
            </button>
          )}
        </div>

        {/* Profile Tabs */}
        <div className="flex items-center gap-2 py-4 overflow-x-auto no-scrollbar">
          {[
            { id: "home", label: "Home" },
            { id: "movies", label: `Movies (${movies.length})` },
            { id: "series", label: `Web Series (${series.length})` },
            { id: "shorts", label: `Shorts (${shorts.length})` },
            { id: "about", label: "About" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id
                  ? "bg-[#F9C74F] text-[#090909]"
                  : "bg-[#141414] text-[#A3A3A3] hover:text-[#F8F8F8]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "about" ? (
          <div className="p-6 rounded-2xl bg-[#141414] border border-white/[0.08] max-w-2xl space-y-4 mt-2">
            <h2 className="font-display font-bold text-lg text-[#F8F8F8]">About {creator.name}</h2>
            <p className="text-sm text-[#F8F8F8]/85 leading-relaxed">
              {creator.bio || "Independent AI filmmaker on TOE CINEMA."}
            </p>
            {creator.socialLinks?.website && (
              <a
                href={creator.socialLinks.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#F9C74F] hover:underline"
              >
                <Globe className="w-4 h-4" />
                {creator.socialLinks.website}
              </a>
            )}
          </div>
        ) : displayed.length === 0 ? (
          <p className="text-sm text-[#A3A3A3] py-10">No releases in this category yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 mt-4">
            {displayed.map((item) => (
              <MovieCard
                key={item.id}
                item={item}
                variant={item.contentType === "short_series" ? "vertical" : "landscape"}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
