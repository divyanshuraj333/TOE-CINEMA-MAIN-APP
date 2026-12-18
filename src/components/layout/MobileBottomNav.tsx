"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Plus, Clapperboard, User } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { label: "Home", href: "/", icon: Home },
    { label: "Search", href: "/search", icon: Search },
    { label: "Upload", href: "/upload", icon: Plus, isCenter: true },
    { label: "Shorts", href: "/shorts", icon: Clapperboard },
    { label: "Profile", href: "/profile", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#090909]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label="Upload AI Content"
                className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#F9C74F] text-[#090909] shadow-[0_0_20px_rgba(249,199,79,0.28)] active:scale-95 transition-transform"
              >
                <Icon className="w-5 h-5 stroke-[2.5]" />
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 min-w-[56px] py-1 text-[10px] font-medium transition-colors ${
                active ? "text-[#F9C74F]" : "text-[#A3A3A3]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
