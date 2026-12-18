"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  Subtitles,
  SkipForward,
  FastForward,
} from "lucide-react";
import type { SubtitleTrack, VideoRendition } from "@/types/cinema";

interface CinemaPlayerProps {
  contentId: string;
  episodeId?: string;
  title: string;
  poster: string;
  hlsUrl?: string;
  videoUrl: string;
  renditions?: VideoRendition[];
  subtitles?: SubtitleTrack[];
  initialProgress?: number;
  introStart?: number;
  introEnd?: number;
  hasNextEpisode?: boolean;
  onNextEpisode?: () => void;
  autoPlay?: boolean;
}

function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function CinemaPlayer({
  contentId,
  episodeId,
  title,
  poster,
  hlsUrl,
  videoUrl,
  renditions = [],
  subtitles = [],
  initialProgress = 0,
  introStart,
  introEnd,
  hasNextEpisode = false,
  onNextEpisode,
  autoPlay = false,
}: CinemaPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapRef = useRef<{ time: number; side: "left" | "right" } | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialProgress);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [activeQuality, setActiveQuality] = useState<string>("Auto");
  const [activeSubLang, setActiveSubLang] = useState<string>("off");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [subsOpen, setSubsOpen] = useState(false);
  const [seekToast, setSeekToast] = useState<string | null>(null);
  const [autoplayCountdown, setAutoplayCountdown] = useState<number | null>(null);

  // Save watch progress to backend
  const syncProgress = useCallback(
    async (pos: number, dur: number) => {
      if (!dur || pos <= 0) return;
      try {
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contentId,
            episodeId,
            progressSeconds: pos,
            durationSeconds: dur,
          }),
        });
      } catch {
        // Ignore network errors during background sync
      }
    },
    [contentId, episodeId]
  );

  // Initialize HLS or MP4 playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const sourceHls = hlsUrl || renditions.find((r) => r.label === "Auto")?.src;

    if (sourceHls && sourceHls.endsWith(".m3u8") && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, startLevel: -1 });
      hls.loadSource(sourceHls);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (initialProgress > 1) {
          video.currentTime = initialProgress;
        }
        if (autoPlay) {
          video.play().catch(() => {});
        }
      });
      hlsRef.current = hls;
    } else if (sourceHls && sourceHls.endsWith(".m3u8") && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = sourceHls;
      if (initialProgress > 1) video.currentTime = initialProgress;
      if (autoPlay) video.play().catch(() => {});
    } else {
      video.src = videoUrl;
      if (initialProgress > 1) video.currentTime = initialProgress;
      if (autoPlay) video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [hlsUrl, videoUrl, initialProgress, autoPlay]);

  // Quality switching
  const handleQualityChange = (label: string) => {
    setActiveQuality(label);
    setSettingsOpen(false);
    const video = videoRef.current;
    if (!video) return;

    const hls = hlsRef.current;
    if (hls && hls.levels.length > 0) {
      if (label === "Auto") {
        hls.currentLevel = -1;
        return;
      }
      const targetHeight = label === "4K" ? 2160 : parseInt(label.replace("p", ""), 10);
      const levelIndex = hls.levels.findIndex((l) => l.height === targetHeight);
      if (levelIndex !== -1) {
        hls.currentLevel = levelIndex;
        return;
      }
    }

    // Fallback to direct rendition URL switch if not in HLS levels (e.g. 4K MP4)
    const rendition = renditions.find((r) => r.label === label);
    if (rendition && rendition.src) {
      const savedTime = video.currentTime;
      const wasPlaying = !video.paused;
      if (rendition.src.endsWith(".m3u8") && Hls.isSupported()) {
        if (hlsRef.current) hlsRef.current.destroy();
        const nextHls = new Hls();
        nextHls.loadSource(rendition.src);
        nextHls.attachMedia(video);
        nextHls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.currentTime = savedTime;
          if (wasPlaying) video.play().catch(() => {});
        });
        hlsRef.current = nextHls;
      } else {
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
        video.src = rendition.src;
        video.currentTime = savedTime;
        if (wasPlaying) video.play().catch(() => {});
      }
    }
  };

  // Auto-hide controls after 3s of inactivity
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
        setSettingsOpen(false);
        setSubsOpen(false);
      }
    }, 3000);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
    resetHideTimer();
  }, [resetHideTimer]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
      setSeekToast(delta > 0 ? `+${delta}s` : `${delta}s`);
      setTimeout(() => setSeekToast(null), 700);
      resetHideTimer();
    },
    [resetHideTimer]
  );

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, []);

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await v.requestPictureInPicture();
      }
    } catch {
      // Ignore if PiP unsupported
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "arrowleft":
        case "j":
          e.preventDefault();
          seekBy(-10);
          break;
        case "arrowright":
        case "l":
          e.preventDefault();
          seekBy(10);
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.muted = !videoRef.current.muted;
            setMuted(videoRef.current.muted);
          }
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, toggleFullscreen]);

  // Periodic watch history sync every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const v = videoRef.current;
      if (v && !v.paused && v.duration > 0) {
        syncProgress(v.currentTime, v.duration);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [syncProgress]);

  // Autoplay next episode countdown
  useEffect(() => {
    if (autoplayCountdown === null) return;
    if (autoplayCountdown <= 0) {
      setAutoplayCountdown(null);
      onNextEpisode?.();
      return;
    }
    const t = setTimeout(() => setAutoplayCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [autoplayCountdown, onNextEpisode]);

  // Subtitle track switching
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    for (let i = 0; i < v.textTracks.length; i++) {
      v.textTracks[i].mode = v.textTracks[i].language === activeSubLang ? "showing" : "disabled";
    }
  }, [activeSubLang]);

  const handleVideoTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const side: "left" | "right" = x < rect.width / 2 ? "left" : "right";
    const now = Date.now();

    if (lastTapRef.current && now - lastTapRef.current.time < 280 && lastTapRef.current.side === side) {
      seekBy(side === "right" ? 10 : -10);
      lastTapRef.current = null;
      return;
    }
    lastTapRef.current = { time: now, side };
    togglePlay();
  };

  const showSkipIntro =
    introStart !== undefined &&
    introEnd !== undefined &&
    currentTime >= introStart &&
    currentTime <= introEnd;

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      className="relative w-full aspect-video bg-[#090909] rounded-xl overflow-hidden border border-white/[0.08] select-none group"
    >
      <video
        ref={videoRef}
        poster={poster}
        playsInline
        crossOrigin="anonymous"
        onPlay={() => {
          setPlaying(true);
          setAutoplayCountdown(null);
        }}
        onPause={() => {
          setPlaying(false);
          if (videoRef.current) {
            syncProgress(videoRef.current.currentTime, videoRef.current.duration);
          }
        }}
        onTimeUpdate={() => {
          const v = videoRef.current;
          if (!v) return;
          setCurrentTime(v.currentTime);
          if (v.buffered.length > 0 && v.duration > 0) {
            setBufferedPct((v.buffered.end(v.buffered.length - 1) / v.duration) * 100);
          }
        }}
        onLoadedMetadata={() => {
          if (videoRef.current) setDuration(videoRef.current.duration);
        }}
        onEnded={() => {
          setPlaying(false);
          if (hasNextEpisode && onNextEpisode) {
            setAutoplayCountdown(5);
          }
        }}
        className="w-full h-full object-contain bg-black"
      >
        {subtitles.map((s) => (
          <track key={s.lang} kind="subtitles" src={s.src} srcLang={s.lang} label={s.label} />
        ))}
      </video>

      {/* Tap / Click overlay */}
      <div onClick={handleVideoTap} className="absolute inset-0 z-10 cursor-pointer" />

      {/* Double-tap / Keyboard Seek Toast */}
      {seekToast && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-[#090909]/85 border border-[#F9C74F]/40 text-[#F9C74F] font-semibold text-sm">
            {seekToast}
          </div>
        </div>
      )}

      {/* Skip Intro Button */}
      {showSkipIntro && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (videoRef.current && introEnd !== undefined) {
              videoRef.current.currentTime = introEnd;
            }
          }}
          className="absolute bottom-20 right-6 z-30 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#141414]/90 hover:bg-[#1B1B1B] border border-[#F9C74F]/60 text-[#F9C74F] text-xs font-semibold transition-all"
        >
          <FastForward className="w-3.5 h-3.5" />
          Skip Intro
        </button>
      )}

      {/* Autoplay Next Episode Overlay */}
      {autoplayCountdown !== null && hasNextEpisode && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090909]/80 backdrop-blur-sm">
          <div className="p-6 rounded-xl bg-[#141414] border border-white/[0.1] text-center max-w-xs">
            <p className="text-xs uppercase tracking-widest text-[#F9C74F]">Up Next</p>
            <p className="text-base font-semibold text-[#F8F8F8] mt-1">
              Playing next episode in {autoplayCountdown}s
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => setAutoplayCountdown(null)}
                className="px-3.5 py-1.5 rounded-lg bg-[#1B1B1B] text-xs text-[#A3A3A3] hover:text-[#F8F8F8]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setAutoplayCountdown(null);
                  onNextEpisode?.();
                }}
                className="px-4 py-1.5 rounded-lg bg-[#F9C74F] text-[#090909] text-xs font-semibold"
              >
                Play Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Center Play Button when paused */}
      {!playing && autoplayCountdown === null && (
        <button
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 m-auto w-16 h-16 z-20 flex items-center justify-center rounded-full bg-[#F9C74F] hover:bg-[#F8C76B] text-[#090909] shadow-2xl transition-transform active:scale-95"
        >
          <Play className="w-7 h-7 fill-[#090909] ml-0.5" />
        </button>
      )}

      {/* Bottom Controls Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#090909] via-[#090909]/80 to-transparent px-4 pt-10 pb-3 transition-opacity duration-300 ${
          showControls || !playing ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Title */}
        <div className="text-xs font-medium text-[#A3A3A3] mb-2 truncate">{title}</div>

        {/* Butter-yellow Timeline + Buffered Indicator */}
        <div
          className="relative w-full h-1.5 bg-white/15 rounded-full cursor-pointer group/bar mb-3"
          onClick={(e) => {
            const v = videoRef.current;
            if (!v || !duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            v.currentTime = ratio * duration;
          }}
        >
          <div
            className="absolute inset-y-0 left-0 bg-white/30 rounded-full"
            style={{ width: `${Math.min(100, bufferedPct)}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-[#F9C74F] rounded-full"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#F9C74F] shadow opacity-0 group-hover/bar:opacity-100 transition-opacity"
            style={{ left: `calc(${Math.min(100, progressPct)}% - 7px)` }}
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={togglePlay} aria-label={playing ? "Pause" : "Play"} className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
              {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button onClick={() => seekBy(-10)} aria-label="Rewind 10 seconds" className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
              <RotateCcw className="w-4 h-4" />
            </button>
            <button onClick={() => seekBy(10)} aria-label="Forward 10 seconds" className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
              <RotateCw className="w-4 h-4" />
            </button>

            {hasNextEpisode && onNextEpisode && (
              <button onClick={onNextEpisode} aria-label="Next episode" className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
                <SkipForward className="w-4 h-4" />
              </button>
            )}

            {/* Volume */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                onClick={() => {
                  if (!videoRef.current) return;
                  videoRef.current.muted = !videoRef.current.muted;
                  setMuted(videoRef.current.muted);
                }}
                aria-label="Toggle Mute"
                className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setVolume(val);
                  if (videoRef.current) {
                    videoRef.current.volume = val;
                    videoRef.current.muted = val === 0;
                    setMuted(val === 0);
                  }
                }}
                aria-label="Volume"
                className="w-16 accent-[#F9C74F] cursor-pointer"
              />
            </div>

            <span className="text-xs text-[#A3A3A3] tabular-nums ml-1">
              {formatTime(currentTime)} <span className="text-white/30">/</span> -{formatTime(Math.max(0, duration - currentTime))}
            </span>
          </div>

          {/* Right controls: Subtitles, Quality/Speed Settings, PiP, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative">
            {subtitles.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => {
                    setSubsOpen((v) => !v);
                    setSettingsOpen(false);
                  }}
                  aria-label="Subtitles"
                  className={`p-1.5 rounded hover:bg-white/10 ${
                    activeSubLang !== "off" ? "text-[#F9C74F]" : "text-[#F8F8F8]"
                  }`}
                >
                  <Subtitles className="w-4 h-4" />
                </button>
                {subsOpen && (
                  <div className="absolute bottom-9 right-0 w-36 rounded-lg bg-[#141414] border border-white/[0.1] py-1 shadow-xl z-40">
                    <button
                      onClick={() => {
                        setActiveSubLang("off");
                        setSubsOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs ${
                        activeSubLang === "off" ? "text-[#F9C74F] font-semibold" : "text-[#F8F8F8]"
                      } hover:bg-white/5`}
                    >
                      Off
                    </button>
                    {subtitles.map((s) => (
                      <button
                        key={s.lang}
                        onClick={() => {
                          setActiveSubLang(s.lang);
                          setSubsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-xs ${
                          activeSubLang === s.lang ? "text-[#F9C74F] font-semibold" : "text-[#F8F8F8]"
                        } hover:bg-white/5`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <button
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  setSubsOpen(false);
                }}
                aria-label="Playback Settings"
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-[#F8F8F8] hover:bg-white/10"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">{activeQuality}</span>
              </button>
              {settingsOpen && (
                <div className="absolute bottom-9 right-0 w-48 rounded-lg bg-[#141414] border border-white/[0.1] p-2.5 shadow-xl z-40 space-y-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A3A3A3] mb-1">Quality</p>
                    <div className="flex flex-wrap gap-1">
                      {(renditions.length ? renditions.map((r) => r.label) : ["Auto", "360p", "480p", "720p", "1080p", "4K"]).map((q) => (
                        <button
                          key={q}
                          onClick={() => handleQualityChange(q)}
                          className={`px-2 py-1 rounded text-xs ${
                            activeQuality === q
                              ? "bg-[#F9C74F] text-[#090909] font-semibold"
                              : "bg-[#1B1B1B] text-[#F8F8F8] hover:bg-white/10"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A3A3A3] mb-1">Speed</p>
                    <div className="flex flex-wrap gap-1">
                      {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          onClick={() => {
                            setPlaybackRate(rate);
                            if (videoRef.current) videoRef.current.playbackRate = rate;
                            setSettingsOpen(false);
                          }}
                          className={`px-2 py-1 rounded text-xs ${
                            playbackRate === rate
                              ? "bg-[#F9C74F] text-[#090909] font-semibold"
                              : "bg-[#1B1B1B] text-[#F8F8F8] hover:bg-white/10"
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button onClick={togglePiP} aria-label="Picture in Picture" className="hidden sm:inline-flex p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            <button onClick={toggleFullscreen} aria-label="Toggle Fullscreen" className="p-1.5 text-[#F8F8F8] hover:text-[#F9C74F]">
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
