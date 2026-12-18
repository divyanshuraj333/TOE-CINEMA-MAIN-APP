"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search as SearchIcon, X, BadgeCheck, TrendingUp, Clock } from "lucide-react";
import type { CinemaItem, UserProfile } from "@/types/cinema";
import { MovieCard } from "@/components/home/MovieCard";

const TRENDING_SEARCHES = ["Solaris Echo", "Chrono Drift", "Runway Gen-4", "Science Fiction", "Aria Vance"];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [duration, setDuration] = useState("");
  const [year, setYear] = useState("");
  const [aiTool, setAiTool] = useState("");
  const [sort, setSort] = useState<"popular" | "newest">("popular");

  const [movies, setMovies] = useState<CinemaItem[]>([]);
  const [series, setSeries] = useState<CinemaItem[]>([]);
  const [creators, setCreators] = useState<UserProfile[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("toe_recent_searches") || "[]");
      setRecent(Array.isArray(saved) ? saved : []);
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (genre) params.set("genre", genre);
      if (language) params.set("language", language);
      if (duration) params.set("duration", duration);
      if (year) params.set("year", year);
      if (aiTool) params.set("aiTool", aiTool);
      params.set("sort", sort);

      try {
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setMovies(data.movies || []);
          setSeries(data.series || []);
          setCreators(data.creators || []);
        }
      } catch {
        // Abort
      }

      if (query.trim().length > 2) {
        setRecent((prev) => {
          const updated = [query.trim(), ...prev.filter((p) => p !== query.trim())].slice(0, 6);
          localStorage.setItem("toe_recent_searches", JSON.stringify(updated));
          return updated;
        });
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, genre, language, duration, year, aiTool, sort]);

  return (
    <div className="min-h-screen bg-[#090909] pt-24 pb-20">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 space-y-8">
        {/* Search Input */}
        <div className="relative max-w-3xl mx-auto">
          <SearchIcon className="w-5 h-5 text-[#F9C74F] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search films, series and creators"
            className="w-full pl-12 pr-12 py-4 rounded-2xl bg-[#141414] border border-white/[0.1] focus:border-[#F9C74F] outline-none text-base md:text-lg text-[#F8F8F8] placeholder:text-[#A3A3A3]"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#F8F8F8]"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Recent & Trending Suggestions */}
        {!query && (
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-2">
            {recent.map((r) => (
              <button
                key={`rec-${r}`}
                onClick={() => setQuery(r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#141414] border border-white/[0.08] text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
              >
                <Clock className="w-3 h-3" />
                {r}
              </button>
            ))}
            {TRENDING_SEARCHES.map((t) => (
              <button
                key={`tr-${t}`}
                onClick={() => setQuery(t)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1B1B1B] border border-[#F9C74F]/20 text-xs text-[#F7E2BC] hover:border-[#F9C74F]/60"
              >
                <TrendingUp className="w-3 h-3 text-[#F9C74F]" />
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F8F8F8]"
          >
            <option value="">All Genres</option>
            <option value="Science Fiction">Science Fiction</option>
            <option value="Action and Adventure">Action and Adventure</option>
            <option value="Horror and Thriller">Horror and Thriller</option>
            <option value="Romance and Drama">Romance and Drama</option>
            <option value="Animation">Animation</option>
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F8F8F8]"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Japanese">Japanese</option>
            <option value="French">French</option>
          </select>

          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F8F8F8]"
          >
            <option value="">Any Duration</option>
            <option value="short">Under 30 mins</option>
            <option value="feature">30+ mins</option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F8F8F8]"
          >
            <option value="">All Years</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>

          <select
            value={aiTool}
            onChange={(e) => setAiTool(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F8F8F8]"
          >
            <option value="">All AI Tools</option>
            <option value="Runway Gen-4">Runway Gen-4</option>
            <option value="Sora">Sora</option>
            <option value="Veo 2">Veo 2</option>
            <option value="Kling 2.0">Kling 2.0</option>
            <option value="Midjourney v7">Midjourney v7</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "popular" | "newest")}
            className="px-3 py-2 rounded-lg bg-[#141414] border border-white/[0.08] text-xs text-[#F9C74F] ml-auto"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>

        {/* Creators Results */}
        {creators.length > 0 && (
          <div>
            <h2 className="font-display font-bold text-lg text-[#F8F8F8] mb-3">Creators</h2>
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
              {creators.map((c) => (
                <Link
                  key={c.id}
                  href={`/creator/${c.username}`}
                  className="flex-shrink-0 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#141414] border border-white/[0.08] hover:border-[#F9C74F]/40"
                >
                  <img
                    src={c.avatarUrl || "/media/posters/solaris-echo-portrait.svg"}
                    alt={c.name}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-semibold text-[#F8F8F8]">{c.name}</span>
                      {c.verifiedCreator && <BadgeCheck className="w-3.5 h-3.5 text-[#F9C74F]" />}
                    </div>
                    <span className="text-xs text-[#A3A3A3]">@{c.username}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Movies Results */}
        {movies.length > 0 && (
          <div>
            <h2 className="font-display font-bold text-lg text-[#F8F8F8] mb-3">
              Movies & Short Films ({movies.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {movies.map((m) => (
                <MovieCard key={m.id} item={m} variant="landscape" />
              ))}
            </div>
          </div>
        )}

        {/* Series Results */}
        {series.length > 0 && (
          <div>
            <h2 className="font-display font-bold text-lg text-[#F8F8F8] mb-3">
              Web Series & Shorts ({series.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {series.map((s) => (
                <MovieCard key={s.id} item={s} variant="landscape" />
              ))}
            </div>
          </div>
        )}

        {movies.length === 0 && series.length === 0 && creators.length === 0 && (
          <div className="py-16 text-center text-sm text-[#A3A3A3]">
            No matching AI films, series, or creators found.
          </div>
        )}
      </div>
    </div>
  );
}
