"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  Plus,
  Check,
  Heart,
  Share2,
  BadgeCheck,
  Flag,
  MessageSquare,
  Sparkles,
  ThumbsUp,
  Send,
} from "lucide-react";
import type { CinemaItem, CommentItem } from "@/types/cinema";
import { CinemaPlayer } from "@/components/player/CinemaPlayer";
import { ContentRow } from "@/components/home/ContentRow";
import { useAuth } from "@/components/providers/AuthProvider";

interface WatchDetailsClientProps {
  item: CinemaItem;
  similar: CinemaItem[];
  moreFromCreator: CinemaItem[];
  initialAutoPlay?: boolean;
}

function formatDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function WatchDetailsClient({
  item,
  similar,
  moreFromCreator,
  initialAutoPlay = false,
}: WatchDetailsClientProps) {
  const { user, watchlistIds, likedIds, toggleWatchlist, toggleLike } = useAuth();
  const [isPlayingMode, setIsPlayingMode] = useState(initialAutoPlay);
  const [activeEpIndex, setActiveEpIndex] = useState(0);
  const [likesCount, setLikesCount] = useState(item.likesCount);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Copyright infringement");
  const [reportSent, setReportSent] = useState(false);

  const episodes = item.episodes || [];
  const activeEpisode = episodes[activeEpIndex];
  const isSaved = watchlistIds.includes(item.id);
  const isLiked = likedIds.includes(item.id);

  useEffect(() => {
    fetch(`/api/comments?contentId=${item.id}`)
      .then((r) => (r.ok ? r.json() : { comments: [] }))
      .then((d) => setComments(d.comments || []))
      .catch(() => {});

    // Increment view count once
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentId: item.id, episodeId: activeEpisode?.id }),
    }).catch(() => {});
  }, [item.id, activeEpisode?.id]);

  const handleLike = async () => {
    const liked = await toggleLike(item.id);
    setLikesCount((c) => (liked ? c + 1 : Math.max(0, c - 1)));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/auth?redirect=" + encodeURIComponent(window.location.pathname);
      return;
    }
    if (!commentText.trim()) return;

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contentId: item.id,
        parentId: replyTo,
        body: commentText.trim(),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
      setCommentText("");
      setReplyTo(null);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!user) {
      window.location.href = "/auth?redirect=" + encodeURIComponent(window.location.pathname);
      return;
    }
    const res = await fetch("/api/comments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId, contentId: item.id }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/auth?redirect=" + encodeURIComponent(window.location.pathname);
      return;
    }
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "content",
        targetId: item.id,
        reason: reportReason,
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setTimeout(() => {
        setReportOpen(false);
        setReportSent(false);
      }, 1500);
    }
  };

  const playerTitle = activeEpisode
    ? `${item.title} — S${activeEpisode.seasonNumber} E${activeEpisode.episodeNumber}: ${activeEpisode.title}`
    : item.title;

  return (
    <div className="min-h-screen bg-[#090909] pt-16">
      {/* Top Hero / Trailer or Active Player */}
      {isPlayingMode ? (
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-6">
          <CinemaPlayer
            contentId={item.id}
            episodeId={activeEpisode?.id}
            title={playerTitle}
            poster={activeEpisode?.thumbnailUrl || item.landscapeThumbnail}
            hlsUrl={activeEpisode?.hlsUrl || item.hlsUrl}
            videoUrl={activeEpisode?.videoUrl || item.videoUrl}
            renditions={activeEpisode?.renditions?.length ? activeEpisode.renditions : item.renditions}
            subtitles={item.subtitles}
            initialProgress={item.watchProgressSeconds || 0}
            introStart={activeEpisode?.introStart}
            introEnd={activeEpisode?.introEnd}
            hasNextEpisode={episodes.length > 0 && activeEpIndex < episodes.length - 1}
            onNextEpisode={() => {
              if (activeEpIndex < episodes.length - 1) {
                setActiveEpIndex((i) => i + 1);
              }
            }}
            autoPlay
          />
        </div>
      ) : (
        <section className="relative w-full h-[62vh] min-h-[420px] max-h-[680px] overflow-hidden">
          <img
            src={item.landscapeThumbnail}
            alt={item.title}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          {item.trailerUrl && (
            <video
              src={item.trailerUrl}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/40 to-[#090909]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090909] via-[#090909]/60 to-transparent" />
        </section>
      )}

      {/* Details Content */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#F7E2BC] mb-2">
                <span className="px-2 py-0.5 rounded bg-[#F9C74F]/15 border border-[#F9C74F]/30 text-[#F9C74F] uppercase tracking-wider font-semibold">
                  {item.contentType.replace("_", " ")}
                </span>
                <span>{item.genre}</span>
                <span>•</span>
                <span>{item.releaseYear}</span>
                <span>•</span>
                <span>{formatDuration(item.durationSeconds)}</span>
                <span>•</span>
                <span>{item.language}</span>
                <span className="px-1.5 py-0.5 rounded border border-white/20 text-[#F8F8F8]">
                  {item.ageRating}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-3xl md:text-5xl text-[#F8F8F8] tracking-tight">
                {item.title}
              </h1>

              {/* Creator badge */}
              <div className="mt-4 flex items-center gap-3">
                <Link
                  href={`/creator/${item.creatorUsername}`}
                  className="inline-flex items-center gap-2.5 group"
                >
                  <img
                    src={item.creatorAvatar || "/media/posters/solaris-echo-portrait.svg"}
                    alt={item.creatorName}
                    className="w-9 h-9 rounded-full object-cover border border-white/15 group-hover:border-[#F9C74F]"
                  />
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-semibold text-[#F8F8F8] group-hover:text-[#F9C74F] transition-colors">
                        {item.creatorName}
                      </span>
                      {item.creatorVerified && (
                        <BadgeCheck className="w-4 h-4 text-[#F9C74F]" />
                      )}
                    </div>
                    <p className="text-xs text-[#A3A3A3]">@{item.creatorUsername}</p>
                  </div>
                </Link>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setIsPlayingMode(true)}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] active:bg-[#F5BE48] text-[#090909] font-semibold text-sm transition-all active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-[#090909]" />
                <span>
                  {item.watchProgressSeconds && item.watchProgressSeconds > 1
                    ? "Resume Watching"
                    : "Play Movie"}
                </span>
              </button>

              <button
                onClick={() => toggleWatchlist(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors ${
                  isSaved
                    ? "bg-[#F9C74F]/15 border-[#F9C74F]/50 text-[#F9C74F]"
                    : "bg-[#141414] border-white/[0.1] text-[#F8F8F8] hover:border-[#F9C74F]/40"
                }`}
              >
                {isSaved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{isSaved ? "In Watchlist" : "Add to Watchlist"}</span>
              </button>

              <button
                onClick={handleLike}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors ${
                  isLiked
                    ? "bg-[#F9C74F]/15 border-[#F9C74F]/50 text-[#F9C74F]"
                    : "bg-[#141414] border-white/[0.1] text-[#F8F8F8] hover:border-[#F9C74F]/40"
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? "fill-[#F9C74F]" : ""}`} />
                <span>{likesCount.toLocaleString()}</span>
              </button>

              <button
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#141414] border border-white/[0.1] text-[#F8F8F8] hover:border-[#F9C74F]/40 text-sm font-medium transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>{shareCopied ? "Link Copied" : "Share"}</span>
              </button>

              <button
                onClick={() => setReportOpen((v) => !v)}
                aria-label="Report content"
                className="p-3 rounded-lg bg-[#141414] border border-white/[0.1] text-[#A3A3A3] hover:text-[#F8F8F8] transition-colors"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>

            {reportOpen && (
              <form
                onSubmit={handleReport}
                className="p-4 rounded-xl bg-[#141414] border border-white/[0.1] space-y-3 max-w-md"
              >
                <p className="text-sm font-semibold text-[#F8F8F8]">Report Content</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.1] text-sm text-[#F8F8F8]"
                >
                  <option>Copyright infringement</option>
                  <option>Non-AI content violation</option>
                  <option>Unconsented voice or likeness</option>
                  <option>Inappropriate content</option>
                </select>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
                  >
                    {reportSent ? "Report Submitted" : "Submit Report"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 text-xs text-[#A3A3A3]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Description */}
            <p className="text-sm md:text-base text-[#F8F8F8]/90 leading-relaxed">
              {item.description}
            </p>

            {/* Episodes List if Series */}
            {episodes.length > 0 && (
              <div className="pt-4 border-t border-white/[0.08]">
                <h2 className="font-display font-bold text-lg text-[#F8F8F8] mb-4">
                  Episodes ({episodes.length})
                </h2>
                <div className="space-y-2.5">
                  {episodes.map((ep, idx) => {
                    const isCurrent = idx === activeEpIndex && isPlayingMode;
                    return (
                      <button
                        key={ep.id}
                        onClick={() => {
                          setActiveEpIndex(idx);
                          setIsPlayingMode(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`w-full flex items-center gap-4 p-3 rounded-xl border text-left transition-all ${
                          isCurrent
                            ? "bg-[#1B1B1B] border-[#F9C74F]/50"
                            : "bg-[#141414] border-white/[0.06] hover:border-white/[0.18]"
                        }`}
                      >
                        <img
                          src={ep.thumbnailUrl}
                          alt={ep.title}
                          className="w-28 aspect-video rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#F8F8F8] truncate">
                              E{ep.episodeNumber}. {ep.title}
                            </p>
                            <span className="text-xs text-[#A3A3A3] flex-shrink-0">
                              {Math.ceil(ep.durationSeconds / 60)}m
                            </span>
                          </div>
                          <p className="text-xs text-[#A3A3A3] line-clamp-2 mt-1">
                            {ep.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Comments Section */}
            <div className="pt-6 border-t border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-5 h-5 text-[#F9C74F]" />
                <h2 className="font-display font-bold text-lg text-[#F8F8F8]">
                  Comments ({comments.length})
                </h2>
              </div>

              <form onSubmit={handlePostComment} className="flex gap-2.5 mb-6">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={replyTo ? "Write a reply..." : "Share your thoughts on this AI film..."}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#141414] border border-white/[0.08] focus:border-[#F9C74F]/60 outline-none text-sm text-[#F8F8F8] placeholder:text-[#A3A3A3]"
                />
                {replyTo && (
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="px-3 text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] font-semibold text-sm inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Post</span>
                </button>
              </form>

              <div className="space-y-4">
                {comments.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-[#141414] border border-white/[0.06]">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/creator/${c.userUsername}`}
                        className="flex items-center gap-2 text-sm font-semibold text-[#F8F8F8] hover:text-[#F9C74F]"
                      >
                        <span>{c.userName}</span>
                        {c.userVerified && <BadgeCheck className="w-3.5 h-3.5 text-[#F9C74F]" />}
                      </Link>
                      <span className="text-[11px] text-[#A3A3A3]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#F8F8F8]/90">{c.body}</p>
                    <div className="mt-3 flex items-center gap-4 text-xs text-[#A3A3A3]">
                      <button
                        onClick={() => handleLikeComment(c.id)}
                        className="inline-flex items-center gap-1 hover:text-[#F9C74F]"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{c.likesCount}</span>
                      </button>
                      <button
                        onClick={() => setReplyTo(c.id)}
                        className="hover:text-[#F9C74F]"
                      >
                        Reply
                      </button>
                    </div>

                    {c.replies && c.replies.length > 0 && (
                      <div className="mt-3 pl-4 border-l border-white/[0.08] space-y-2.5">
                        {c.replies.map((r) => (
                          <div key={r.id} className="text-sm">
                            <span className="font-semibold text-[#F7E2BC]">{r.userName}</span>{" "}
                            <span className="text-[#F8F8F8]/85">{r.body}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: AI Tools & Credits */}
          <aside className="space-y-6">
            <div className="p-5 rounded-xl bg-[#141414] border border-white/[0.08] space-y-4">
              <div className="flex items-center gap-2 text-[#F9C74F]">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  AI Tools Used
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.aiTools.map((tool) => (
                  <span
                    key={tool}
                    className="px-3 py-1 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs font-medium text-[#F7E2BC]"
                  >
                    {tool}
                  </span>
                ))}
              </div>

              {item.credits && (
                <div className="pt-3 border-t border-white/[0.06]">
                  <p className="text-xs uppercase tracking-wider text-[#A3A3A3] mb-1">Credits</p>
                  <p className="text-xs text-[#F8F8F8]/85 leading-relaxed">{item.credits}</p>
                </div>
              )}

              <div className="pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-[#A3A3A3]">Views</p>
                  <p className="text-[#F8F8F8] font-semibold mt-0.5">
                    {item.viewsCount.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[#A3A3A3]">Origin</p>
                  <p className="text-[#F9C74F] font-semibold mt-0.5">100% AI Cinema</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Similar Movies & More from Creator */}
      <div className="pb-16 space-y-2">
        <ContentRow title="Similar AI Cinema" items={similar} variant="landscape" />
        <ContentRow
          title={`More from ${item.creatorName}`}
          items={moreFromCreator}
          variant="landscape"
        />
      </div>
    </div>
  );
}
