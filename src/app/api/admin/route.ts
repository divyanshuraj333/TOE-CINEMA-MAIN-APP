import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapContentRow } from "@/lib/cinema-service";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const users = (db.prepare("SELECT * FROM users ORDER BY created_at DESC").all() as Record<string, unknown>[]).map(mapUserRow);
  const contentRows = db
    .prepare(`
      SELECT c.*, u.name as creator_name, u.username as creator_username, u.avatar_url as creator_avatar, u.verified_creator as creator_verified
      FROM content c
      JOIN users u ON c.creator_id = u.id
      ORDER BY c.created_at DESC
    `)
    .all() as Record<string, unknown>[];
  const content = contentRows.map((r) => mapContentRow(r));
  const reports = db.prepare("SELECT * FROM reports ORDER BY created_at DESC LIMIT 50").all();
  const auditLogs = db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50").all();
  const storageRow = db.prepare("SELECT COALESCE(SUM(size_bytes), 0) as total_bytes FROM uploads").get() as { total_bytes: number };

  return NextResponse.json({
    analytics: {
      totalUsers: users.length,
      totalContent: content.length,
      totalViews: content.reduce((a, c) => a + c.viewsCount, 0),
      openReports: (reports as Array<{ status: string }>).filter((r) => r.status === "open").length,
      storageBytes: storageRow.total_bytes,
    },
    users,
    content,
    reports,
    auditLogs,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { action, targetId, value } = await req.json();
  const db = getDb();

  const logAction = (targetType: string, details: string) => {
    db.prepare(`
      INSERT INTO audit_logs (id, admin_id, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(`aud_${crypto.randomUUID().slice(0, 10)}`, admin.id, action, targetType, targetId, details);
  };

  if (action === "toggle_verify") {
    db.prepare("UPDATE users SET verified_creator = ? WHERE id = ?").run(value ? 1 : 0, targetId);
    logAction("user", `Set verified_creator=${value}`);
  } else if (action === "toggle_suspend") {
    db.prepare("UPDATE users SET is_suspended = ? WHERE id = ?").run(value ? 1 : 0, targetId);
    logAction("user", `Set is_suspended=${value}`);
  } else if (action === "set_approval") {
    db.prepare("UPDATE content SET approval_status = ? WHERE id = ?").run(String(value), targetId);
    logAction("content", `Set approval_status=${value}`);
  } else if (action === "toggle_featured") {
    db.prepare("UPDATE content SET is_featured = ? WHERE id = ?").run(value ? 1 : 0, targetId);
    logAction("content", `Set is_featured=${value}`);
  } else if (action === "toggle_trending") {
    db.prepare("UPDATE content SET is_trending = ? WHERE id = ?").run(value ? 1 : 0, targetId);
    logAction("content", `Set is_trending=${value}`);
  } else if (action === "resolve_report") {
    db.prepare("UPDATE reports SET status = 'resolved' WHERE id = ?").run(targetId);
    logAction("report", "Resolved report");
  } else if (action === "delete_content") {
    db.prepare("DELETE FROM content WHERE id = ?").run(targetId);
    logAction("content", "Deleted content");
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
