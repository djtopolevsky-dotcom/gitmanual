import { NextResponse } from "next/server";
import { ensureDevOnly } from "@/lib/study/dev-guard";
import { buildSite } from "@/lib/study/store";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = ensureDevOnly();
  if (denied) return denied;

  try {
    const result = buildSite();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Не вдалося перезібрати статичний сайт.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
