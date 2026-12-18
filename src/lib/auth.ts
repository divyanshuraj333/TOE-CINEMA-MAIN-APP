import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { UserProfile } from "@/types/cinema";

const COOKIE_NAME = "toe_cinema_session";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || "toe-cinema-dev-secret-key-change-in-prod-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: { userId: string; role: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as { userId: string; role: string };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, role: string) {
  const token = await createSessionToken({ userId, role });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload?.userId) return null;

    const db = getDb();
    const row = db.prepare("SELECT * FROM users WHERE id = ? AND is_suspended = 0").get(payload.userId) as Record<string, unknown> | undefined;
    if (!row) return null;

    return mapUserRow(row);
  } catch {
    return null;
  }
}

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  let socialLinks = {};
  try {
    socialLinks = JSON.parse(String(row.social_links || "{}"));
  } catch {
    socialLinks = {};
  }
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    username: String(row.username),
    role: String(row.role) as UserProfile["role"],
    verifiedCreator: Boolean(row.verified_creator),
    avatarUrl: String(row.avatar_url || ""),
    coverUrl: String(row.cover_url || ""),
    bio: String(row.bio || ""),
    socialLinks,
    followersCount: Number(row.followers_count || 0),
    totalViews: Number(row.total_views || 0),
    isSuspended: Boolean(row.is_suspended),
    createdAt: String(row.created_at),
  };
}

// Simple in-memory rate limiter for API routes
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}
