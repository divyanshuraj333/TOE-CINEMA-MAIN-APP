import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword, setSessionCookie, checkRateLimit, mapUserRow } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!checkRateLimit("register:" + (req.headers.get("x-forwarded-for") || "local"), 20)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    ensureSeeded();
    const { email, password, name, username } = await req.json();
    if (!email || !password || !name || !username) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }
    if (String(password).length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUsername = String(username).trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!cleanUsername) {
      return NextResponse.json({ error: "Invalid username" }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ? OR username = ?")
      .get(cleanEmail, cleanUsername);
    if (existing) {
      return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });
    }

    const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
    const passwordHash = await hashPassword(String(password));

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, username, role, avatar_url, cover_url)
      VALUES (?, ?, ?, ?, ?, 'creator', '/media/posters/solaris-echo-portrait.svg', '/media/posters/solaris-echo-landscape.svg')
    `).run(id, cleanEmail, passwordHash, String(name).trim(), cleanUsername);

    await setSessionCookie(id, "creator");
    const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as Record<string, unknown>;

    return NextResponse.json({ user: mapUserRow(userRow) }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
