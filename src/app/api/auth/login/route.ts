import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { verifyPassword, setSessionCookie, checkRateLimit, mapUserRow } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!checkRateLimit("login:" + (req.headers.get("x-forwarded-for") || "local"), 30)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    ensureSeeded();
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const db = getDb();
    const row = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(String(email).trim().toLowerCase()) as Record<string, unknown> | undefined;

    if (!row) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    if (row.is_suspended) {
      return NextResponse.json({ error: "Account is suspended" }, { status: 403 });
    }

    const valid = await verifyPassword(String(password), String(row.password_hash));
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await setSessionCookie(String(row.id), String(row.role));
    return NextResponse.json({ user: mapUserRow(row) });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
