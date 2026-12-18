import bcrypt from "bcryptjs";
import { getDb } from "./db";

let seeded = false;

export function ensureSeeded() {
  if (seeded) return;
  const db = getDb();
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (countRow.cnt > 0) {
    seeded = true;
    return;
  }

  const adminHash = bcrypt.hashSync("Admin@2026!", 10);
  const creatorHash = bcrypt.hashSync("Creator@2026!", 10);
  const viewerHash = bcrypt.hashSync("Viewer@2026!", 10);

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, username, role, verified_creator, avatar_url, cover_url, bio, social_links, followers_count, total_views)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(
    "usr_admin",
    "admin@toecinema.ai",
    adminHash,
    "TOE Curatorial",
    "toecuratorial",
    "admin",
    1,
    "/media/posters/solaris-echo-portrait.svg",
    "/media/posters/solaris-echo-landscape.svg",
    "Official curatorial and moderation team for TOE CINEMA.",
    JSON.stringify({ website: "https://toecinema.ai", x: "@toecinema" }),
    18420,
    920400
  );

  insertUser.run(
    "usr_aria",
    "aria@toecinema.ai",
    creatorHash,
    "Aria Vance",
    "ariavance",
    "creator",
    1,
    "/media/posters/velvet-horizon-portrait.svg",
    "/media/posters/velvet-horizon-landscape.svg",
    "AI film director exploring speculative memory, synthetic light, and neo-noir architecture.",
    JSON.stringify({ x: "@ariavance_ai", instagram: "@ariavance.cinema", youtube: "@ariavance" }),
    14200,
    648000
  );

  insertUser.run(
    "usr_kael",
    "kael@toecinema.ai",
    creatorHash,
    "Kaelen Sato",
    "kaelensato",
    "creator",
    1,
    "/media/posters/kuro-signal-portrait.svg",
    "/media/posters/kuro-signal-landscape.svg",
    "Creator of vertical AI sci-fi serials and procedural animation.",
    JSON.stringify({ x: "@kaelensato", instagram: "@kael.frames" }),
    9850,
    412300
  );

  insertUser.run(
    "usr_mira",
    "mira@toecinema.ai",
    creatorHash,
    "Mira Solis",
    "mirasolis",
    "creator",
    0,
    "/media/posters/silent-meridian-portrait.svg",
    "/media/posters/silent-meridian-landscape.svg",
    "Independent AI filmmaker crafting quiet atmospheric dramas.",
    JSON.stringify({ website: "https://mirasolis.studio" }),
    3410,
    118900
  );

  insertUser.run(
    "usr_viewer",
    "viewer@toecinema.ai",
    viewerHash,
    "Devlin Mercer",
    "devlin",
    "viewer",
    0,
    "/media/posters/paper-satellites-portrait.svg",
    "/media/posters/paper-satellites-landscape.svg",
    "Cinema enthusiast and early supporter of AI-native storytelling.",
    JSON.stringify({}),
    12,
    0
  );

  // Categories
  const insertCat = db.prepare("INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?)");
  const cats = [
    ["cat_scifi", "Science Fiction", "science-fiction", 1],
    ["cat_action", "Action and Adventure", "action-and-adventure", 2],
    ["cat_horror", "Horror and Thriller", "horror-and-thriller", 3],
    ["cat_drama", "Romance and Drama", "romance-and-drama", 4],
    ["cat_anim", "Animation", "animation", 5],
  ];
  for (const c of cats) insertCat.run(...c);

  const defaultSubs = JSON.stringify([
    { lang: "en", label: "English", src: "/media/subtitles/demo-en.vtt" },
    { lang: "es", label: "Español", src: "/media/subtitles/demo-es.vtt" },
  ]);

  const makeRenditions = (hlsId: string, mp4: string) =>
    JSON.stringify([
      { label: "Auto", src: `/media/hls/${hlsId}/master.m3u8` },
      { label: "360p", src: `/media/hls/${hlsId}/360p/index.m3u8`, height: 360 },
      { label: "480p", src: `/media/hls/${hlsId}/480p/index.m3u8`, height: 480 },
      { label: "720p", src: `/media/hls/${hlsId}/720p/index.m3u8`, height: 720 },
      { label: "1080p", src: `/media/hls/${hlsId}/1080p/index.m3u8`, height: 1080 },
      { label: "4K", src: mp4, height: 2160 },
    ]);

  const insertContent = db.prepare(`
    INSERT INTO content (
      id, slug, title, tagline, description, content_type, genre, secondary_genre,
      language, age_rating, release_year, duration_seconds,
      landscape_thumbnail, portrait_poster, vertical_cover,
      trailer_url, video_url, hls_url, renditions_json, subtitles_json,
      ai_tools_json, tags_json, credits, creator_id,
      is_featured, is_trending, is_award_worthy, is_demo, visibility, approval_status,
      views_count, likes_count, comments_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'public', 'approved', ?, ?, ?)
  `);

  const items = [
    [
      "cnt_solaris", "solaris-echo", "Solaris Echo", "Memory is the last frontier.",
      "An archival engineer aboard a decaying orbital observatory reconstructs a lost civilization from fragments of synthetic starlight—only to discover her own memories are part of the simulation.",
      "movie", "Science Fiction", "Drama", "English", "PG-13", 2026, 5880,
      "/media/posters/solaris-echo-landscape.svg", "/media/posters/solaris-echo-portrait.svg", "/media/posters/solaris-echo-vertical.svg",
      "/media/videos/solaris-echo.mp4", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8",
      makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), defaultSubs,
      JSON.stringify(["Runway Gen-4", "Sora", "ElevenLabs", "Udio"]),
      JSON.stringify(["orbital", "memory", "sci-fi", "philosophical"]),
      "Directed by Aria Vance • Sound Design by Synthetic Acoustics", "usr_aria",
      1, 1, 1, 184500, 14200, 2
    ],
    [
      "cnt_velvet", "velvet-horizon", "Velvet Horizon", "Every frame leaves a shadow.",
      "In a rain-drenched coastal metropolis where dreams are licensed by the hour, a synth-noir composer uncovers an unredacted reel that predicts tomorrow's blackouts.",
      "movie", "Romance and Drama", "Mystery", "English", "R", 2026, 6120,
      "/media/posters/velvet-horizon-landscape.svg", "/media/posters/velvet-horizon-portrait.svg", "/media/posters/velvet-horizon-vertical.svg",
      "/media/videos/velvet-horizon.mp4", "/media/videos/velvet-horizon.mp4", "/media/hls/velvet-horizon/master.m3u8",
      makeRenditions("velvet-horizon", "/media/videos/velvet-horizon.mp4"), defaultSubs,
      JSON.stringify(["Veo 2", "Midjourney v7", "ElevenLabs"]),
      JSON.stringify(["noir", "cinema", "drama", "metropolis"]),
      "Directed by Aria Vance", "usr_aria",
      1, 1, 1, 142300, 11840, 1
    ],
    [
      "cnt_monolith", "neon-monolith", "The Glass Monolith", "Silence has an architecture.",
      "When an inexplicable obsidian structure appears in the Atacama Desert, a team of acoustic scientists decodes a frequency that alters human perception of time.",
      "series", "Horror and Thriller", "Science Fiction", "English", "TV-14", 2026, 2700,
      "/media/posters/neon-monolith-landscape.svg", "/media/posters/neon-monolith-portrait.svg", "/media/posters/neon-monolith-vertical.svg",
      "/media/videos/neon-monolith.mp4", "/media/videos/neon-monolith.mp4", "/media/hls/neon-monolith/master.m3u8",
      makeRenditions("neon-monolith", "/media/videos/neon-monolith.mp4"), defaultSubs,
      JSON.stringify(["Kling 2.0", "Runway Gen-4", "Suno"]),
      JSON.stringify(["monolith", "thriller", "series", "desert"]),
      "Created by Kaelen Sato", "usr_kael",
      1, 1, 0, 210400, 19300, 1
    ],
    [
      "cnt_chrono", "chrono-drift", "Chrono Drift", "60 seconds per timeline.",
      "A vertical AI sci-fi anthology following couriers who jump 45 seconds into parallel futures to deliver encrypted memories.",
      "short_series", "Science Fiction", "Action and Adventure", "English", "PG-13", 2026, 95,
      "/media/posters/chrono-drift-landscape.svg", "/media/posters/chrono-drift-portrait.svg", "/media/posters/chrono-drift-vertical.svg",
      "/media/videos/short-chrono-1.mp4", "/media/videos/short-chrono-1.mp4", "",
      JSON.stringify([{ label: "Auto", src: "/media/videos/short-chrono-1.mp4" }]), defaultSubs,
      JSON.stringify(["Runway Gen-4", "Pika 2.0", "ElevenLabs"]),
      JSON.stringify(["shorts", "vertical", "time-travel", "cyberpunk"]),
      "Created by Kaelen Sato", "usr_kael",
      0, 1, 1, 325000, 28900, 1
    ],
    [
      "cnt_glass", "glass-protocol", "Glass Protocol", "Trust no reflection.",
      "An undercover synth-detective infiltrates an AI-run tribunal in 90-second vertical chapters.",
      "short_series", "Horror and Thriller", "Mystery", "English", "TV-14", 2026, 85,
      "/media/posters/glass-protocol-landscape.svg", "/media/posters/glass-protocol-portrait.svg", "/media/posters/glass-protocol-vertical.svg",
      "/media/videos/short-glass-1.mp4", "/media/videos/short-glass-1.mp4", "",
      JSON.stringify([{ label: "Auto", src: "/media/videos/short-glass-1.mp4" }]), defaultSubs,
      JSON.stringify(["Veo 2", "Midjourney v7"]),
      JSON.stringify(["shorts", "thriller", "detective"]),
      "Directed by Aria Vance", "usr_aria",
      0, 1, 0, 198400, 16500, 0
    ],
    [
      "cnt_ash", "ash-and-amber", "Ash & Amber", "Forged in the last winter.",
      "A sweeping AI-rendered historical epic chronicling two cartographers mapping an uncharted volcanic archipelago.",
      "movie", "Action and Adventure", "Romance and Drama", "English", "PG-13", 2026, 6420,
      "/media/posters/ash-and-amber-landscape.svg", "/media/posters/ash-and-amber-portrait.svg", "/media/posters/ash-and-amber-vertical.svg",
      "/media/videos/solaris-echo.mp4", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8",
      makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), defaultSubs,
      JSON.stringify(["Sora", "Flux Pro", "Udio"]),
      JSON.stringify(["epic", "adventure", "expedition"]),
      "Directed by Mira Solis", "usr_mira",
      0, 1, 1, 88200, 7400, 0
    ],
    [
      "cnt_kuro", "kuro-signal", "Kuro Signal", "Frequency zero.",
      "Hand-painted style AI animation set in a vertical Tokyo where rogue satellites broadcast forgotten lullabies.",
      "series", "Animation", "Science Fiction", "Japanese", "PG-13", 2026, 1560,
      "/media/posters/kuro-signal-landscape.svg", "/media/posters/kuro-signal-portrait.svg", "/media/posters/kuro-signal-vertical.svg",
      "/media/videos/neon-monolith.mp4", "/media/videos/neon-monolith.mp4", "/media/hls/neon-monolith/master.m3u8",
      makeRenditions("neon-monolith", "/media/videos/neon-monolith.mp4"), defaultSubs,
      JSON.stringify(["Niji 6", "Kling 2.0", "Suno"]),
      JSON.stringify(["animation", "tokyo", "series"]),
      "Created by Kaelen Sato", "usr_kael",
      0, 1, 1, 154000, 13900, 0
    ],
    [
      "cnt_meridian", "silent-meridian", "Silent Meridian", "Where light refuses to bend.",
      "An intimate portrait of a lighthouse keeper on a rogue ocean planet waiting for a rescue ship that left a century ago.",
      "short_film", "Romance and Drama", "Science Fiction", "English", "PG", 2026, 1140,
      "/media/posters/silent-meridian-landscape.svg", "/media/posters/silent-meridian-portrait.svg", "/media/posters/silent-meridian-vertical.svg",
      "/media/videos/velvet-horizon.mp4", "/media/videos/velvet-horizon.mp4", "/media/hls/velvet-horizon/master.m3u8",
      makeRenditions("velvet-horizon", "/media/videos/velvet-horizon.mp4"), defaultSubs,
      JSON.stringify(["Veo 2", "ElevenLabs"]),
      JSON.stringify(["award-worthy", "short-film", "drama"]),
      "Directed by Mira Solis", "usr_mira",
      0, 0, 1, 76300, 6920, 0
    ],
    [
      "cnt_ember", "ember-orbit", "Ember Orbit", "Burn bright or drift forever.",
      "Salvage pilots race against a collapsing solar flare to recover an ancient AI core.",
      "movie", "Action and Adventure", "Science Fiction", "English", "PG-13", 2025, 5520,
      "/media/posters/ember-orbit-landscape.svg", "/media/posters/ember-orbit-portrait.svg", "/media/posters/ember-orbit-vertical.svg",
      "/media/videos/solaris-echo.mp4", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8",
      makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), defaultSubs,
      JSON.stringify(["Runway Gen-4", "Sora"]),
      JSON.stringify(["space", "action", "pilots"]),
      "Created by Kaelen Sato", "usr_kael",
      0, 1, 0, 112000, 9100, 0
    ],
    [
      "cnt_hollow", "hollow-choir", "Hollow Choir", "Do not answer the second echo.",
      "Sound restorationists uncover a haunting synthetic voice embedded inside 1970s magnetic tape.",
      "movie", "Horror and Thriller", "Mystery", "English", "R", 2026, 5340,
      "/media/posters/hollow-choir-landscape.svg", "/media/posters/hollow-choir-portrait.svg", "/media/posters/hollow-choir-vertical.svg",
      "/media/videos/neon-monolith.mp4", "/media/videos/neon-monolith.mp4", "/media/hls/neon-monolith/master.m3u8",
      makeRenditions("neon-monolith", "/media/videos/neon-monolith.mp4"), defaultSubs,
      JSON.stringify(["Kling 2.0", "ElevenLabs", "Udio"]),
      JSON.stringify(["horror", "audio", "thriller"]),
      "Directed by Aria Vance", "usr_aria",
      0, 0, 0, 94500, 8120, 0
    ],
    [
      "cnt_paper", "paper-satellites", "Paper Satellites", "Letters folded across orbits.",
      "Two strangers separated by interstellar transit exchange AI-illustrated postcards over forty years.",
      "movie", "Romance and Drama", "Animation", "French", "PG", 2026, 4980,
      "/media/posters/paper-satellites-landscape.svg", "/media/posters/paper-satellites-portrait.svg", "/media/posters/paper-satellites-vertical.svg",
      "/media/videos/velvet-horizon.mp4", "/media/videos/velvet-horizon.mp4", "/media/hls/velvet-horizon/master.m3u8",
      makeRenditions("velvet-horizon", "/media/videos/velvet-horizon.mp4"), defaultSubs,
      JSON.stringify(["Midjourney v7", "Runway Gen-4"]),
      JSON.stringify(["romance", "epistolary", "drama"]),
      "Directed by Mira Solis", "usr_mira",
      0, 0, 1, 68900, 7340, 0
    ],
    [
      "cnt_lumen", "lumen-valley", "Lumen Valley", "The forest remembers every colour.",
      "An animated fable about a young lantern-maker restoring light to a bioluminescent valley.",
      "movie", "Animation", "Action and Adventure", "English", "G", 2026, 4680,
      "/media/posters/lumen-valley-landscape.svg", "/media/posters/lumen-valley-portrait.svg", "/media/posters/lumen-valley-vertical.svg",
      "/media/videos/solaris-echo.mp4", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8",
      makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), defaultSubs,
      JSON.stringify(["Niji 6", "Veo 2", "Suno"]),
      JSON.stringify(["animation", "family", "fantasy"]),
      "Created by Kaelen Sato", "usr_kael",
      0, 1, 0, 129400, 10800, 0
    ],
  ];

  for (const item of items) {
    insertContent.run(...item);
  }

  // Episodes for Web Series & Short Web Series
  const insertEp = db.prepare(`
    INSERT INTO episodes (id, content_id, season_number, episode_number, title, description, duration_seconds, thumbnail_url, video_url, hls_url, renditions_json, intro_start, intro_end, views_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // The Glass Monolith (Series)
  insertEp.run("ep_mono_1", "cnt_monolith", 1, 1, "First Resonance", "The expedition arrives at the Atacama perimeter.", 2700, "/media/posters/neon-monolith-landscape.svg", "/media/videos/neon-monolith.mp4", "/media/hls/neon-monolith/master.m3u8", makeRenditions("neon-monolith", "/media/videos/neon-monolith.mp4"), 2, 6, 84000);
  insertEp.run("ep_mono_2", "cnt_monolith", 1, 2, "Refraction", "Acoustic sensors detect a counter-pulse beneath the salt flats.", 2640, "/media/posters/solaris-echo-landscape.svg", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8", makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), 2, 6, 68000);
  insertEp.run("ep_mono_3", "cnt_monolith", 1, 3, "Zero Meridian", "The inner chamber opens at solar noon.", 2880, "/media/posters/velvet-horizon-landscape.svg", "/media/videos/velvet-horizon.mp4", "/media/hls/velvet-horizon/master.m3u8", makeRenditions("velvet-horizon", "/media/videos/velvet-horizon.mp4"), 2, 6, 58400);

  // Kuro Signal (Series)
  insertEp.run("ep_kuro_1", "cnt_kuro", 1, 1, "Static Rain", "A rooftop antenna catches a 1999 broadcast.", 1560, "/media/posters/kuro-signal-landscape.svg", "/media/videos/neon-monolith.mp4", "/media/hls/neon-monolith/master.m3u8", makeRenditions("neon-monolith", "/media/videos/neon-monolith.mp4"), 2, 5, 79000);
  insertEp.run("ep_kuro_2", "cnt_kuro", 1, 2, "Neon Lullaby", "The signal leads deep into Sector 9.", 1620, "/media/posters/ember-orbit-landscape.svg", "/media/videos/solaris-echo.mp4", "/media/hls/solaris-echo/master.m3u8", makeRenditions("solaris-echo", "/media/videos/solaris-echo.mp4"), 2, 5, 75000);

  // Chrono Drift (Short Web Series - 9:16 vertical)
  insertEp.run("ep_chrono_1", "cnt_chrono", 1, 1, "45 Seconds Ahead", "Courier 09 intercepts her own future transmission.", 78, "/media/posters/chrono-drift-vertical.svg", "/media/videos/short-chrono-1.mp4", "", JSON.stringify([{ label: "Auto", src: "/media/videos/short-chrono-1.mp4" }]), null, null, 145000);
  insertEp.run("ep_chrono_2", "cnt_chrono", 1, 2, "Split Neon", "Two timelines collide on the maglev bridge.", 92, "/media/posters/kuro-signal-vertical.svg", "/media/videos/short-chrono-2.mp4", "", JSON.stringify([{ label: "Auto", src: "/media/videos/short-chrono-2.mp4" }]), null, null, 102000);
  insertEp.run("ep_chrono_3", "cnt_chrono", 1, 3, "The Anchor", "Only one memory can survive the jump.", 105, "/media/posters/solaris-echo-vertical.svg", "/media/videos/short-chrono-1.mp4", "", JSON.stringify([{ label: "Auto", src: "/media/videos/short-chrono-1.mp4" }]), null, null, 78000);

  // Glass Protocol (Short Web Series - 9:16 vertical)
  insertEp.run("ep_glass_1", "cnt_glass", 1, 1, "Mirror Test", "Unit 7 fails the empathy calibration.", 82, "/media/posters/glass-protocol-vertical.svg", "/media/videos/short-glass-1.mp4", "", JSON.stringify([{ label: "Auto", src: "/media/videos/short-glass-1.mp4" }]), null, null, 110400);
  insertEp.run("ep_glass_2", "cnt_glass", 1, 2, "Redacted Witness", "The tribunal's archive is wiped in real time.", 88, "/media/posters/velvet-horizon-vertical.svg", "/media/videos/short-glass-2.mp4", "", JSON.stringify([{ label: "Auto", src: "/media/videos/short-glass-2.mp4" }]), null, null, 88000);

  // Seed Comments
  const insertComment = db.prepare(`
    INSERT INTO comments (id, content_id, user_id, parent_id, body, likes_count)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertComment.run("cmt_1", "cnt_solaris", "usr_kael", null, "The lighting transitions in the observatory sequence feel genuinely theatrical. Incredible pacing.", 42);
  insertComment.run("cmt_2", "cnt_solaris", "usr_aria", "cmt_1", "Thank you Kaelen! We spent weeks tuning the synthetic starlight color grade.", 19);
  insertComment.run("cmt_3", "cnt_velvet", "usr_viewer", null, "That score paired with the rain reflections is unforgettable.", 27);
  insertComment.run("cmt_4", "cnt_monolith", "usr_mira", null, "Episode 2's sound design gave me chills.", 31);
  insertComment.run("cmt_5", "cnt_chrono", "usr_viewer", null, "Swipe-left episode flow makes this feel like a pocket cinema.", 54);

  // Seed Watch History & Watchlist for demo viewer
  db.prepare("INSERT INTO watch_history (id, user_id, content_id, progress_seconds, duration_seconds) VALUES (?, ?, ?, ?, ?)").run("wh_1", "usr_viewer", "cnt_solaris", 8.5, 18);
  db.prepare("INSERT INTO watch_history (id, user_id, content_id, progress_seconds, duration_seconds) VALUES (?, ?, ?, ?, ?)").run("wh_2", "usr_viewer", "cnt_velvet", 5.0, 16);
  db.prepare("INSERT INTO watchlist (id, user_id, content_id) VALUES (?, ?, ?)").run("wl_1", "usr_viewer", "cnt_monolith");
  db.prepare("INSERT INTO watchlist (id, user_id, content_id) VALUES (?, ?, ?)").run("wl_2", "usr_viewer", "cnt_kuro");

  // Seed Notification
  db.prepare("INSERT INTO notifications (id, user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?, ?)").run(
    "ntf_1",
    "usr_viewer",
    "new_episode",
    "New Episode: Chrono Drift",
    "Kaelen Sato published Episode 3: The Anchor",
    "/shorts?series=cnt_chrono"
  );

  seeded = true;
}
