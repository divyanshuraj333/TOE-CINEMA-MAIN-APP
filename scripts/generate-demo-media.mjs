import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const MEDIA_DIR = path.join(process.cwd(), "public", "media");
const VIDEOS_DIR = path.join(MEDIA_DIR, "videos");
const HLS_DIR = path.join(MEDIA_DIR, "hls");
const SUBS_DIR = path.join(MEDIA_DIR, "subtitles");
const POSTERS_DIR = path.join(MEDIA_DIR, "posters");

for (const dir of [VIDEOS_DIR, HLS_DIR, SUBS_DIR, POSTERS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

// Generate 3 distinct 16:9 cinematic demo videos + HLS multi-bitrate renditions
const landscapeFilms = [
  { id: "solaris-echo", color: "0x121824", accent: "0xF9C74F", freq: 110, duration: 18 },
  { id: "velvet-horizon", color: "0x1A1218", accent: "0xE07A5F", freq: 146, duration: 16 },
  { id: "neon-monolith", color: "0x0E1A18", accent: "0x81B29A", freq: 130, duration: 16 },
];

for (const film of landscapeFilms) {
  const mp4Path = path.join(VIDEOS_DIR, `${film.id}.mp4`);
  if (!fs.existsSync(mp4Path)) {
    // Generate atmospheric procedural visual + ambient sine tone
    execSync(
      `ffmpeg -y -f lavfi -i "color=c=${film.color}:s=1280x720:d=${film.duration}:r=24,format=yuv420p,geq=lum='clip(lum(X,Y)+18*sin(X/60+T*2)*cos(Y/60-T),0,255)':cb='cb(X,Y)':cr='cr(X,Y)'" -f lavfi -i "sine=frequency=${film.freq}:duration=${film.duration},volume=0.08" -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac -shortest "${mp4Path}"`,
      { stdio: "ignore" }
    );
  }

  const filmHlsDir = path.join(HLS_DIR, film.id);
  const masterPath = path.join(filmHlsDir, "master.m3u8");
  if (!fs.existsSync(masterPath)) {
    fs.mkdirSync(filmHlsDir, { recursive: true });
    const renditions = [
      { name: "360p", scale: "640:360", bitrate: "600k", bw: 650000, res: "640x360" },
      { name: "480p", scale: "854:480", bitrate: "1000k", bw: 1100000, res: "854x480" },
      { name: "720p", scale: "1280:720", bitrate: "2200k", bw: 2400000, res: "1280x720" },
      { name: "1080p", scale: "1920:1080", bitrate: "4200k", bw: 4500000, res: "1920x1080" },
    ];

    let masterContent = "#EXTM3U\n#EXT-X-VERSION:3\n";
    for (const r of renditions) {
      const rDir = path.join(filmHlsDir, r.name);
      fs.mkdirSync(rDir, { recursive: true });
      execSync(
        `ffmpeg -y -i "${mp4Path}" -vf "scale=${r.scale}" -c:v libx264 -preset ultrafast -b:v ${r.bitrate} -c:a aac -hls_time 4 -hls_playlist_type vod -hls_segment_filename "${path.join(rDir, "seg_%03d.ts")}" "${path.join(rDir, "index.m3u8")}"`,
        { stdio: "ignore" }
      );
      masterContent += `#EXT-X-STREAM-INF:BANDWIDTH=${r.bw},RESOLUTION=${r.res},NAME="${r.name}"\n${r.name}/index.m3u8\n`;
    }
    fs.writeFileSync(masterPath, masterContent, "utf8");
  }
}

// Generate 3 vertical 9:16 AI Short Web Series episodes
const verticalShorts = [
  { id: "short-chrono-1", color: "0x14141C", freq: 164, duration: 14 },
  { id: "short-chrono-2", color: "0x1C1414", freq: 196, duration: 14 },
  { id: "short-glass-1", color: "0x10181C", freq: 220, duration: 14 },
  { id: "short-glass-2", color: "0x181610", freq: 174, duration: 14 },
];

for (const s of verticalShorts) {
  const mp4Path = path.join(VIDEOS_DIR, `${s.id}.mp4`);
  if (!fs.existsSync(mp4Path)) {
    execSync(
      `ffmpeg -y -f lavfi -i "color=c=${s.color}:s=540x960:d=${s.duration}:r=24,format=yuv420p,geq=lum='clip(lum(X,Y)+22*sin(Y/50+T*2.5)*cos(X/50),0,255)':cb='cb(X,Y)':cr='cr(X,Y)'" -f lavfi -i "sine=frequency=${s.freq}:duration=${s.duration},volume=0.07" -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac -shortest "${mp4Path}"`,
      { stdio: "ignore" }
    );
  }
}

// Generate WebVTT subtitle files
const enVtt = `WEBVTT

00:00:00.500 --> 00:00:04.500
In the quiet between frames, the machine remembers what we forgot.

00:00:05.000 --> 00:00:09.500
Every horizon is rendered from memory and light.

00:00:10.000 --> 00:00:15.000
TOE CINEMA — The Next Frame of Cinema.
`;

const esVtt = `WEBVTT

00:00:00.500 --> 00:00:04.500
En el silencio entre fotogramas, la máquina recuerda lo que olvidamos.

00:00:05.000 --> 00:00:09.500
Cada horizonte se dibuja con memoria y luz.

00:00:10.000 --> 00:00:15.000
TOE CINEMA — El próximo fotograma del cine.
`;

fs.writeFileSync(path.join(SUBS_DIR, "demo-en.vtt"), enVtt, "utf8");
fs.writeFileSync(path.join(SUBS_DIR, "demo-es.vtt"), esVtt, "utf8");

// Generate bespoke cinematic SVG artwork posters (rich original film palettes)
const artworks = [
  { slug: "solaris-echo", title: "SOLARIS ECHO", sub: "A.I. SCI-FI FEATURE", c1: "#0B1628", c2: "#1C3B57", accent: "#E9B44C", motif: "orb" },
  { slug: "velvet-horizon", title: "VELVET HORIZON", sub: "NEO-NOIR DRAMA", c1: "#1D0E14", c2: "#4A1C24", accent: "#F2A65A", motif: "horizon" },
  { slug: "neon-monolith", title: "THE GLASS MONOLITH", sub: "SPECULATIVE THRILLER", c1: "#0B1917", c2: "#193D38", accent: "#98C1D9", motif: "monolith" },
  { slug: "chrono-drift", title: "CHRONO DRIFT", sub: "VERTICAL SHORT SERIES", c1: "#121024", c2: "#29235C", accent: "#F9C74F", motif: "rings" },
  { slug: "ash-and-amber", title: "ASH & AMBER", sub: "HISTORICAL EPIC", c1: "#1E140B", c2: "#4E3219", accent: "#F4A261", motif: "horizon" },
  { slug: "kuro-signal", title: "KURO SIGNAL", sub: "CYBERPUNK ANIMATION", c1: "#0B1118", c2: "#1A2B3C", accent: "#E76F51", motif: "monolith" },
  { slug: "silent-meridian", title: "SILENT MERIDIAN", sub: "AWARD-WORTHY FILM", c1: "#111612", c2: "#273A2B", accent: "#E9C46A", motif: "orb" },
  { slug: "glass-protocol", title: "GLASS PROTOCOL", sub: "SHORT WEB SERIES", c1: "#0F171E", c2: "#203444", accent: "#FBE0A0", motif: "rings" },
  { slug: "ember-orbit", title: "EMBER ORBIT", sub: "ACTION & ADVENTURE", c1: "#1C100C", c2: "#472017", accent: "#F8C76B", motif: "orb" },
  { slug: "hollow-choir", title: "HOLLOW CHOIR", sub: "HORROR & THRILLER", c1: "#0C0E12", c2: "#1F242D", accent: "#D4A373", motif: "monolith" },
  { slug: "paper-satellites", title: "PAPER SATELLITES", sub: "ROMANCE & DRAMA", c1: "#18131A", c2: "#3B2838", accent: "#F7E2BC", motif: "horizon" },
  { slug: "lumen-valley", title: "LUMEN VALLEY", sub: "ANIMATION", c1: "#0D1A18", c2: "#1F443E", accent: "#F9C74F", motif: "rings" },
];

function buildSvg(w, h, art) {
  const cx = w / 2;
  const cy = h * 0.44;
  let shape = "";
  if (art.motif === "orb") {
    shape = `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.24}" fill="url(#glow)" opacity="0.9"/>
             <circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.19}" fill="none" stroke="${art.accent}" stroke-width="1.5" opacity="0.5"/>`;
  } else if (art.motif === "monolith") {
    const mw = w * 0.16;
    const mh = h * 0.42;
    shape = `<rect x="${cx - mw / 2}" y="${cy - mh / 2}" width="${mw}" height="${mh}" fill="#050507" stroke="${art.accent}" stroke-width="1.5" opacity="0.85"/>`;
  } else if (art.motif === "rings") {
    shape = `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.25}" fill="none" stroke="${art.accent}" stroke-width="1.5" opacity="0.45"/>
             <circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.17}" fill="none" stroke="${art.accent}" stroke-width="2" opacity="0.7"/>
             <circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) * 0.08}" fill="${art.accent}" opacity="0.85"/>`;
  } else {
    shape = `<ellipse cx="${cx}" cy="${h * 0.56}" rx="${w * 0.45}" ry="${h * 0.08}" fill="url(#glow)" opacity="0.75"/>
             <line x1="0" y1="${h * 0.56}" x2="${w}" y2="${h * 0.56}" stroke="${art.accent}" stroke-width="1.5" opacity="0.55"/>`;
  }

  const fontSize = Math.round(w * 0.065);
  const subSize = Math.round(w * 0.022);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${art.c1}"/>
      <stop offset="100%" stop-color="${art.c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${art.accent}" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="${art.accent}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${art.c1}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#090909" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#090909" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  ${shape}
  <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  <text x="${cx}" y="${h * 0.78}" text-anchor="middle" fill="#F8F8F8" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="${fontSize}" letter-spacing="4">${art.title}</text>
  <text x="${cx}" y="${h * 0.85}" text-anchor="middle" fill="${art.accent}" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="${subSize}" letter-spacing="5">${art.sub}</text>
</svg>`;
}

for (const art of artworks) {
  fs.writeFileSync(path.join(POSTERS_DIR, `${art.slug}-landscape.svg`), buildSvg(1280, 720, art), "utf8");
  fs.writeFileSync(path.join(POSTERS_DIR, `${art.slug}-portrait.svg`), buildSvg(600, 900, art), "utf8");
  fs.writeFileSync(path.join(POSTERS_DIR, `${art.slug}-vertical.svg`), buildSvg(540, 960, art), "utf8");
}

console.log("Demo media, HLS streams, subtitles, and posters generated successfully.");
