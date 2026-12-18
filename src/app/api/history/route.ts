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
      SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified,
             wh.progress_seconds, wh.duration_seconds as wh_duration
      FROM watch_history wh
      JOIN content c ON wh.content_id = c.id
      JOIN users u ON c.creator_id = u.id
      WHERE wh.user_id = ?
      ORDER BY wh.updated_at DESC
      LIMIT 30
    `)
    .all(user.id) as Record<string, unknown>[];

  const items = rows.map((r) => {
    const map = new Map<string, { progress: number; duration: number }>();
    map.set(String(r.id), {
      progress: Number(r.progress_seconds || 0),
      duration: Number(r.wh_duration || r.duration_seconds || 0),
    });
    return mapContentRow(r, map);
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false });

  const { contentId, episodeId, progressSeconds, durationSeconds } = await req.json();
  if (!contentId) return NextResponse.json({ error: "contentId required" }, { status: 400 });

  const db = getDb();
  db.prepare(`
    INSERT INTO watch_history (id, user_id, content_id, episode_id, progress_seconds, duration_seconds, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, content_id) DO UPDATE SET
      episode_id = excluded.episode_id,
      progress_seconds = excluded.progress_seconds,
      duration_seconds = excluded.duration_seconds,
      updated_at = datetime('now')
  `).run(
    `wh_${crypto.randomUUID().slice(0, 10)}`,
    user.id,
    contentId,
    episodeId || null,
    Number(progressSeconds || 0),
    Number(durationSeconds || 0)
  );

  return NextResponse.json({ ok: true });
}
