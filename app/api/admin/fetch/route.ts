import { NextResponse } from "next/server";
import { ensureDevOnly } from "@/lib/study/dev-guard";
import { fetchRepoForStudy } from "@/lib/study/fetch";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = ensureDevOnly();
  if (denied) return denied;

  const body = (await req.json().catch(() => ({}))) as { url?: unknown };
  const url = typeof body.url === "string" ? body.url.trim() : "";
  if (!url) {
    return NextResponse.json({ error: "Вкажіть URL GitHub-репозиторію." }, { status: 400 });
  }

  try {
    const result = await fetchRepoForStudy(url);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Не вдалося підготувати репозиторій.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
