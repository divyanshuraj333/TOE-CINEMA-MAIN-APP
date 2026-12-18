import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, clearSessionCookie, mapUserRow } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, watchlistIds: [], likedIds: [], unreadNotifications: 0 });
  }

  const db = getDb();
  const watchlistRows = db
    .prepare("SELECT content_id FROM watchlist WHERE user_id = ?")
    .all(user.id) as Array<{ content_id: string }>;
  const likedRows = db
    .prepare("SELECT content_id FROM likes WHERE user_id = ?")
    .all(user.id) as Array<{ content_id: string }>;
  const notifCount = db
    .prepare("SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0")
    .get(user.id) as { cnt: number };

  return NextResponse.json({
    user,
    watchlistIds: watchlistRows.map((r) => r.content_id),
    likedIds: likedRows.map((r) => r.content_id),
    unreadNotifications: notifCount.cnt,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const db = getDb();

    const name = body.name ? String(body.name).trim() : user.name;
    const username = body.username
      ? String(body.username).trim().toLowerCase().replace(/[^a-z0-9_]/g, "")
      : user.username;
    const bio = body.bio !== undefined ? String(body.bio) : user.bio;
    const avatarUrl = body.avatarUrl !== undefined ? String(body.avatarUrl) : user.avatarUrl;
    const coverUrl = body.coverUrl !== undefined ? String(body.coverUrl) : user.coverUrl;
    const socialLinks = body.socialLinks ? JSON.stringify(body.socialLinks) : JSON.stringify(user.socialLinks);

    if (username !== user.username) {
      const taken = db.prepare("SELECT id FROM users WHERE username = ? AND id != ?").get(username, user.id);
      if (taken) {
        return NextResponse.json({ error: "Username already taken" }, { status: 409 });
      }
    }

    db.prepare(`
      UPDATE users SET name = ?, username = ?, bio = ?, avatar_url = ?, cover_url = ?, social_links = ?
      WHERE id = ?
    `).run(name, username, bio, avatarUrl, coverUrl, socialLinks, user.id);

    const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    return NextResponse.json({ user: mapUserRow(updated) });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  await clearSessionCookie();
  return NextResponse.json({ deleted: true });
}
