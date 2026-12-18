"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { CinemaItem } from "@/types/cinema";
import { MovieCard } from "@/components/home/MovieCard";
import { useAuth } from "@/components/providers/AuthProvider";

export default function MyListPage() {
  const { user, loading } = useAuth();
  const [watchlist, setWatchlist] = useState<CinemaItem[]>([]);
  const [history, setHistory] = useState<CinemaItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/watchlist")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setWatchlist(d.items || []));
    fetch("/api/history")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setHistory(d.items || []));
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-32 pb-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Your Personal Cinema Library</h1>
        <p className="text-sm text-[#A3A3A3] mt-2">
          Sign in to sync your watchlist, watch history, and continue watching across devices.
        </p>
        <Link
          href="/auth?redirect=/my-list"
          className="inline-block mt-6 px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-24 pb-16 space-y-12">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-[#F9C74F] font-semibold">
          PERSONAL LIBRARY
        </p>
        <h1 className="font-display font-extrabold text-3xl text-[#F8F8F8] mt-1">My List</h1>

        {watchlist.length === 0 ? (
          <p className="text-sm text-[#A3A3A3] mt-4">
            Your watchlist is empty. Save movies or series to watch them later.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 mt-6">
            {watchlist.map((item) => (
              <MovieCard key={item.id} item={item} variant="landscape" />
            ))}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div>
          <h2 className="font-display font-bold text-xl text-[#F8F8F8] mb-5">
            Watch History & Continue Watching
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {history.map((item) => (
              <MovieCard key={item.id} item={item} variant="landscape" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
