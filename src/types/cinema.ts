export type ContentType =
  | "movie"
  | "series"
  | "short_film"
  | "short_series";

export type VisibilityType = "public" | "unlisted" | "private" | "draft";
export type ApprovalStatus = "approved" | "pending" | "rejected";
export type UserRole = "viewer" | "creator" | "admin";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username: string;
  role: UserRole;
  verifiedCreator: boolean;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  socialLinks: {
    x?: string;
    instagram?: string;
    youtube?: string;
    website?: string;
  };
  followersCount: number;
  totalViews: number;
  isSuspended: boolean;
  createdAt: string;
}

export interface VideoRendition {
  label: "Auto" | "360p" | "480p" | "720p" | "1080p" | "4K";
  src: string;
  height?: number;
}

export interface SubtitleTrack {
  lang: string;
  label: string;
  src: string;
}

export interface EpisodeItem {
  id: string;
  contentId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  description: string;
  durationSeconds: number;
  thumbnailUrl: string;
  videoUrl: string;
  hlsUrl?: string;
  renditions: VideoRendition[];
  introStart?: number;
  introEnd?: number;
  viewsCount: number;
}

export interface CinemaItem {
  id: string;
  slug: string;
  title: string;
  tagline?: string;
  description: string;
  contentType: ContentType;
  genre: string;
  secondaryGenre?: string;
  language: string;
  ageRating: string;
  releaseYear: number;
  durationSeconds: number;
  landscapeThumbnail: string;
  portraitPoster: string;
  verticalCover: string;
  trailerUrl: string;
  videoUrl: string;
  hlsUrl?: string;
  renditions: VideoRendition[];
  subtitles: SubtitleTrack[];
  aiTools: string[];
  tags: string[];
  credits: string;
  creatorId: string;
  creatorName: string;
  creatorUsername: string;
  creatorAvatar: string;
  creatorVerified: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isAwardWorthy: boolean;
  isDemo: boolean;
  visibility: VisibilityType;
  approvalStatus: ApprovalStatus;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  episodes?: EpisodeItem[];
  watchProgressSeconds?: number;
  watchProgressPercent?: number;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  contentId: string;
  userId: string;
  userName: string;
  userUsername: string;
  userAvatar: string;
  userVerified: boolean;
  parentId: string | null;
  body: string;
  likesCount: number;
  likedByMe?: boolean;
  createdAt: string;
  replies?: CommentItem[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: "new_episode" | "new_upload" | "comment" | "like" | "follow" | "system";
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface HomeFeedData {
  hero: CinemaItem[];
  continueWatching: CinemaItem[];
  trendingNow: CinemaItem[];
  top10: CinemaItem[];
  latestMovies: CinemaItem[];
  popularSeries: CinemaItem[];
  shortSeries: CinemaItem[];
  awardWorthy: CinemaItem[];
  sciFi: CinemaItem[];
  actionAdventure: CinemaItem[];
  horrorThriller: CinemaItem[];
  romanceDrama: CinemaItem[];
  animation: CinemaItem[];
  recommended: CinemaItem[];
  recentlyAdded: CinemaItem[];
  popularCreators: UserProfile[];
}
