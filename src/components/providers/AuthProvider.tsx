"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { UserProfile } from "@/types/cinema";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  watchlistIds: string[];
  likedIds: string[];
  unreadNotifications: number;
  refreshUser: () => Promise<void>;
  toggleWatchlist: (contentId: string) => Promise<boolean>;
  toggleLike: (contentId: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  watchlistIds: [],
  likedIds: [],
  unreadNotifications: 0,
  refreshUser: async () => {},
  toggleWatchlist: async () => false,
  toggleLike: async () => false,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setWatchlistIds(data.watchlistIds || []);
        setLikedIds(data.likedIds || []);
        setUnreadNotifications(data.unreadNotifications || 0);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const toggleWatchlist = useCallback(
    async (contentId: string) => {
      if (!user) {
        window.location.href = "/auth?redirect=" + encodeURIComponent(window.location.pathname);
        return false;
      }
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId }),
      });
      if (res.ok) {
        const data = await res.json();
        setWatchlistIds((prev) =>
          data.saved ? [...new Set([...prev, contentId])] : prev.filter((id) => id !== contentId)
        );
        return Boolean(data.saved);
      }
      return false;
    },
    [user]
  );

  const toggleLike = useCallback(
    async (contentId: string) => {
      if (!user) {
        window.location.href = "/auth?redirect=" + encodeURIComponent(window.location.pathname);
        return false;
      }
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId }),
      });
      if (res.ok) {
        const data = await res.json();
        setLikedIds((prev) =>
          data.liked ? [...new Set([...prev, contentId])] : prev.filter((id) => id !== contentId)
        );
        return Boolean(data.liked);
      }
      return false;
    },
    [user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWatchlistIds([]);
    setLikedIds([]);
    setUnreadNotifications(0);
    window.location.href = "/";
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        watchlistIds,
        likedIds,
        unreadNotifications,
        refreshUser,
        toggleWatchlist,
        toggleLike,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
