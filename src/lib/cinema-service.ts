import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { mapUserRow } from "./auth";
import type { CinemaItem, EpisodeItem, HomeFeedData, UserProfile } from "@/types/cinema";

function parseJson<T>(val: unknown, fallback: T): T {
  try {
    return JSON.parse(String(val || "")) as T;
  } catch {
    return fallback;
  }
}

export function mapContentRow(row: Record<string, unknown>, progressMap?: Map<string, { progress: number; duration: number }>): CinemaItem {
  const id = String(row.id);
  const prog = progressMap?.get(id);
  const durationSeconds = Number(row.duration_seconds || 0);
  const progressPct = prog && prog.duration > 0 ? Math.min(100, Math.round((prog.progress / prog.duration) * 100)) : undefined;

  return {
    id,
    slug: String(row.slug),
    title: String(row.title),
    tagline: String(row.tagline || ""),
    description: String(row.description || ""),
    contentType: String(row.content_type) as CinemaItem["contentType"],
    genre: String(row.genre),
    secondaryGenre: String(row.secondary_genre || ""),
    language: String(row.language || "English"),
    ageRating: String(row.age_rating || "PG-13"),
    releaseYear: Number(row.release_year || 2026),
    durationSeconds,
    landscapeThumbnail: String(row.landscape_thumbnail),
    portraitPoster: String(row.portrait_poster),
    verticalCover: String(row.vertical_cover),
    trailerUrl: String(row.trailer_url || ""),
    videoUrl: String(row.video_url || ""),
    hlsUrl: String(row.hls_url || ""),
    renditions: parseJson(row.renditions_json, []),
    subtitles: parseJson(row.subtitles_json, []),
    aiTools: parseJson(row.ai_tools_json, []),
    tags: parseJson(row.tags_json, []),
    credits: String(row.credits || ""),
    creatorId: String(row.creator_id),
    creatorName: String(row.creator_name || "Creator"),
    creatorUsername: String(row.creator_username || "creator"),
    creatorAvatar: String(row.creator_avatar || ""),
    creatorVerified: Boolean(row.creator_verified),
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    isAwardWorthy: Boolean(row.is_award_worthy),
    isDemo: Boolean(row.is_demo),
    visibility: String(row.visibility) as CinemaItem["visibility"],
    approvalStatus: String(row.approval_status) as CinemaItem["approvalStatus"],
    viewsCount: Number(row.views_count || 0),
    likesCount: Number(row.likes_count || 0),
    commentsCount: Number(row.comments_count || 0),
    watchProgressSeconds: prog?.progress,
    watchProgressPercent: progressPct,
    createdAt: String(row.created_at),
  };
}

export function mapEpisodeRow(row: Record<string, unknown>): EpisodeItem {
  return {
    id: String(row.id),
    contentId: String(row.content_id),
    seasonNumber: Number(row.season_number || 1),
    episodeNumber: Number(row.episode_number || 1),
    title: String(row.title),
    description: String(row.description || ""),
    durationSeconds: Number(row.duration_seconds || 0),
    thumbnailUrl: String(row.thumbnail_url),
    videoUrl: String(row.video_url),
    hlsUrl: String(row.hls_url || ""),
    renditions: parseJson(row.renditions_json, []),
    introStart: row.intro_start != null ? Number(row.intro_start) : undefined,
    introEnd: row.intro_end != null ? Number(row.intro_end) : undefined,
    viewsCount: Number(row.views_count || 0),
  };
}

const BASE_SELECT = `
  SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
  FROM content c
  JOIN users u ON c.creator_id = u.id
  WHERE c.visibility = 'public' AND c.approval_status = 'approved' AND u.is_suspended = 0
`;

export function getHomeFeed(userId?: string | null): HomeFeedData {
  ensureSeeded();
  const db = getDb();

  const progressMap = new Map<string, { progress: number; duration: number }>();
  const continueWatchingIds: string[] = [];

  if (userId) {
    const whRows = db
      .prepare("SELECT content_id, progress_seconds, duration_seconds FROM watch_history WHERE user_id = ? ORDER BY updated_at DESC LIMIT 12")
      .all(userId) as Array<{ content_id: string; progress_seconds: number; duration_seconds: number }>;
    for (const r of whRows) {
      progressMap.set(r.content_id, { progress: r.progress_seconds, duration: r.duration_seconds });
      continueWatchingIds.push(r.content_id);
    }
  } else {
    // Show demo continue-watching for guest preview? Keep empty or subtle
    const whRows = db
      .prepare("SELECT content_id, progress_seconds, duration_seconds FROM watch_history WHERE user_id = 'usr_viewer' ORDER BY updated_at DESC LIMIT 6")
      .all() as Array<{ content_id: string; progress_seconds: number; duration_seconds: number }>;
    for (const r of whRows) {
      progressMap.set(r.content_id, { progress: r.progress_seconds, duration: r.duration_seconds });
    }
  }

  const allRows = db.prepare(`${BASE_SELECT} ORDER BY c.created_at DESC`).all() as Record<string, unknown>[];
  const all = allRows.map((r) => mapContentRow(r, progressMap));

  const hero = all.filter((i) => i.isFeatured);
  const continueWatching = continueWatchingIds.length
    ? all.filter((i) => continueWatchingIds.includes(i.id))
    : all.filter((i) => i.watchProgressPercent !== undefined && i.watchProgressPercent > 0);
  const trendingNow = all.filter((i) => i.isTrending);
  const top10 = [...all].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 10);
  const latestMovies = all.filter((i) => i.contentType === "movie" || i.contentType === "short_film");
  const popularSeries = all.filter((i) => i.contentType === "series");
  const shortSeries = all.filter((i) => i.contentType === "short_series");
  const awardWorthy = all.filter((i) => i.isAwardWorthy);
  const sciFi = all.filter((i) => i.genre === "Science Fiction" || i.secondaryGenre === "Science Fiction");
  const actionAdventure = all.filter((i) => i.genre === "Action and Adventure" || i.secondaryGenre === "Action and Adventure");
  const horrorThriller = all.filter((i) => i.genre === "Horror and Thriller" || i.secondaryGenre === "Horror and Thriller");
  const romanceDrama = all.filter((i) => i.genre === "Romance and Drama" || i.secondaryGenre === "Romance and Drama");
  const animation = all.filter((i) => i.genre === "Animation" || i.secondaryGenre === "Animation");
  const recommended = [...all].sort((a, b) => b.likesCount - a.likesCount).slice(0, 10);
  const recentlyAdded = [...all].slice(0, 10);

  const creatorRows = db
    .prepare("SELECT * FROM users WHERE role IN ('creator', 'admin') AND is_suspended = 0 ORDER BY followers_count DESC LIMIT 10")
    .all() as Record<string, unknown>[];
  const popularCreators: UserProfile[] = creatorRows.map(mapUserRow);

  return {
    hero: hero.length ? hero : all.slice(0, 3),
    continueWatching,
    trendingNow,
    top10,
    latestMovies,
    popularSeries,
    shortSeries,
    awardWorthy,
    sciFi,
    actionAdventure,
    horrorThriller,
    romanceDrama,
    animation,
    recommended,
    recentlyAdded,
    popularCreators,
  };
}

export function getContentByIdOrSlug(idOrSlug: string, userId?: string | null): CinemaItem | null {
  ensureSeeded();
  const db = getDb();

  const row = db
    .prepare(
      `SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
       FROM content c
       JOIN users u ON c.creator_id = u.id
       WHERE (c.id = ? OR c.slug = ?)`
    )
    .get(idOrSlug, idOrSlug) as Record<string, unknown> | undefined;

  if (!row) return null;

  const progressMap = new Map<string, { progress: number; duration: number }>();
  if (userId) {
    const wh = db
      .prepare("SELECT progress_seconds, duration_seconds FROM watch_history WHERE user_id = ? AND content_id = ?")
      .get(userId, String(row.id)) as { progress_seconds: number; duration_seconds: number } | undefined;
    if (wh) {
      progressMap.set(String(row.id), { progress: wh.progress_seconds, duration: wh.duration_seconds });
    }
  }

  const item = mapContentRow(row, progressMap);
  const epRows = db
    .prepare("SELECT * FROM episodes WHERE content_id = ? ORDER BY season_number ASC, episode_number ASC")
    .all(item.id) as Record<string, unknown>[];
  item.episodes = epRows.map(mapEpisodeRow);
  return item;
}

export function getShortSeriesList(): CinemaItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(`${BASE_SELECT} AND c.content_type = 'short_series' ORDER BY c.views_count DESC`)
    .all() as Record<string, unknown>[];

  return rows.map((row) => {
    const item = mapContentRow(row);
    const epRows = db
      .prepare("SELECT * FROM episodes WHERE content_id = ? ORDER BY season_number ASC, episode_number ASC")
      .all(item.id) as Record<string, unknown>[];
    item.episodes = epRows.map(mapEpisodeRow);
    return item;
  });
}

export function getRelatedContent(item: CinemaItem) {
  ensureSeeded();
  const db = getDb();
  const similarRows = db
    .prepare(`${BASE_SELECT} AND c.id != ? AND (c.genre = ? OR c.secondary_genre = ?) ORDER BY c.views_count DESC LIMIT 8`)
    .all(item.id, item.genre, item.genre) as Record<string, unknown>[];

  const creatorRows = db
    .prepare(`${BASE_SELECT} AND c.id != ? AND c.creator_id = ? ORDER BY c.created_at DESC LIMIT 8`)
    .all(item.id, item.creatorId) as Record<string, unknown>[];

  return {
    similar: similarRows.map((r) => mapContentRow(r)),
    moreFromCreator: creatorRows.map((r) => mapContentRow(r)),
  };
}
