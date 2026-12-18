import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapContentRow } from "@/lib/cinema-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });

  const db = getDb();
  const rows = db
    .prepare(`
      SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
      FROM watchlist w
      JOIN content c ON w.content_id = c.id
      JOIN users u ON c.creator_id = u.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `)
    .all(user.id) as Record<string, unknown>[];

  return NextResponse.json({ items: rows.map((r) => mapContentRow(r)) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { contentId } = await req.json();
  if (!contentId) return NextResponse.json({ error: "contentId required" }, { status: 400 });

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM watchlist WHERE user_id = ? AND content_id = ?")
    .get(user.id, contentId) as { id: string } | undefined;

  if (existing) {
    db.prepare("DELETE FROM watchlist WHERE id = ?").run(existing.id);
    return NextResponse.json({ saved: false });
  }

  db.prepare("INSERT INTO watchlist (id, user_id, content_id) VALUES (?, ?, ?)").run(
    `wl_${crypto.randomUUID().slice(0, 10)}`,
    user.id,
    contentId
  );
  return NextResponse.json({ saved: true });
}
