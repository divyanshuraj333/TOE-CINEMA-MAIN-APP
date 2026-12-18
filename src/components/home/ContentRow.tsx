"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, BadgeCheck } from "lucide-react";
import type { CinemaItem, UserProfile } from "@/types/cinema";
import { MovieCard } from "./MovieCard";

interface ContentRowProps {
  title: string;
  items: CinemaItem[];
  variant?: "landscape" | "portrait" | "vertical";
  ranked?: boolean;
  viewAllHref?: string;
}

export function ContentRow({
  title,
  items,
  variant = "landscape",
  ranked = false,
  viewAllHref,
}: ContentRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const offset = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -offset : offset,
      behavior: "smooth",
    });
  };

  return (
    <section className="relative py-4 md:py-6">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 flex items-center justify-between mb-3.5">
        <h2 className="font-display font-bold text-lg md:text-xl tracking-tight text-[#F8F8F8]">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="text-xs font-medium text-[#A3A3A3] hover:text-[#F9C74F] transition-colors mr-2"
            >
              Explore
            </Link>
          )}
          <button
            onClick={() => scroll("left")}
            aria-label={`Scroll ${title} left`}
            className="hidden md:flex p-1.5 rounded-lg bg-[#141414] border border-white/[0.08] text-[#A3A3A3] hover:text-[#F8F8F8] hover:border-[#F9C74F]/40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            aria-label={`Scroll ${title} right`}
            className="hidden md:flex p-1.5 rounded-lg bg-[#141414] border border-white/[0.08] text-[#A3A3A3] hover:text-[#F8F8F8] hover:border-[#F9C74F]/40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="max-w-[1440px] mx-auto px-4 md:px-8 flex items-stretch gap-3.5 md:gap-4 overflow-x-auto no-scrollbar py-2"
      >
        {items.map((item, idx) => (
          <MovieCard
            key={item.id}
            item={item}
            variant={variant}
            rank={ranked ? idx + 1 : undefined}
          />
        ))}
      </div>
    </section>
  );
}

export function PopularCreatorsRow({ creators }: { creators: UserProfile[] }) {
  if (!creators || creators.length === 0) return null;

  return (
    <section className="relative py-6">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 mb-4">
        <h2 className="font-display font-bold text-lg md:text-xl tracking-tight text-[#F8F8F8]">
          Popular Creators
        </h2>
      </div>
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 flex items-center gap-4 overflow-x-auto no-scrollbar py-1">
        {creators.map((c) => (
          <Link
            key={c.id}
            href={`/creator/${c.username}`}
            className="flex-shrink-0 w-[190px] p-4 rounded-xl bg-[#141414] border border-white/[0.06] hover:border-[#F9C74F]/40 transition-all duration-200 flex flex-col items-center text-center group"
          >
            <img
              src={c.avatarUrl || "/media/posters/solaris-echo-portrait.svg"}
              alt={c.name}
              className="w-16 h-16 rounded-full object-cover border border-white/[0.1] group-hover:border-[#F9C74F]/60 transition-colors"
            />
            <div className="mt-3 flex items-center gap-1">
              <span className="text-sm font-semibold text-[#F8F8F8] truncate max-w-[130px]">
                {c.name}
              </span>
              {c.verifiedCreator && (
                <BadgeCheck className="w-4 h-4 text-[#F9C74F] flex-shrink-0" />
              )}
            </div>
            <span className="text-xs text-[#A3A3A3] mt-0.5">@{c.username}</span>
            <span className="text-[11px] text-[#F7E2BC] mt-2">
              {c.followersCount.toLocaleString()} followers
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
