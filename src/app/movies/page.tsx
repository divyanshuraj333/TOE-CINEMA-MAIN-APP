import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { getHomeFeed } from "@/lib/cinema-service";
import { MovieCard } from "@/components/home/MovieCard";

export const dynamic = "force-dynamic";

export default async function MoviesPage() {
  const user = await getCurrentUser();
  const feed = getHomeFeed(user?.id);

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-24 pb-16">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-[#F9C74F] font-semibold">
          TOE CINEMA CATALOG
        </p>
        <h1 className="font-display font-extrabold text-3xl md:text-4xl text-[#F8F8F8] mt-1">
          AI Movies & Short Films
        </h1>
        <p className="text-sm text-[#A3A3A3] mt-2">
          Feature-length and short-form films crafted with generative cinema tools.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {feed.latestMovies.map((item) => (
          <div key={item.id} className="w-full">
            <MovieCard item={item} variant="landscape" />
          </div>
        ))}
      </div>
    </div>
  );
}
