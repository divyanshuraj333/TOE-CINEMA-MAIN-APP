import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { contentId } = await req.json();
  if (!contentId) return NextResponse.json({ error: "contentId required" }, { status: 400 });

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM likes WHERE user_id = ? AND content_id = ?")
    .get(user.id, contentId) as { id: string } | undefined;

  if (existing) {
    db.prepare("DELETE FROM likes WHERE id = ?").run(existing.id);
    db.prepare("UPDATE content SET likes_count = MAX(0, likes_count - 1) WHERE id = ?").run(contentId);
    return NextResponse.json({ liked: false });
  }

  db.prepare("INSERT INTO likes (id, user_id, content_id) VALUES (?, ?, ?)").run(
    `lk_${crypto.randomUUID().slice(0, 10)}`,
    user.id,
    contentId
  );
  db.prepare("UPDATE content SET likes_count = likes_count + 1 WHERE id = ?").run(contentId);
  return NextResponse.json({ liked: true });
}
