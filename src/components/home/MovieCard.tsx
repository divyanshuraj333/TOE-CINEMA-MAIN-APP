"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, Plus, Check, Info } from "lucide-react";
import type { CinemaItem } from "@/types/cinema";
import { useAuth } from "@/components/providers/AuthProvider";

interface MovieCardProps {
  item: CinemaItem;
  variant?: "landscape" | "portrait" | "vertical";
  rank?: number;
}

export function MovieCard({ item, variant = "landscape", rank }: MovieCardProps) {
  const { watchlistIds, toggleWatchlist } = useAuth();
  const [hovered, setHovered] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSaved = watchlistIds.includes(item.id);
  const href =
    item.contentType === "short_series"
      ? `/shorts?series=${item.id}`
      : `/watch/${item.slug}`;

  useEffect(() => {
    if (hovered && item.trailerUrl) {
      timerRef.current = setTimeout(() => {
        setShowPreview(true);
      }, 450);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
      setShowPreview(false);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [hovered, item.trailerUrl]);

  const aspectClass =
    variant === "portrait"
      ? "aspect-[2/3] w-[150px] sm:w-[175px] md:w-[195px]"
      : variant === "vertical"
      ? "aspect-[9/16] w-[150px] sm:w-[170px] md:w-[185px]"
      : "aspect-video w-[240px] sm:w-[270px] md:w-[300px]";

  const imageSrc =
    variant === "portrait"
      ? item.portraitPoster
      : variant === "vertical"
      ? item.verticalCover
      : item.landscapeThumbnail;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`group relative flex-shrink-0 ${aspectClass} rounded-lg overflow-hidden bg-[#141414] border border-white/[0.06] transition-all duration-300 ease-out hover:scale-[1.04] hover:z-20 hover:border-[#F9C74F]/45 hover:shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_18px_rgba(249,199,79,0.12)]`}
    >
      <Link href={href} className="block w-full h-full">
        <img
          src={imageSrc}
          alt={item.title}
          loading="lazy"
          className="w-full h-full object-cover transition-opacity duration-300"
        />

        {showPreview && item.trailerUrl && (
          <video
            src={item.trailerUrl}
            autoPlay
            muted
            loop
            playsInline
            className="hidden md:block absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Subtle bottom vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/90 via-transparent to-transparent opacity-70 group-hover:opacity-95 transition-opacity" />

        {/* Optional Top 10 Rank badge */}
        {rank !== undefined && (
          <div className="absolute top-2 left-2.5 font-display font-extrabold text-3xl md:text-4xl text-[#F9C74F] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] leading-none">
            {rank}
          </div>
        )}

        {/* Minimal title on hover or bottom */}
        <div className="absolute bottom-2.5 left-3 right-3 pointer-events-none">
          <p className="text-xs sm:text-sm font-semibold text-[#F8F8F8] truncate">
            {item.title}
          </p>
          <p className="text-[11px] text-[#A3A3A3] truncate">
            {item.genre} • {item.releaseYear}
          </p>
        </div>

        {/* Thin yellow progress bar for unfinished movies */}
        {item.watchProgressPercent !== undefined && item.watchProgressPercent > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15">
            <div
              className="h-full bg-[#F9C74F]"
              style={{ width: `${Math.min(100, item.watchProgressPercent)}%` }}
            />
          </div>
        )}
      </Link>

      {/* Desktop Hover Quick Actions */}
      <div className="hidden md:flex items-center gap-1.5 absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
        <Link
          href={`${href}${href.includes("?") ? "&" : "?"}autoplay=1`}
          aria-label={`Play ${item.title}`}
          className="p-1.5 rounded-full bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] shadow-md transition-transform active:scale-95"
        >
          <Play className="w-3.5 h-3.5 fill-[#090909]" />
        </Link>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWatchlist(item.id);
          }}
          aria-label={isSaved ? "Remove from Watchlist" : "Save to Watchlist"}
          className={`p-1.5 rounded-full border shadow-md transition-transform active:scale-95 ${
            isSaved
              ? "bg-[#F9C74F]/20 border-[#F9C74F] text-[#F9C74F]"
              : "bg-[#141414]/90 border-white/20 text-[#F8F8F8] hover:border-[#F9C74F]"
          }`}
        >
          {isSaved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
        </button>
        <Link
          href={href}
          aria-label={`More info on ${item.title}`}
          className="p-1.5 rounded-full bg-[#141414]/90 border border-white/20 text-[#F8F8F8] hover:border-[#F9C74F] shadow-md transition-transform active:scale-95"
        >
          <Info className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
