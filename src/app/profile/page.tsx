"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Trash2, Save, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export default function ProfilePage() {
  const { user, loading, refreshUser, logout } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [xLink, setXLink] = useState("");
  const [website, setWebsite] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setUsername(user.username);
      setBio(user.bio);
      setXLink(user.socialLinks?.x || "");
      setWebsite(user.socialLinks?.website || "");
    }
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-32 pb-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Sign in to view your profile</h1>
        <Link
          href="/auth?redirect=/profile"
          className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (!user) return <div className="min-h-screen bg-[#090909]" />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg("");
    setErrorMsg("");
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        username,
        bio,
        socialLinks: { x: xLink, website },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Update failed");
    } else {
      await refreshUser();
      setSavedMsg("Profile updated");
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Are you sure you want to permanently delete your TOE CINEMA account?")) return;
    const res = await fetch("/api/auth/me", { method: "DELETE" });
    if (res.ok) {
      await logout();
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 pt-24 pb-20 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-[#141414] border border-white/[0.08]">
        <div className="flex items-center gap-4">
          <img
            src={user.avatarUrl || "/media/posters/solaris-echo-portrait.svg"}
            alt={user.name}
            className="w-16 h-16 rounded-full object-cover border border-[#F9C74F]/40"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-display font-bold text-xl text-[#F8F8F8]">{user.name}</h1>
              {user.verifiedCreator && <BadgeCheck className="w-5 h-5 text-[#F9C74F]" />}
            </div>
            <p className="text-xs text-[#A3A3A3]">@{user.username} • {user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href={`/creator/${user.username}`}
            className="px-3.5 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs font-medium text-[#F8F8F8] hover:border-[#F9C74F]/40"
          >
            Public Channel
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Creator Studio
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-4"
      >
        <h2 className="font-display font-bold text-lg text-[#F8F8F8]">Account & Creator Settings</h2>

        {savedMsg && <p className="text-xs text-[#F9C74F]">{savedMsg}</p>}
        {errorMsg && <p className="text-xs text-[#FBE0A0]">{errorMsg}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#A3A3A3] mb-1.5">Biography</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">X / Twitter</label>
            <input
              type="text"
              value={xLink}
              onChange={(e) => setXLink(e.target.value)}
              placeholder="@username"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">Website</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] font-semibold text-sm"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>

          <button
            type="button"
            onClick={handleDeleteAccount}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.1] text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </button>
        </div>
      </form>
    </div>
  );
}
