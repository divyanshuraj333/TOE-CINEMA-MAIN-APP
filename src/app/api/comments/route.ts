import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { CommentItem } from "@/types/cinema";

function fetchComments(contentId: string): CommentItem[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT cm.*, u.name as user_name, u.username as user_username, u.avatar_url as user_avatar, u.verified_creator as user_verified
      FROM comments cm
      JOIN users u ON cm.user_id = u.id
      WHERE cm.content_id = ? AND u.is_suspended = 0
      ORDER BY cm.created_at DESC
    `)
    .all(contentId) as Record<string, unknown>[];

  const mapped: CommentItem[] = rows.map((r) => ({
    id: String(r.id),
    contentId: String(r.content_id),
    userId: String(r.user_id),
    userName: String(r.user_name),
    userUsername: String(r.user_username),
    userAvatar: String(r.user_avatar || ""),
    userVerified: Boolean(r.user_verified),
    parentId: r.parent_id ? String(r.parent_id) : null,
    body: String(r.body),
    likesCount: Number(r.likes_count || 0),
    createdAt: String(r.created_at),
    replies: [],
  }));

  const byId = new Map(mapped.map((c) => [c.id, c]));
  const roots: CommentItem[] = [];
  for (const c of mapped) {
    if (c.parentId && byId.has(c.parentId)) {
      byId.get(c.parentId)!.replies!.push(c);
    } else {
      roots.push(c);
    }
  }
  return roots;
}

export async function GET(req: NextRequest) {
  const contentId = req.nextUrl.searchParams.get("contentId");
  if (!contentId) return NextResponse.json({ comments: [] });
  return NextResponse.json({ comments: fetchComments(contentId) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { contentId, parentId, body } = await req.json();
  if (!contentId || !body?.trim()) {
    return NextResponse.json({ error: "contentId and body required" }, { status: 400 });
  }

  const db = getDb();
  const id = `cmt_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO comments (id, content_id, user_id, parent_id, body)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, contentId, user.id, parentId || null, String(body).trim());

  db.prepare("UPDATE content SET comments_count = comments_count + 1 WHERE id = ?").run(contentId);

  return NextResponse.json({ comments: fetchComments(contentId) }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { commentId, contentId } = await req.json();
  if (!commentId || !contentId) {
    return NextResponse.json({ error: "commentId and contentId required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM comment_likes WHERE user_id = ? AND comment_id = ?")
    .get(user.id, commentId) as { id: string } | undefined;

  if (existing) {
    db.prepare("DELETE FROM comment_likes WHERE id = ?").run(existing.id);
    db.prepare("UPDATE comments SET likes_count = MAX(0, likes_count - 1) WHERE id = ?").run(commentId);
  } else {
    db.prepare("INSERT INTO comment_likes (id, user_id, comment_id) VALUES (?, ?, ?)").run(
      `cl_${crypto.randomUUID().slice(0, 10)}`,
      user.id,
      commentId
    );
    db.prepare("UPDATE comments SET likes_count = likes_count + 1 WHERE id = ?").run(commentId);
  }

  return NextResponse.json({ comments: fetchComments(contentId) });
}
