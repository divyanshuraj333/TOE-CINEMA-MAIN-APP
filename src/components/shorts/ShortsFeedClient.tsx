"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  ListVideo,
  BadgeCheck,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CinemaItem, CommentItem } from "@/types/cinema";
import { useAuth } from "@/components/providers/AuthProvider";

interface ShortsFeedClientProps {
  seriesList: CinemaItem[];
  initialSeriesId?: string;
}

export function ShortsFeedClient({ seriesList, initialSeriesId }: ShortsFeedClientProps) {
  const { user, watchlistIds, likedIds, toggleWatchlist, toggleLike } = useAuth();

  const initialIdx = initialSeriesId
    ? Math.max(0, seriesList.findIndex((s) => s.id === initialSeriesId))
    : 0;

  const [seriesIndex, setSeriesIndex] = useState(initialIdx);
  const [episodeIndex, setEpisodeIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [episodeSheetOpen, setEpisodeSheetOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const currentSeries = seriesList[seriesIndex];
  const episodes = currentSeries?.episodes || [];
  const currentEpisode = episodes[episodeIndex] || episodes[0];
  const nextEpisode = episodes[episodeIndex + 1];

  const switchSeries = useCallback(
    (delta: number) => {
      setSeriesIndex((prev) => {
        const next = (prev + delta + seriesList.length) % seriesList.length;
        return next;
      });
      setEpisodeIndex(0);
      setDescExpanded(false);
      setProgress(0);
    },
    [seriesList.length]
  );

  const switchEpisode = useCallback(
    (delta: number) => {
      if (!episodes.length) return;
      setEpisodeIndex((prev) => {
        const next = prev + delta;
        if (next < 0) return 0;
        if (next >= episodes.length) return episodes.length - 1;
        return next;
      });
      setProgress(0);
    },
    [episodes.length]
  );

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        switchSeries(-1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        switchSeries(1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        switchEpisode(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        switchEpisode(-1);
      } else if (e.key === " ") {
        e.preventDefault();
        if (videoRef.current) {
          if (videoRef.current.paused) {
            videoRef.current.play().catch(() => {});
            setPaused(false);
          } else {
            videoRef.current.pause();
            setPaused(true);
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchSeries, switchEpisode]);

  // Load comments when drawer opens
  useEffect(() => {
    if (!commentsOpen || !currentSeries) return;
    fetch(`/api/comments?contentId=${currentSeries.id}`)
      .then((r) => (r.ok ? r.json() : { comments: [] }))
      .then((d) => setComments(d.comments || []))
      .catch(() => {});
  }, [commentsOpen, currentSeries]);

  if (!currentSeries || !currentEpisode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090909] text-[#A3A3A3]">
        No AI Short Web Series available yet.
      </div>
    );
  }

  const isSaved = watchlistIds.includes(currentSeries.id);
  const isLiked = likedIds.includes(currentSeries.id);
  const isFollowing = followingMap[currentSeries.creatorId] || false;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) switchSeries(1); // Swipe up -> next series
      else switchSeries(-1); // Swipe down -> prev series
    } else if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) switchEpisode(1); // Swipe left -> next episode
      else switchEpisode(-1); // Swipe right -> prev episode
    }
  };

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      // Double tap to like
      lastTapRef.current = 0;
      if (!isLiked) toggleLike(currentSeries.id);
      setDoubleTapHeart(true);
      setTimeout(() => setDoubleTapHeart(false), 750);
      return;
    }
    lastTapRef.current = now;

    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPaused(false);
      } else {
        videoRef.current.pause();
        setPaused(true);
      }
    }
  };

  const handleFollow = async () => {
    if (!user) {
      window.location.href = "/auth?redirect=/shorts";
      return;
    }
    const res = await fetch("/api/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorId: currentSeries.creatorId }),
    });
    if (res.ok) {
      const data = await res.json();
      setFollowingMap((prev) => ({ ...prev, [currentSeries.creatorId]: data.following }));
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/auth?redirect=/shorts";
      return;
    }
    if (!commentBody.trim()) return;
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentId: currentSeries.id, body: commentBody.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
      setCommentBody("");
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#090909] flex items-center justify-center overflow-hidden md:pt-16">
      {/* Subtle blurred surrounding background on desktop */}
      <div
        className="hidden md:block absolute inset-0 opacity-25 blur-3xl scale-110 pointer-events-none"
        style={{
          backgroundImage: `url(${currentSeries.verticalCover})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="hidden md:block absolute inset-0 bg-[#090909]/70 pointer-events-none" />

      {/* Desktop Series / Episode Navigation Hints */}
      <div className="hidden md:flex flex-col gap-2 absolute left-8 top-1/2 -translate-y-1/2 z-20">
        <button
          onClick={() => switchSeries(-1)}
          aria-label="Previous series"
          className="p-2.5 rounded-full bg-[#141414]/90 border border-white/10 text-[#F8F8F8] hover:border-[#F9C74F]"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          onClick={() => switchSeries(1)}
          aria-label="Next series"
          className="p-2.5 rounded-full bg-[#141414]/90 border border-white/10 text-[#F8F8F8] hover:border-[#F9C74F]"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Main 9:16 Vertical Video Container */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-[calc(100vh-4rem)] md:h-[84vh] md:w-auto md:aspect-[9/16] bg-[#101010] md:rounded-2xl overflow-hidden md:border md:border-white/[0.1] shadow-2xl z-10"
      >
        <video
          ref={videoRef}
          key={currentEpisode.id}
          src={currentEpisode.videoUrl}
          poster={currentEpisode.thumbnailUrl}
          autoPlay
          muted={muted}
          playsInline
          onClick={handleTap}
          onTimeUpdate={() => {
            const v = videoRef.current;
            if (v && v.duration) {
              setProgress((v.currentTime / v.duration) * 100);
            }
          }}
          onEnded={() => {
            if (episodeIndex < episodes.length - 1) {
              switchEpisode(1);
            } else {
              switchSeries(1);
            }
          }}
          className="w-full h-full object-cover cursor-pointer"
        />

        {/* Preload next episode */}
        {nextEpisode && <link rel="preload" as="video" href={nextEpisode.videoUrl} />}

        {/* Top Bar inside Short */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between z-20 pointer-events-none">
          <div className="px-2.5 py-1 rounded-full bg-[#090909]/65 backdrop-blur-sm border border-white/10 text-[11px] font-medium text-[#F7E2BC]">
            Ep {currentEpisode.episodeNumber} / {episodes.length}
          </div>
          <button
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute" : "Mute"}
            className="pointer-events-auto p-2 rounded-full bg-[#090909]/65 backdrop-blur-sm border border-white/10 text-[#F8F8F8]"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F9C74F]" />}
          </button>
        </div>

        {/* Desktop Episode Left/Right Switchers */}
        {episodes.length > 1 && (
          <>
            {episodeIndex > 0 && (
              <button
                onClick={() => switchEpisode(-1)}
                aria-label="Previous episode"
                className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-[#090909]/60 text-white/80 hover:text-[#F9C74F]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {episodeIndex < episodes.length - 1 && (
              <button
                onClick={() => switchEpisode(1)}
                aria-label="Next episode"
                className="hidden md:flex absolute right-14 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-[#090909]/60 text-white/80 hover:text-[#F9C74F]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </>
        )}

        {/* Pause Indicator */}
        {paused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="w-14 h-14 rounded-full bg-[#090909]/75 flex items-center justify-center text-[#F9C74F]">
              <Play className="w-6 h-6 fill-[#F9C74F] ml-0.5" />
            </div>
          </div>
        )}

        {/* Double-Tap Heart Animation */}
        <AnimatePresence>
          {doubleTapHeart && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.25, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
            >
              <Heart className="w-20 h-20 text-[#F9C74F] fill-[#F9C74F] drop-shadow-2xl" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Gradient */}
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#090909] via-[#090909]/70 to-transparent pointer-events-none z-10" />

        {/* Right Side Actions */}
        <div className="absolute right-3 bottom-16 z-20 flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-1">
            <Link href={`/creator/${currentSeries.creatorUsername}`}>
              <img
                src={currentSeries.creatorAvatar || "/media/posters/kuro-signal-portrait.svg"}
                alt={currentSeries.creatorName}
                className="w-10 h-10 rounded-full object-cover border-2 border-[#F9C74F]"
              />
            </Link>
            <button
              onClick={handleFollow}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                isFollowing
                  ? "bg-[#1B1B1B] text-[#F8F8F8]"
                  : "bg-[#F9C74F] text-[#090909]"
              }`}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          </div>

          <button
            onClick={() => toggleLike(currentSeries.id)}
            aria-label="Like series"
            className="flex flex-col items-center gap-0.5 text-xs text-[#F8F8F8]"
          >
            <Heart className={`w-6 h-6 ${isLiked ? "text-[#F9C74F] fill-[#F9C74F]" : ""}`} />
            <span className="text-[11px]">{currentSeries.likesCount}</span>
          </button>

          <button
            onClick={() => setCommentsOpen(true)}
            aria-label="Comments"
            className="flex flex-col items-center gap-0.5 text-xs text-[#F8F8F8]"
          >
            <MessageCircle className="w-6 h-6" />
            <span className="text-[11px]">{currentSeries.commentsCount}</span>
          </button>

          <button
            onClick={() => toggleWatchlist(currentSeries.id)}
            aria-label="Save series"
            className="flex flex-col items-center gap-0.5 text-xs text-[#F8F8F8]"
          >
            <Bookmark className={`w-6 h-6 ${isSaved ? "text-[#F9C74F] fill-[#F9C74F]" : ""}`} />
            <span className="text-[11px]">{isSaved ? "Saved" : "Save"}</span>
          </button>

          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              setShareToast(true);
              setTimeout(() => setShareToast(false), 1800);
            }}
            aria-label="Share"
            className="flex flex-col items-center gap-0.5 text-xs text-[#F8F8F8]"
          >
            <Share2 className="w-6 h-6" />
            <span className="text-[11px]">{shareToast ? "Copied" : "Share"}</span>
          </button>

          <button
            onClick={() => setEpisodeSheetOpen(true)}
            aria-label="Episode List"
            className="flex flex-col items-center gap-0.5 text-xs text-[#F9C74F]"
          >
            <ListVideo className="w-6 h-6" />
            <span className="text-[11px]">Episodes</span>
          </button>
        </div>

        {/* Bottom Information */}
        <div className="absolute left-3.5 right-16 bottom-4 z-20 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/creator/${currentSeries.creatorUsername}`}
              className="text-xs font-semibold text-[#F7E2BC] hover:underline"
            >
              @{currentSeries.creatorUsername}
            </Link>
            {currentSeries.creatorVerified && (
              <BadgeCheck className="w-3.5 h-3.5 text-[#F9C74F]" />
            )}
          </div>

          <h2 className="font-display font-bold text-base text-[#F8F8F8] leading-snug">
            {currentSeries.title} •{" "}
            <span className="text-[#F9C74F]">
              E{currentEpisode.episodeNumber}: {currentEpisode.title}
            </span>
          </h2>

          <p
            onClick={() => setDescExpanded((v) => !v)}
            className={`text-xs text-[#A3A3A3] cursor-pointer ${
              descExpanded ? "" : "line-clamp-1"
            }`}
          >
            {currentEpisode.description || currentSeries.description}
          </p>

          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={() => setEpisodeSheetOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
            >
              Watch Full Series
            </button>
            <span className="text-[10px] text-[#A3A3A3] hidden sm:inline">
              Swipe ↑↓ Series • ←→ Episode
            </span>
          </div>
        </div>

        {/* Minimal Non-Draggable Yellow Progress Indicator */}
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15 z-30 pointer-events-none">
          <div
            className="h-full bg-[#F9C74F] transition-[width] duration-150"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>

        {/* Episode Selection Animated Bottom Sheet */}
        <AnimatePresence>
          {episodeSheetOpen && (
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="absolute inset-x-0 bottom-0 max-h-[75%] bg-[#141414] border-t border-white/[0.1] rounded-t-2xl z-40 flex flex-col"
            >
              <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={currentSeries.verticalCover}
                    alt={currentSeries.title}
                    className="w-10 h-14 rounded object-cover"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-[#F8F8F8]">{currentSeries.title}</h3>
                    <p className="text-xs text-[#A3A3A3]">{episodes.length} Episodes</p>
                  </div>
                </div>
                <button
                  onClick={() => setEpisodeSheetOpen(false)}
                  aria-label="Close episodes"
                  className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#F8F8F8]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-2.5">
                {episodes.map((ep, idx) => {
                  const selected = idx === episodeIndex;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => {
                        setEpisodeIndex(idx);
                        setEpisodeSheetOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? "bg-[#1B1B1B] border-[#F9C74F]/60"
                          : "bg-[#101010] border-white/[0.06] hover:border-white/[0.16]"
                      }`}
                    >
                      <img
                        src={ep.thumbnailUrl}
                        alt={ep.title}
                        className="w-12 h-16 rounded object-cover flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#F8F8F8] truncate">
                          Ep {ep.episodeNumber}. {ep.title}
                        </p>
                        <p className="text-[11px] text-[#A3A3A3] line-clamp-1 mt-0.5">
                          {ep.description}
                        </p>
                        <span className="text-[10px] text-[#F9C74F] mt-1 inline-block">
                          {ep.durationSeconds}s {selected ? "• Playing" : ""}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Comments Bottom Sheet */}
        <AnimatePresence>
          {commentsOpen && (
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="absolute inset-x-0 bottom-0 max-h-[70%] bg-[#141414] border-t border-white/[0.1] rounded-t-2xl z-40 flex flex-col"
            >
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                <span className="text-sm font-bold text-[#F8F8F8]">Comments</span>
                <button
                  onClick={() => setCommentsOpen(false)}
                  className="p-1 text-[#A3A3A3] hover:text-[#F8F8F8]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3 flex-1">
                {comments.length === 0 ? (
                  <p className="text-xs text-[#A3A3A3] text-center py-6">
                    Be the first to comment on this series.
                  </p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="text-xs space-y-0.5">
                      <span className="font-semibold text-[#F7E2BC]">{c.userName}</span>
                      <p className="text-[#F8F8F8]/90">{c.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostComment} className="p-3 border-t border-white/[0.08] flex gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#1B1B1B] border border-white/[0.08] text-xs text-[#F8F8F8] outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
                >
                  Post
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
