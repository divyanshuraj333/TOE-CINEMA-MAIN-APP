"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ToeAppIcon, ToeWordmark } from "@/components/brand/ToeLogo";
import { useAuth } from "@/components/providers/AuthProvider";

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const { refreshUser } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { email, password, name, username };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        await refreshUser();
        router.push(redirect);
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setMode("login");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: demoPass }),
      });
      if (res.ok) {
        await refreshUser();
        router.push(redirect);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20 pb-16 bg-[#090909]">
      <div className="w-full max-w-md p-7 rounded-2xl bg-[#141414] border border-white/[0.08] shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <ToeAppIcon className="w-11 h-11 mb-3" />
          <ToeWordmark />
          <p className="text-xs text-[#A3A3A3] mt-3">
            {mode === "login"
              ? "Sign in to stream, save watchlists, and publish AI cinema."
              : "Create your TOE CINEMA account and start publishing."}
          </p>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-[#F9C74F]/40 text-xs text-[#FBE0A0]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aria Vance"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] focus:border-[#F9C74F]/60 outline-none text-sm text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ariavance"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] focus:border-[#F9C74F]/60 outline-none text-sm text-[#F8F8F8]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@toecinema.ai"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] focus:border-[#F9C74F]/60 outline-none text-sm text-[#F8F8F8]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#A3A3A3] mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] focus:border-[#F9C74F]/60 outline-none text-sm text-[#F8F8F8]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] active:bg-[#F5BE48] text-[#090909] font-semibold text-sm transition-all disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-[#A3A3A3]">
          {mode === "login" ? (
            <>
              New to TOE CINEMA?{" "}
              <button
                onClick={() => setMode("register")}
                className="text-[#F9C74F] font-semibold hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                onClick={() => setMode("login")}
                className="text-[#F9C74F] font-semibold hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>

        {/* Demo Accounts */}
        <div className="mt-6 pt-5 border-t border-white/[0.08]">
          <p className="text-[11px] uppercase tracking-wider text-[#A3A3A3] mb-2.5 text-center">
            Instant Demo Access
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickLogin("aria@toecinema.ai", "Creator@2026!")}
              className="px-2 py-2 rounded-lg bg-[#1B1B1B] hover:border-[#F9C74F]/40 border border-white/[0.08] text-[11px] font-medium text-[#F8F8F8]"
            >
              Creator
            </button>
            <button
              type="button"
              onClick={() => quickLogin("viewer@toecinema.ai", "Viewer@2026!")}
              className="px-2 py-2 rounded-lg bg-[#1B1B1B] hover:border-[#F9C74F]/40 border border-white/[0.08] text-[11px] font-medium text-[#F8F8F8]"
            >
              Viewer
            </button>
            <button
              type="button"
              onClick={() => quickLogin("admin@toecinema.ai", "Admin@2026!")}
              className="px-2 py-2 rounded-lg bg-[#1B1B1B] hover:border-[#F9C74F]/40 border border-white/[0.08] text-[11px] font-medium text-[#F9C74F]"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#090909]" />}>
      <AuthFormInner />
    </Suspense>
  );
}
