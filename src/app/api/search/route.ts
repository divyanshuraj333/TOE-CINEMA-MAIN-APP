import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { mapContentRow } from "@/lib/cinema-service";
import { mapUserRow } from "@/lib/auth";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().toLowerCase();
  const genre = sp.get("genre") || "";
  const language = sp.get("language") || "";
  const year = sp.get("year") || "";
  const aiTool = sp.get("aiTool") || "";
  const duration = sp.get("duration") || "";
  const sort = sp.get("sort") || "popular";

  const db = getDb();

  let sql = `
    SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
    FROM content c
    JOIN users u ON c.creator_id = u.id
    WHERE c.visibility = 'public' AND c.approval_status = 'approved' AND u.is_suspended = 0
  `;
  const params: unknown[] = [];

  if (q) {
    sql += ` AND (LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.genre) LIKE ? OR LOWER(u.name) LIKE ? OR LOWER(c.ai_tools_json) LIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  if (genre) {
    sql += ` AND (c.genre = ? OR c.secondary_genre = ?)`;
    params.push(genre, genre);
  }
  if (language) {
    sql += ` AND c.language = ?`;
    params.push(language);
  }
  if (year) {
    sql += ` AND c.release_year = ?`;
    params.push(Number(year));
  }
  if (aiTool) {
    sql += ` AND c.ai_tools_json LIKE ?`;
    params.push(`%${aiTool}%`);
  }
  if (duration === "short") {
    sql += ` AND c.duration_seconds < 1800`;
  } else if (duration === "feature") {
    sql += ` AND c.duration_seconds >= 1800`;
  }

  sql += sort === "newest" ? ` ORDER BY c.created_at DESC` : ` ORDER BY c.views_count DESC`;

  const contentRows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  const allItems = contentRows.map((r) => mapContentRow(r));

  const movies = allItems.filter((i) => i.contentType === "movie" || i.contentType === "short_film");
  const series = allItems.filter((i) => i.contentType === "series" || i.contentType === "short_series");

  let creatorSql = `SELECT * FROM users WHERE role IN ('creator', 'admin') AND is_suspended = 0`;
  const creatorParams: unknown[] = [];
  if (q) {
    creatorSql += ` AND (LOWER(name) LIKE ? OR LOWER(username) LIKE ?)`;
    creatorParams.push(`%${q}%`, `%${q}%`);
  }
  creatorSql += ` ORDER BY followers_count DESC LIMIT 12`;
  const creatorRows = db.prepare(creatorSql).all(...creatorParams) as Record<string, unknown>[];

  return NextResponse.json({
    movies,
    series,
    creators: creatorRows.map(mapUserRow),
  });
}
