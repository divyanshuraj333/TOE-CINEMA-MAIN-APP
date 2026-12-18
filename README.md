# TOE CINEMA

**The Next Frame of Cinema.**

TOE CINEMA is an AI-powered cinema streaming platform where independent creators upload, publish, and showcase AI-generated movies, web series, and vertical 9:16 AI Short Web Series.

---

## Architecture

- **Web Frontend & API**: Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Framer Motion, Lucide Icons, `hls.js`.
- **Database (Local & Production)**:
  - **Local Development**: SQLite (`better-sqlite3` at `./data/toe-cinema.db`) with automatic schema creation and separated demonstration catalog (`is_demo = 1`).
  - **Production Ready**: Full PostgreSQL / Supabase schema with Row-Level Security policies in `supabase/migrations/0001_initial_schema.sql`.
- **Video Streaming**: Real multi-bitrate HLS (`.m3u8` master & rendition playlists for `360p`, `480p`, `720p`, `1080p`, `4K`) generated locally via `ffmpeg` and played with `hls.js` quality switching.
- **Mobile & Desktop**:
  - React Native / Expo companion app scaffold in `mobile/`.
  - Tauri desktop wrapper config in `desktop/tauri.conf.json`.

---

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Generate local demo HLS streams, videos & posters** (already included in `public/media/`, re-runnable anytime):
   ```bash
   node scripts/generate-demo-media.mjs
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build**:
   ```bash
   npm run build && npm start
   ```

---

## Demo Accounts

- **Creator**: `aria@toecinema.ai` / `Creator@2026!`
- **Viewer**: `viewer@toecinema.ai` / `Viewer@2026!`
- **Admin**: `admin@toecinema.ai` / `Admin@2026!`

*(Instant demo sign-in buttons are also available on `/auth`.)*

---

## External Services & Unfinished Integrations

The application runs 100% locally out of the box with SQLite, local file uploads (`public/uploads/`), and local HLS streaming. To connect external cloud services in production, configure `.env.example` into `.env.local`:

1. **Supabase** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`): Apply `supabase/migrations/0001_initial_schema.sql` for managed Postgres & RLS.
2. **Cloudflare Stream / Mux** (`CLOUDFLARE_STREAM_API_TOKEN` or `MUX_TOKEN_ID`): For cloud-scale resumable TUS uploads, global CDN transcoding, and signed playback URLs.
3. **Cloudflare R2** (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`): For object storage of posters and thumbnails.
4. **Google & Apple OAuth** (`GOOGLE_CLIENT_ID`, `APPLE_CLIENT_ID`, etc.): Required to enable social OAuth buttons alongside email/password authentication.
