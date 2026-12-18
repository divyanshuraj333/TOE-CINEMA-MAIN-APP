"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search, Upload, User as UserIcon, Film, Shield, LogOut, LayoutDashboard } from "lucide-react";
import { ToeWordmark, ToeAppIcon } from "@/components/brand/ToeLogo";
import { useAuth } from "@/components/providers/AuthProvider";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Movies", href: "/movies" },
  { label: "Web Series", href: "/series" },
  { label: "Shorts", href: "/shorts" },
  { label: "My List", href: "/my-list" },
];

export function TopNav() {
  const pathname = usePathname();
  const { user, unreadNotifications, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Hide TopNav on immersive fullscreen /shorts route on mobile, keep subtle on desktop
  const isShorts = pathname.startsWith("/shorts");

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || !isShorts && pathname !== "/"
          ? "bg-[#090909]/95 backdrop-blur-md border-b border-white/[0.06]"
          : "bg-gradient-to-b from-[#090909]/85 via-[#090909]/40 to-transparent"
      } ${isShorts ? "hidden md:block" : ""}`}
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-6">
        {/* Left: Logo + Primary Nav */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group" aria-label="TOE CINEMA Home">
            <ToeAppIcon className="w-8 h-8 transition-transform duration-200 group-hover:scale-105" />
            <ToeWordmark compact />
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                    active ? "text-[#F8F8F8]" : "text-[#A3A3A3] hover:text-[#F8F8F8]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0.5 left-3.5 right-3.5 h-[2px] bg-[#F9C74F] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Search, Upload, Notifications, Profile */}
        <div className="flex items-center gap-2 md:gap-3">
          <Link
            href="/search"
            aria-label="Search films, series and creators"
            className="p-2 rounded-lg text-[#A3A3A3] hover:text-[#F8F8F8] hover:bg-white/[0.06] transition-colors"
          >
            <Search className="w-5 h-5" />
          </Link>

          <Link
            href="/upload"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] active:bg-[#F5BE48] text-[#090909] text-sm font-semibold transition-all duration-200 active:scale-[0.98]"
          >
            <Upload className="w-4 h-4 stroke-[2.2]" />
            <span>Upload</span>
          </Link>

          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-[#A3A3A3] hover:text-[#F8F8F8] hover:bg-white/[0.06] transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F9C74F]" />
            )}
          </Link>

          {/* Profile */}
          <div className="relative">
            {user ? (
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 p-1 pr-2 rounded-full border border-white/[0.08] hover:border-[#F9C74F]/40 bg-[#141414] transition-colors"
                aria-label="Profile menu"
              >
                <img
                  src={user.avatarUrl || "/media/posters/solaris-echo-portrait.svg"}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover"
                />
                <span className="hidden lg:inline text-xs font-medium text-[#F8F8F8] max-w-[96px] truncate">
                  {user.name}
                </span>
              </button>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/[0.12] hover:border-[#F9C74F]/50 text-sm font-medium text-[#F8F8F8] transition-colors"
              >
                <UserIcon className="w-4 h-4 text-[#F9C74F]" />
                <span>Sign In</span>
              </Link>
            )}

            {menuOpen && user && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#141414] border border-white/[0.08] shadow-2xl py-1.5 z-50">
                  <div className="px-3.5 py-2.5 border-b border-white/[0.06]">
                    <p className="text-sm font-semibold text-[#F8F8F8] truncate">{user.name}</p>
                    <p className="text-xs text-[#A3A3A3] truncate">@{user.username}</p>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#F8F8F8] hover:bg-white/[0.06]"
                  >
                    <UserIcon className="w-4 h-4 text-[#A3A3A3]" />
                    Profile & Library
                  </Link>
                  <Link
                    href={`/creator/${user.username}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#F8F8F8] hover:bg-white/[0.06]"
                  >
                    <Film className="w-4 h-4 text-[#A3A3A3]" />
                    Public Creator Page
                  </Link>
                  <Link
                    href="/studio"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#F8F8F8] hover:bg-white/[0.06]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#F9C74F]" />
                    Creator Studio
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#F9C74F] hover:bg-white/[0.06]"
                    >
                      <Shield className="w-4 h-4" />
                      Admin Panel
                    </Link>
                  )}
                  <div className="my-1 border-t border-white/[0.06]" />
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#A3A3A3] hover:text-[#F8F8F8] hover:bg-white/[0.06]"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
