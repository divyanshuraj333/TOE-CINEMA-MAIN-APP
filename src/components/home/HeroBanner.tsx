"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Info, Plus, Check, Volume2, VolumeX } from "lucide-react";
import type { CinemaItem } from "@/types/cinema";
import { useAuth } from "@/components/providers/AuthProvider";

function formatDuration(seconds: number) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function HeroBanner({ items }: { items: CinemaItem[] }) {
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const { watchlistIds, toggleWatchlist } = useAuth();

  const current = items[index] || items[0];

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 9000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!current) return null;

  const isSaved = watchlistIds.includes(current.id);

  return (
    <section
      aria-label="Featured Cinema"
      className="relative w-full h-[76vh] min-h-[520px] max-h-[820px] overflow-hidden bg-[#090909]"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          {/* Poster fallback + autoplaying muted trailer */}
          <img
            src={current.landscapeThumbnail}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          {current.trailerUrl && (
            <video
              key={current.trailerUrl}
              src={current.trailerUrl}
              autoPlay
              loop
              muted={muted}
              playsInline
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
          )}

          {/* Smooth dark gradients at bottom and left */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#090909] via-[#090909]/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/25 to-[#090909]/40" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="relative z-10 max-w-[1440px] mx-auto h-full px-4 md:px-8 flex flex-col justify-end pb-16 md:pb-24">
        <motion.div
          key={`meta-${current.id}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="max-w-2xl"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#F7E2BC] mb-3">
            <span className="px-2 py-0.5 rounded bg-[#F9C74F]/15 border border-[#F9C74F]/30 text-[#F9C74F] tracking-wider uppercase">
              Featured AI {current.contentType === "series" ? "Series" : "Film"}
            </span>
            <span>{current.genre}</span>
            <span className="text-[#A3A3A3]">•</span>
            <span>{current.releaseYear}</span>
            <span className="text-[#A3A3A3]">•</span>
            <span>{formatDuration(current.durationSeconds)}</span>
            <span className="px-1.5 py-0.5 rounded border border-white/20 text-[#F8F8F8] text-[11px]">
              {current.ageRating}
            </span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl md:text-6xl tracking-tight text-[#F8F8F8] leading-[1.06]">
            {current.title}
          </h1>

          <p className="mt-3 text-sm md:text-base text-[#A3A3A3] line-clamp-3 leading-relaxed max-w-xl">
            {current.description}
          </p>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/watch/${current.slug}?autoplay=1`}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] active:bg-[#F5BE48] text-[#090909] font-semibold text-sm md:text-base transition-all duration-200 active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-[#090909] text-[#090909]" />
              <span>Play Now</span>
            </Link>

            <Link
              href={`/watch/${current.slug}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1B1B1B]/90 hover:bg-[#242424] border border-white/[0.1] text-[#F8F8F8] font-medium text-sm md:text-base transition-all duration-200 active:scale-[0.98]"
            >
              <Info className="w-4 h-4 text-[#FBE0A0]" />
              <span>More Info</span>
            </Link>

            <button
              onClick={() => toggleWatchlist(current.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
                isSaved
                  ? "bg-[#F9C74F]/15 border-[#F9C74F]/50 text-[#F9C74F]"
                  : "bg-[#141414]/80 hover:bg-[#1B1B1B] border-white/[0.1] text-[#F8F8F8]"
              }`}
              aria-label={isSaved ? "Remove from Watchlist" : "Add to Watchlist"}
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span className="hidden sm:inline">{isSaved ? "In My List" : "Watchlist"}</span>
            </button>
          </div>
        </motion.div>

        {/* Bottom Right Controls: Mute/Unmute + Minimal Carousel Indicators */}
        <div className="mt-8 md:mt-0 md:absolute md:bottom-24 md:right-8 flex items-center justify-between md:justify-end gap-4">
          {items.length > 1 && (
            <div className="flex items-center gap-2" role="tablist" aria-label="Featured Slides">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  onClick={() => setIndex(i)}
                  aria-label={`Show ${item.title}`}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === index ? "w-8 bg-[#F9C74F]" : "w-3 bg-white/25 hover:bg-white/45"
                  }`}
                />
              ))}
            </div>
          )}

          <button
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute trailer" : "Mute trailer"}
            className="p-2.5 rounded-full bg-[#141414]/80 hover:bg-[#1B1B1B] border border-white/[0.12] text-[#F8F8F8] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F9C74F]" />}
          </button>
        </div>
      </div>
    </section>
  );
}
