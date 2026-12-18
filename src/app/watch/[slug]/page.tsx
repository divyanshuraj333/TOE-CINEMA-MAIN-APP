import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getContentByIdOrSlug, getRelatedContent } from "@/lib/cinema-service";
import { WatchDetailsClient } from "@/components/watch/WatchDetailsClient";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ autoplay?: string }>;
}) {
  const { slug } = await params;
  const { autoplay } = await searchParams;
  const user = await getCurrentUser();

  const item = getContentByIdOrSlug(slug, user?.id);
  if (!item) notFound();

  const { similar, moreFromCreator } = getRelatedContent(item);

  return (
    <WatchDetailsClient
      item={item}
      similar={similar}
      moreFromCreator={moreFromCreator}
      initialAutoPlay={autoplay === "1"}
    />
  );
}
