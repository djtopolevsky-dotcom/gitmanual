import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { ensureDevOnly } from "@/lib/study/dev-guard";
import { defaultSiteDir } from "@/lib/study/store";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export async function GET(_req: Request, context: { params: Promise<{ path?: string[] }> }) {
  const denied = ensureDevOnly();
  if (denied) return denied;

  const { path: segments = [] } = await context.params;
  if (segments.some((s) => !s || s === "." || s === ".." || s.includes("\\") || s.includes("\0"))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const siteRoot = path.resolve(defaultSiteDir());
  let target = path.resolve(siteRoot, ...segments);
  if (target !== siteRoot && !target.startsWith(`${siteRoot}${path.sep}`)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, "index.html");
  }

  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    return new NextResponse("Сторінку статичного сайту не знайдено.", { status: 404 });
  }

  const ext = path.extname(target).toLowerCase();
  const body = fs.readFileSync(target);
  return new NextResponse(body, {
    headers: {
      "Content-Type": MIME[ext] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    },
  });
}
