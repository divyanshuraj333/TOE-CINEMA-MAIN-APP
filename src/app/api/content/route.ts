import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();

    // Enforce AI Content Declaration
    if (!body.aiDeclared || !body.ownershipConfirmed || !body.consentConfirmed || !body.policyAccepted) {
      return NextResponse.json(
        { error: "All AI Content Declaration confirmations are required." },
        { status: 400 }
      );
    }

    const db = getDb();

    // Handle "New Episode" added to an existing series
    if (body.uploadType === "new_episode" && body.parentSeriesId) {
      const series = db
        .prepare("SELECT id, creator_id, title FROM content WHERE id = ?")
        .get(body.parentSeriesId) as { id: string; creator_id: string; title: string } | undefined;

      if (!series || (series.creator_id !== user.id && user.role !== "admin")) {
        return NextResponse.json({ error: "Series not found or forbidden" }, { status: 403 });
      }

      const epId = `ep_${crypto.randomUUID().slice(0, 10)}`;
      db.prepare(`
        INSERT INTO episodes (id, content_id, season_number, episode_number, title, description, duration_seconds, thumbnail_url, video_url, renditions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        epId,
        series.id,
        Number(body.seasonNumber || 1),
        Number(body.episodeNumber || 1),
        String(body.episodeTitle || body.title || "New Episode"),
        String(body.description || ""),
        Number(body.durationSeconds || 90),
        String(body.landscapeThumbnail || "/media/posters/solaris-echo-landscape.svg"),
        String(body.videoUrl || "/media/videos/solaris-echo.mp4"),
        JSON.stringify([{ label: "Auto", src: String(body.videoUrl || "/media/videos/solaris-echo.mp4") }])
      );

      return NextResponse.json({ id: series.id, episodeId: epId }, { status: 201 });
    }

    if (!body.title?.trim() || !body.description?.trim()) {
      return NextResponse.json({ error: "Title and description are required" }, { status: 400 });
    }

    const id = `cnt_${crypto.randomUUID().slice(0, 10)}`;
    const slugBase = String(body.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${slugBase}-${id.slice(-4)}`;

    const contentType = body.uploadType || "movie";
    const visibility = body.visibility || "public";
    const approvalStatus = body.submitForReview ? "pending" : "approved";

    const videoUrl = String(body.videoUrl || "/media/videos/solaris-echo.mp4");
    const landscape = String(body.landscapeThumbnail || "/media/posters/solaris-echo-landscape.svg");
    const portrait = String(body.portraitPoster || "/media/posters/solaris-echo-portrait.svg");
    const vertical = String(body.verticalCover || "/media/posters/solaris-echo-vertical.svg");

    db.prepare(`
      INSERT INTO content (
        id, slug, title, description, content_type, genre, language, age_rating,
        release_year, duration_seconds, landscape_thumbnail, portrait_poster, vertical_cover,
        trailer_url, video_url, renditions_json, subtitles_json, ai_tools_json, tags_json,
        credits, creator_id, is_demo, visibility, approval_status, scheduled_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `).run(
      id,
      slug,
      String(body.title).trim(),
      String(body.description).trim(),
      contentType,
      String(body.genre || "Science Fiction"),
      String(body.language || "English"),
      String(body.ageRating || "PG-13"),
      Number(body.releaseYear || 2026),
      Number(body.durationSeconds || 120),
      landscape,
      portrait,
      vertical,
      String(body.trailerUrl || videoUrl),
      videoUrl,
      JSON.stringify([{ label: "Auto", src: videoUrl }]),
      JSON.stringify(body.subtitles || []),
      JSON.stringify(body.aiTools || []),
      JSON.stringify(body.tags || []),
      String(body.credits || `Created by ${user.name}`),
      user.id,
      visibility,
      approvalStatus,
      body.scheduledAt || null
    );

    // If series or short_series, create initial Episode 1
    if (contentType === "series" || contentType === "short_series") {
      db.prepare(`
        INSERT INTO episodes (id, content_id, season_number, episode_number, title, description, duration_seconds, thumbnail_url, video_url, renditions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `ep_${crypto.randomUUID().slice(0, 10)}`,
        id,
        Number(body.seasonNumber || 1),
        Number(body.episodeNumber || 1),
        String(body.episodeTitle || "Episode 1"),
        String(body.description).trim(),
        Number(body.durationSeconds || 90),
        contentType === "short_series" ? vertical : landscape,
        videoUrl,
        JSON.stringify([{ label: "Auto", src: videoUrl }])
      );
    }

    // Notify followers
    if (visibility === "public" && approvalStatus === "approved") {
      const followers = db
        .prepare("SELECT follower_id FROM followers WHERE creator_id = ?")
        .all(user.id) as Array<{ follower_id: string }>;
      const insertNotif = db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, link)
        VALUES (?, ?, 'new_upload', ?, ?, ?)
      `);
      for (const f of followers) {
        insertNotif.run(
          `ntf_${crypto.randomUUID().slice(0, 10)}`,
          f.follower_id,
          `New release from ${user.name}`,
          `${body.title} is now streaming on TOE CINEMA.`,
          contentType === "short_series" ? `/shorts?series=${id}` : `/watch/${slug}`
        );
      }
    }

    return NextResponse.json({ id, slug, approvalStatus }, { status: 201 });
  } catch (err) {
    console.error("Create content error:", err);
    return NextResponse.json({ error: "Failed to publish content" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, title, description, visibility, genre } = await req.json();
  const db = getDb();
  const row = db.prepare("SELECT creator_id FROM content WHERE id = ?").get(id) as { creator_id: string } | undefined;
  if (!row || (row.creator_id !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare(`
    UPDATE content SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      visibility = COALESCE(?, visibility),
      genre = COALESCE(?, genre)
    WHERE id = ?
  `).run(title || null, description || null, visibility || null, genre || null, id);

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const db = getDb();
  const row = db.prepare("SELECT creator_id FROM content WHERE id = ?").get(id) as { creator_id: string } | undefined;
  if (!row || (row.creator_id !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM content WHERE id = ?").run(id);
  return NextResponse.json({ deleted: true });
}
