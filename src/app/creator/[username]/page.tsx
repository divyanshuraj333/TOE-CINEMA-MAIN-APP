import React from "react";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { mapContentRow } from "@/lib/cinema-service";
import { CreatorProfileClient } from "@/components/creator/CreatorProfileClient";

export const dynamic = "force-dynamic";

export default async function CreatorPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  ensureSeeded();
  const { username } = await params;
  const db = getDb();
  const currentUser = await getCurrentUser();

  const userRow = db
    .prepare("SELECT * FROM users WHERE username = ? AND is_suspended = 0")
    .get(username) as Record<string, unknown> | undefined;

  if (!userRow) notFound();

  const creator = mapUserRow(userRow);
  const contentRows = db
    .prepare(`
      SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
      FROM content c
      JOIN users u ON c.creator_id = u.id
      WHERE c.creator_id = ? AND c.visibility = 'public' AND c.approval_status = 'approved'
      ORDER BY c.created_at DESC
    `)
    .all(creator.id) as Record<string, unknown>[];

  const items = contentRows.map((r) => mapContentRow(r));

  let initialFollowing = false;
  if (currentUser) {
    const f = db
      .prepare("SELECT id FROM followers WHERE follower_id = ? AND creator_id = ?")
      .get(currentUser.id, creator.id);
    initialFollowing = Boolean(f);
  }

  return (
    <CreatorProfileClient
      creator={creator}
      items={items}
      initialFollowing={initialFollowing}
    />
  );
}
