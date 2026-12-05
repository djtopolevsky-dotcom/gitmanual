import { NextResponse } from "next/server";
import { ensureDevOnly } from "@/lib/study/dev-guard";
import { listCachedRepos } from "@/lib/study/fetch";
import { defaultSiteDir, readCatalog } from "@/lib/study/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = ensureDevOnly();
  if (denied) return denied;

  const siteDir = defaultSiteDir();
  const catalog = readCatalog(siteDir);
  const cached = listCachedRepos();
  return NextResponse.json({ catalog, cached, siteDir });
}
