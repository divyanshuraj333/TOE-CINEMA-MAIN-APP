"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Film,
  Tv,
  Clapperboard,
  Smartphone,
  PlusCircle,
  UploadCloud,
  CheckCircle2,
  ShieldCheck,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { CinemaItem } from "@/types/cinema";

const CONTENT_TYPES = [
  { id: "movie", label: "AI Movie", desc: "Feature-length AI film", icon: Film },
  { id: "series", label: "AI Web Series", desc: "Multi-episode horizontal series", icon: Tv },
  { id: "short_film", label: "AI Short Film", desc: "Standalone short cinema", icon: Clapperboard },
  { id: "short_series", label: "AI Short Web Series", desc: "Vertical 9:16 episodic series", icon: Smartphone },
  { id: "new_episode", label: "New Episode", desc: "Add episode to existing series", icon: PlusCircle },
];

const AI_TOOL_OPTIONS = [
  "Runway Gen-4",
  "Sora",
  "Veo 2",
  "Kling 2.0",
  "Midjourney v7",
  "Niji 6",
  "Flux Pro",
  "Pika 2.0",
  "ElevenLabs",
  "Udio",
  "Suno",
];

export default function UploadPage() {
  const { user, loading } = useAuth();
  const [step, setStep] = useState(1);

  // Step 1
  const [uploadType, setUploadType] = useState("movie");
  const [mySeries, setMySeries] = useState<CinemaItem[]>([]);
  const [parentSeriesId, setParentSeriesId] = useState("");

  // Step 2: Media
  const [videoUrl, setVideoUrl] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [landscapeThumbnail, setLandscapeThumbnail] = useState("");
  const [portraitPoster, setPortraitPoster] = useState("");
  const [verticalCover, setVerticalCover] = useState("");
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadEta, setUploadEta] = useState("");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "paused" | "ready" | "error">("idle");
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const lastFileRef = useRef<File | null>(null);

  // Step 3: Info
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("Science Fiction");
  const [language, setLanguage] = useState("English");
  const [ageRating, setAgeRating] = useState("PG-13");
  const [releaseYear, setReleaseYear] = useState(2026);
  const [tagsInput, setTagsInput] = useState("");
  const [aiTools, setAiTools] = useState<string[]>(["Runway Gen-4"]);
  const [credits, setCredits] = useState("");
  const [seasonNumber, setSeasonNumber] = useState(1);
  const [episodeNumber, setEpisodeNumber] = useState(1);
  const [episodeTitle, setEpisodeTitle] = useState("");

  // Step 4: Declaration
  const [aiDeclared, setAiDeclared] = useState(false);
  const [ownershipConfirmed, setOwnershipConfirmed] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);

  // Step 5: Publish
  const [visibility, setVisibility] = useState("public");
  const [scheduledAt, setScheduledAt] = useState("");
  const [submitForReview, setSubmitForReview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedResult, setPublishedResult] = useState<{ id: string; slug?: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/studio")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        const seriesOnly = (d.items || []).filter(
          (i: CinemaItem) => i.contentType === "series" || i.contentType === "short_series"
        );
        setMySeries(seriesOnly);
        if (seriesOnly[0]) setParentSeriesId(seriesOnly[0].id);
      });
  }, [user]);

  const uploadFileWithProgress = (file: File, kind: "video" | "trailer" | "landscape" | "portrait" | "vertical") => {
    if (kind === "video") {
      lastFileRef.current = file;
      setUploadStatus("uploading");
      setUploadPct(0);
    }

    const startTime = Date.now();
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);

    const xhr = new XMLHttpRequest();
    if (kind === "video") xhrRef.current = xhr;

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable || kind !== "video") return;
      const pct = Math.round((e.loaded / e.total) * 100);
      setUploadPct(pct);
      const elapsedSec = Math.max(0.5, (Date.now() - startTime) / 1000);
      const speed = e.loaded / elapsedSec;
      const remSec = Math.round((e.total - e.loaded) / Math.max(1, speed));
      setUploadEta(remSec > 0 ? `~${remSec}s remaining` : "Finalizing...");
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const res = JSON.parse(xhr.responseText);
        if (kind === "video") {
          setVideoUrl(res.url);
          if (res.thumbnailUrl && !landscapeThumbnail) setLandscapeThumbnail(res.thumbnailUrl);
          setUploadStatus("ready");
          setUploadPct(100);
          setUploadEta("Ready");
        } else if (kind === "trailer") setTrailerUrl(res.url);
        else if (kind === "landscape") setLandscapeThumbnail(res.url);
        else if (kind === "portrait") setPortraitPoster(res.url);
        else if (kind === "vertical") setVerticalCover(res.url);
      } else if (kind === "video") {
        setUploadStatus("error");
      }
    };

    xhr.onerror = () => {
      if (kind === "video") setUploadStatus("error");
    };

    xhr.open("POST", "/api/upload");
    xhr.send(form);
  };

  const handlePublish = async () => {
    setErrorMsg("");
    setPublishing(true);
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadType,
          parentSeriesId,
          videoUrl,
          trailerUrl,
          landscapeThumbnail,
          portraitPoster,
          verticalCover,
          title,
          description,
          genre,
          language,
          ageRating,
          releaseYear,
          tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean),
          aiTools,
          credits,
          seasonNumber,
          episodeNumber,
          episodeTitle,
          aiDeclared,
          ownershipConfirmed,
          consentConfirmed,
          policyAccepted,
          visibility,
          scheduledAt: scheduledAt || null,
          submitForReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to publish");
      } else {
        setPublishedResult(data);
      }
    } catch {
      setErrorMsg("Network error while publishing");
    } finally {
      setPublishing(false);
    }
  };

  if (!loading && !user) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-32 pb-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#F8F8F8]">Creator Publishing Studio</h1>
        <p className="text-sm text-[#A3A3A3] mt-2">
          Sign in to upload AI movies, web series, and vertical short serials.
        </p>
        <Link
          href="/auth?redirect=/upload"
          className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
        >
          Sign In to Upload
        </Link>
      </div>
    );
  }

  if (publishedResult) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-32 pb-20 text-center space-y-5">
        <CheckCircle2 className="w-14 h-14 text-[#F9C74F] mx-auto" />
        <h1 className="font-display font-extrabold text-3xl text-[#F8F8F8]">
          Published to TOE CINEMA
        </h1>
        <p className="text-sm text-[#A3A3A3]">
          Your AI cinematic work has been saved and processed.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {publishedResult.slug && (
            <Link
              href={`/watch/${publishedResult.slug}`}
              className="px-5 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
            >
              View Release
            </Link>
          )}
          <Link
            href="/studio"
            className="px-5 py-2.5 rounded-lg bg-[#141414] border border-white/10 text-[#F8F8F8] text-sm font-medium"
          >
            Open Creator Studio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 pt-24 pb-24">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-[#F9C74F] font-semibold">
          CREATOR PUBLISHING
        </p>
        <h1 className="font-display font-extrabold text-3xl text-[#F8F8F8] mt-1">
          Upload AI Cinema
        </h1>
        <p className="text-xs text-[#A3A3A3] mt-1">
          Publishing as <span className="text-[#F8F8F8] font-medium">{user?.name}</span> (@{user?.username})
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto no-scrollbar">
        {[
          "1. Content Type",
          "2. Media",
          "3. Information",
          "4. AI Declaration",
          "5. Publish",
        ].map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <button
              key={label}
              onClick={() => setStep(num)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                active
                  ? "bg-[#F9C74F] text-[#090909] border-[#F9C74F]"
                  : done
                  ? "bg-[#1B1B1B] text-[#F9C74F] border-[#F9C74F]/30"
                  : "bg-[#141414] text-[#A3A3A3] border-white/[0.08]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-lg bg-[#1B1B1B] border border-[#F9C74F]/40 text-xs text-[#FBE0A0]">
          {errorMsg}
        </div>
      )}

      <div className="p-6 md:p-8 rounded-2xl bg-[#141414] border border-white/[0.08]">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="font-display font-bold text-lg text-[#F8F8F8]">Select Content Type</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CONTENT_TYPES.map((ct) => {
                const Icon = ct.icon;
                const selected = uploadType === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setUploadType(ct.id)}
                    className={`p-4 rounded-xl border text-left flex items-start gap-3.5 transition-all ${
                      selected
                        ? "bg-[#1B1B1B] border-[#F9C74F]"
                        : "bg-[#101010] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <Icon className={`w-5 h-5 mt-0.5 ${selected ? "text-[#F9C74F]" : "text-[#A3A3A3]"}`} />
                    <div>
                      <p className="text-sm font-semibold text-[#F8F8F8]">{ct.label}</p>
                      <p className="text-xs text-[#A3A3A3] mt-0.5">{ct.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {uploadType === "new_episode" && (
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Select Existing Series</label>
                <select
                  value={parentSeriesId}
                  onChange={(e) => setParentSeriesId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
                >
                  {mySeries.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="font-display font-bold text-lg text-[#F8F8F8]">Upload Media</h2>

            {/* Main Video Dropzone */}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) uploadFileWithProgress(f, "video");
              }}
              className="block p-8 rounded-xl border-2 border-dashed border-white/[0.14] hover:border-[#F9C74F]/60 bg-[#101010] text-center cursor-pointer transition-colors"
            >
              <UploadCloud className="w-9 h-9 text-[#F9C74F] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#F8F8F8]">
                Drag & drop your main video, or click to browse
              </p>
              <p className="text-xs text-[#A3A3A3] mt-1">
                Supports MP4, MOV, WebM • Automatic thumbnail & adaptive transcoding
              </p>
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadFileWithProgress(f, "video");
                }}
              />
            </label>

            {uploadStatus !== "idle" && (
              <div className="p-4 rounded-xl bg-[#1B1B1B] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#F8F8F8] font-medium">
                    {uploadStatus === "ready"
                      ? "Upload Complete & Thumbnail Generated"
                      : uploadStatus === "error"
                      ? "Upload Failed"
                      : uploadStatus === "paused"
                      ? "Paused"
                      : `Uploading... ${uploadPct}%`}
                  </span>
                  <span className="text-[#A3A3A3]">{uploadEta}</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#F9C74F] transition-all"
                    style={{ width: `${uploadPct}%` }}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {uploadStatus === "uploading" && (
                    <button
                      type="button"
                      onClick={() => {
                        xhrRef.current?.abort();
                        setUploadStatus("paused");
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
                    >
                      <Pause className="w-3.5 h-3.5" /> Cancel / Pause
                    </button>
                  )}
                  {(uploadStatus === "paused" || uploadStatus === "error") && lastFileRef.current && (
                    <button
                      type="button"
                      onClick={() => lastFileRef.current && uploadFileWithProgress(lastFileRef.current, "video")}
                      className="inline-flex items-center gap-1 text-xs text-[#F9C74F]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retry Upload
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Landscape Thumbnail (16:9)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadFileWithProgress(e.target.files[0], "landscape")}
                  className="text-xs text-[#A3A3A3] file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#1B1B1B] file:text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Portrait Poster (2:3)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadFileWithProgress(e.target.files[0], "portrait")}
                  className="text-xs text-[#A3A3A3] file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#1B1B1B] file:text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Vertical Cover (9:16)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadFileWithProgress(e.target.files[0], "vertical")}
                  className="text-xs text-[#A3A3A3] file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#1B1B1B] file:text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Optional Trailer Video</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => e.target.files?.[0] && uploadFileWithProgress(e.target.files[0], "trailer")}
                  className="text-xs text-[#A3A3A3] file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#1B1B1B] file:text-[#F8F8F8]"
                />
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="px-4 py-2 text-xs text-[#A3A3A3]">
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#F8F8F8]">Movie & Series Information</h2>

            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1.5">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Echoes of Meridian"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1.5">Synopsis / Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the story, world, and vision..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-sm text-[#F8F8F8]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Genre</label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                >
                  <option>Science Fiction</option>
                  <option>Action and Adventure</option>
                  <option>Horror and Thriller</option>
                  <option>Romance and Drama</option>
                  <option>Animation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Age Rating</label>
                <select
                  value={ageRating}
                  onChange={(e) => setAgeRating(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                >
                  <option>G</option>
                  <option>PG</option>
                  <option>PG-13</option>
                  <option>TV-14</option>
                  <option>R</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Year</label>
                <input
                  type="number"
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                />
              </div>
            </div>

            {(uploadType === "series" || uploadType === "short_series" || uploadType === "new_episode") && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-xs text-[#A3A3A3] mb-1.5">Season #</label>
                  <input
                    type="number"
                    min={1}
                    value={seasonNumber}
                    onChange={(e) => setSeasonNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A3A3A3] mb-1.5">Episode #</label>
                  <input
                    type="number"
                    min={1}
                    value={episodeNumber}
                    onChange={(e) => setEpisodeNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A3A3A3] mb-1.5">Episode Title</label>
                  <input
                    type="text"
                    value={episodeTitle}
                    onChange={(e) => setEpisodeTitle(e.target.value)}
                    placeholder="First Resonance"
                    className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-[#A3A3A3] mb-2">AI Tools Used</label>
              <div className="flex flex-wrap gap-2">
                {AI_TOOL_OPTIONS.map((tool) => {
                  const active = aiTools.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() =>
                        setAiTools((prev) =>
                          active ? prev.filter((t) => t !== tool) : [...prev, tool]
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-xs border transition-colors ${
                        active
                          ? "bg-[#F9C74F]/15 border-[#F9C74F] text-[#F9C74F]"
                          : "bg-[#1B1B1B] border-white/[0.08] text-[#A3A3A3]"
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="sci-fi, noir, synthetic"
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1.5">Credits</label>
                <input
                  type="text"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  placeholder="Directed & Rendered by..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-2 text-xs text-[#A3A3A3]">
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-[#F9C74F]">
              <ShieldCheck className="w-5 h-5" />
              <h2 className="font-display font-bold text-lg text-[#F8F8F8]">
                AI Content Declaration
              </h2>
            </div>
            <p className="text-xs text-[#A3A3A3]">
              TOE CINEMA exclusively hosts AI-generated cinematic content. Please confirm the following declarations:
            </p>

            <div className="space-y-3">
              {[
                {
                  checked: aiDeclared,
                  set: setAiDeclared,
                  label: "I declare that this film or series is genuinely created using artificial intelligence.",
                },
                {
                  checked: ownershipConfirmed,
                  set: setOwnershipConfirmed,
                  label: "I confirm ownership or full licensing permission for all uploaded visual and audio material.",
                },
                {
                  checked: consentConfirmed,
                  set: setConsentConfirmed,
                  label: "I confirm explicit consent for any identifiable voices or likenesses used.",
                },
                {
                  checked: policyAccepted,
                  set: setPolicyAccepted,
                  label: "I accept TOE CINEMA community guidelines and moderation policies.",
                },
              ].map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-[#101010] border border-white/[0.08] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="mt-0.5 accent-[#F9C74F]"
                  />
                  <span className="text-xs text-[#F8F8F8] leading-relaxed">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(3)} className="px-4 py-2 text-xs text-[#A3A3A3]">
                Back
              </button>
              <button
                type="button"
                disabled={!aiDeclared || !ownershipConfirmed || !consentConfirmed || !policyAccepted}
                onClick={() => setStep(5)}
                className="px-6 py-2.5 rounded-lg bg-[#F9C74F] text-[#090909] font-semibold text-sm disabled:opacity-40"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="font-display font-bold text-lg text-[#F8F8F8]">Visibility & Publish</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: "public", label: "Public" },
                { id: "unlisted", label: "Unlisted" },
                { id: "private", label: "Private" },
                { id: "draft", label: "Save Draft" },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVisibility(v.id)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold ${
                    visibility === v.id
                      ? "bg-[#F9C74F]/15 border-[#F9C74F] text-[#F9C74F]"
                      : "bg-[#101010] border-white/[0.08] text-[#A3A3A3]"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1.5">
                Schedule Release (optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="px-3.5 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#F8F8F8]">
              <input
                type="checkbox"
                checked={submitForReview}
                onChange={(e) => setSubmitForReview(e.target.checked)}
                className="accent-[#F9C74F]"
              />
              Submit for curatorial review & featured consideration
            </label>

            <div className="flex justify-between pt-3">
              <button type="button" onClick={() => setStep(4)} className="px-4 py-2 text-xs text-[#A3A3A3]">
                Back
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="px-6 py-2.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] font-semibold text-sm disabled:opacity-50"
              >
                {publishing ? "Publishing..." : "Publish Release"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
