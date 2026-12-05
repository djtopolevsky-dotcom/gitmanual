import { NextResponse } from "next/server";
import { ensureDevOnly } from "@/lib/study/dev-guard";
import { removeStudy } from "@/lib/study/store";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request) {
  const denied = ensureDevOnly();
  if (denied) return denied;

  const slug = new URL(req.url).searchParams.get("slug")?.trim() ?? "";
  if (!slug) {
    return NextResponse.json({ error: "Не вказано параметр slug." }, { status: 400 });
  }

  try {
    const result = removeStudy(slug);
    return NextResponse.json({ ok: true, count: result.count });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Не вдалося видалити сторінку.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
