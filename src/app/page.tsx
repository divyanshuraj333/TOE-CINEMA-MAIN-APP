import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { getHomeFeed } from "@/lib/cinema-service";
import { AmbientBackground } from "@/components/home/AmbientBackground";
import { HeroBanner } from "@/components/home/HeroBanner";
import { ContentRow, PopularCreatorsRow } from "@/components/home/ContentRow";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const feed = getHomeFeed(user?.id);

  return (
    <div className="relative min-h-screen bg-[#090909]">
      <AmbientBackground />

      <div className="relative z-10">
        <HeroBanner items={feed.hero} />

        <div className="-mt-10 relative z-20 space-y-2 pb-16">
          <ContentRow title="Continue Watching" items={feed.continueWatching} variant="landscape" />
          <ContentRow title="Trending Now" items={feed.trendingNow} variant="landscape" />
          <ContentRow title="Top 10 on TOE" items={feed.top10} variant="portrait" ranked />
          <ContentRow title="Latest AI Movies" items={feed.latestMovies} variant="landscape" viewAllHref="/movies" />
          <ContentRow title="Popular AI Web Series" items={feed.popularSeries} variant="landscape" viewAllHref="/series" />
          <ContentRow title="Short Web Series" items={feed.shortSeries} variant="vertical" viewAllHref="/shorts" />
          <ContentRow title="Award-Worthy AI Films" items={feed.awardWorthy} variant="portrait" />
          <ContentRow title="Science Fiction" items={feed.sciFi} variant="landscape" />
          <ContentRow title="Action and Adventure" items={feed.actionAdventure} variant="landscape" />
          <ContentRow title="Horror and Thriller" items={feed.horrorThriller} variant="landscape" />
          <ContentRow title="Romance and Drama" items={feed.romanceDrama} variant="landscape" />
          <ContentRow title="Animation" items={feed.animation} variant="portrait" />
          <ContentRow title="Recommended For You" items={feed.recommended} variant="landscape" />
          <ContentRow title="Recently Added" items={feed.recentlyAdded} variant="landscape" />
          <PopularCreatorsRow creators={feed.popularCreators} />
        </div>
      </div>
    </div>
  );
}
