import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const kind = String(formData.get("kind") || "video");

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", user.id);
    fs.mkdirSync(uploadDir, { recursive: true });

    const ext = path.extname(file.name) || (kind === "video" ? ".mp4" : ".png");
    const fileId = crypto.randomUUID().slice(0, 12);
    const filename = `${kind}-${fileId}${ext}`;
    const fullPath = path.join(uploadDir, filename);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(fullPath, buffer);

    const publicUrl = `/uploads/${user.id}/${filename}`;
    let autoThumbUrl = "";

    // Generate automatic thumbnail for uploaded video if ffmpeg is available
    if (kind === "video") {
      const thumbName = `thumb-${fileId}.jpg`;
      const thumbPath = path.join(uploadDir, thumbName);
      try {
        await execAsync(
          `ffmpeg -y -i "${fullPath}" -ss 00:00:01 -vframes 1 "${thumbPath}"`,
          { timeout: 15000 }
        );
        if (fs.existsSync(thumbPath)) {
          autoThumbUrl = `/uploads/${user.id}/${thumbName}`;
        }
      } catch {
        // Fallback if video is shorter than 1s or ffmpeg fails
      }

      const db = getDb();
      db.prepare(`
        INSERT INTO uploads (id, user_id, filename, size_bytes, uploaded_bytes, status, progress, video_url, thumbnail_url)
        VALUES (?, ?, ?, ?, ?, 'ready', 100, ?, ?)
      `).run(`upl_${fileId}`, user.id, file.name, buffer.length, buffer.length, publicUrl, autoThumbUrl);
    }

    return NextResponse.json({
      url: publicUrl,
      thumbnailUrl: autoThumbUrl,
      sizeBytes: buffer.length,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
