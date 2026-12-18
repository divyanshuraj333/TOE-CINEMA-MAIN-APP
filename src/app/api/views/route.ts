import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { contentId, episodeId } = await req.json();
    if (!contentId) return NextResponse.json({ ok: false }, { status: 400 });

    const db = getDb();
    db.prepare("UPDATE content SET views_count = views_count + 1 WHERE id = ?").run(contentId);
    const content = db.prepare("SELECT creator_id FROM content WHERE id = ?").get(contentId) as { creator_id: string } | undefined;
    if (content) {
      db.prepare("UPDATE users SET total_views = total_views + 1 WHERE id = ?").run(content.creator_id);
    }
    if (episodeId) {
      db.prepare("UPDATE episodes SET views_count = views_count + 1 WHERE id = ?").run(episodeId);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
