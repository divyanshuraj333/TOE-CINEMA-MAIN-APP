"use client";

import React from "react";

export function ToeAppIcon({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="TOE CINEMA Icon"
    >
      <rect width="40" height="40" rx="9" fill="#101010" stroke="rgba(249, 199, 79, 0.28)" strokeWidth="1.2" />
      {/* Minimalist cinema frame / aperture mark */}
      <path d="M9 12H31" stroke="#F9C74F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20 12V29" stroke="#F9C74F" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="20" cy="21" r="2.2" fill="#F8E89C" />
    </svg>
  );
}

export function ToeWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex flex-col items-start select-none leading-none">
      <div className="flex items-center gap-1.5">
        <span
          className={`font-display font-extrabold tracking-[0.14em] text-[#F8F8F8] ${
            compact ? "text-lg" : "text-xl md:text-2xl"
          }`}
        >
          T<span className="text-[#F9C74F]">O</span>E
        </span>
      </div>
      <span
        className={`font-display font-medium tracking-[0.42em] text-[#A3A3A3] uppercase ${
          compact ? "text-[8px] mt-0.5" : "text-[9px] mt-0.5"
        }`}
      >
        CINEMA
      </span>
    </div>
  );
}
