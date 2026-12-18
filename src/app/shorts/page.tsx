import React from "react";
import { getShortSeriesList } from "@/lib/cinema-service";
import { ShortsFeedClient } from "@/components/shorts/ShortsFeedClient";

export const dynamic = "force-dynamic";

export default async function ShortsPage({
  searchParams,
}: {
  searchParams: Promise<{ series?: string }>;
}) {
  const { series } = await searchParams;
  const seriesList = getShortSeriesList();

  return <ShortsFeedClient seriesList={seriesList} initialSeriesId={series} />;
}
