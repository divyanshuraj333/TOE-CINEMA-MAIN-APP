import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { targetType, targetId, reason, details } = await req.json();
  if (!targetType || !targetId || !reason) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(`
    INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    `rep_${crypto.randomUUID().slice(0, 10)}`,
    user.id,
    String(targetType),
    String(targetId),
    String(reason),
    String(details || "")
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
