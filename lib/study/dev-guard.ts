import { NextResponse } from "next/server";

export function isDevMode(): boolean {
  return process.env.NODE_ENV === "development";
}

export function ensureDevOnly(): NextResponse | null {
  if (!isDevMode()) {
    return NextResponse.json(
      { error: "Доступно лише в режимі локальної розробки (NODE_ENV=development)." },
      { status: 403 },
    );
  }
  return null;
}
