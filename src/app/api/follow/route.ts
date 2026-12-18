import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { creatorId } = await req.json();
  if (!creatorId || creatorId === user.id) {
    return NextResponse.json({ error: "Invalid creatorId" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM followers WHERE follower_id = ? AND creator_id = ?")
    .get(user.id, creatorId) as { id: string } | undefined;

  if (existing) {
    db.prepare("DELETE FROM followers WHERE id = ?").run(existing.id);
    db.prepare("UPDATE users SET followers_count = MAX(0, followers_count - 1) WHERE id = ?").run(creatorId);
    return NextResponse.json({ following: false });
  }

  db.prepare("INSERT INTO followers (id, follower_id, creator_id) VALUES (?, ?, ?)").run(
    `fl_${crypto.randomUUID().slice(0, 10)}`,
    user.id,
    creatorId
  );
  db.prepare("UPDATE users SET followers_count = followers_count + 1 WHERE id = ?").run(creatorId);
  return NextResponse.json({ following: true });
}
