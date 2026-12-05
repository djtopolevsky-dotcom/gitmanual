"use client";

import { useState } from "react";
import type { Catalog, RepoBrief } from "@/lib/study/types";

type Props = {
  initialCatalog: Catalog;
  initialCached: RepoBrief[];
  siteDir: string;
};

function agentPrompt(slug: string): string {
  return `Вивчи підготовлений репозиторій ${slug} за gitmanual/STUDY_WORKFLOW.md і додай сторінку на сайт`;
}

export function AdminPanel({ initialCatalog, initialCached, siteDir }: Props) {
  const [catalog, setCatalog] = useState<Catalog>(initialCatalog);
  const [cached, setCached] = useState<RepoBrief[]>(initialCached);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const publishedSlugs = new Set(catalog.items.map((i) => i.slug));

  async function refreshState() {
    const res = await fetch("/api/admin/state", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { catalog: Catalog; cached: RepoBrief[] };
    setCatalog(data.catalog);
    setCached(data.cached);
  }

  async function handleFetch(e: React.FormEvent) {
    e.preventDefault();
    const target = url.trim();
    if (!target || busy) return;
    setBusy(true);
    setStatus(null);
    setLastPrompt(null);
    try {
      const res = await fetch("/api/admin/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const data = (await res.json()) as { brief?: RepoBrief; error?: string };
      if (!res.ok || !data.brief) {
        setStatus({ kind: "err", text: data.error ?? "Не вдалося підготувати репозиторій." });
        return;
      }
      const prompt = agentPrompt(data.brief.slug);
      setLastPrompt(prompt);
      setUrl("");
      setStatus({
        kind: "ok",
        text: `Готово до аналізу агентом: ${data.brief.repoMeta.fullName} (розпаковано файлів: ${data.brief.unpackedCount}, стек: ${data.brief.detectedStack.stacks.join(", ") || "не визначено"}).`,
      });
      await refreshState();
    } catch {
      setStatus({ kind: "err", text: "Помилка мережі під час підготовки репозиторію." });
    } finally {
      setBusy(false);
    }
  }

  async function handleRebuild() {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/rebuild", { method: "POST" });
      const data = (await res.json()) as { count?: number; warnings?: string[]; error?: string };
      if (!res.ok) {
        setStatus({ kind: "err", text: data.error ?? "Не вдалося перезібрати сайт." });
        return;
      }
      const warn = data.warnings?.length ? ` Попереджень: ${data.warnings.length}.` : "";
      setStatus({ kind: "ok", text: `Статичний сайт перезібрано. Сторінок у каталозі: ${data.count ?? 0}.${warn}` });
      await refreshState();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(slug: string) {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/admin/pages?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus({ kind: "err", text: data.error ?? "Не вдалося видалити сторінку." });
        return;
      }
      setStatus({ kind: "ok", text: `Сторінку "${slug}" видалено зі статичного сайту.` });
      await refreshState();
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string, slug: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <div className="brand">
            <span>Панель адміністратора</span>
            <span className="brand-badge">Dev Only</span>
          </div>
          <div className="actions">
            <a className="btn btn-primary" href="/site" target="_blank" rel="noreferrer">
              Відкрити статичний сайт (/site) ↗
            </a>
            <button type="button" className="btn" onClick={handleRebuild} disabled={busy}>
              Перезібрати HTML
            </button>
          </div>
        </div>
      </header>

      <main className="wrap main">
        <section className="panel">
          <h1>Підготувати репозиторій по URL</h1>
          <p className="muted">
            Завантажує вихідний код у локальний кеш <code>.cache/repos/</code> без сторонніх LLM API-ключів. Після підготовки попросіть агента Antigravity вивчити репозиторій і додати сторінку до <code>{siteDir}</code>.
          </p>
          <form className="form-row" onSubmit={handleFetch}>
            <input
              className="input"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repo або owner/repo"
              disabled={busy}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !url.trim()}>
              {busy ? "Завантаження…" : "Підготувати репозиторій"}
            </button>
          </form>

          {status && <div className={`notice ${status.kind === "ok" ? "notice-ok" : "notice-err"}`}>{status.text}</div>}

          {lastPrompt && (
            <div className="notice" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <strong>Команда для агента:</strong> <code>{lastPrompt}</code>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => copyText(lastPrompt, "_last")}>
                {copiedSlug === "_last" ? "Скопійовано" : "Копіювати команду для агента"}
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Опубліковані сторінки сайту ({catalog.items.length})</h2>
          <p className="muted">Автономні статичні сторінки у <code>site/repos/&lt;slug&gt;/index.html</code> та на головній <code>site/index.html</code>.</p>
          {catalog.items.length === 0 ? (
            <div className="notice">Поки що жодної сторінки не опубліковано. Початкова головна сторінка уже створена у <code>site/index.html</code>.</div>
          ) : (
            <div className="list">
              {catalog.items.map((item) => (
                <div className="row-card" key={item.slug}>
                  <div className="row-info">
                    <div className="row-title">
                      <span>{item.fullName}</span>
                      {item.language && <span className="pill">{item.language}</span>}
                      <span className="pill">Функцій: {item.featureCount}</span>
                    </div>
                    <p className="muted" style={{ marginTop: 4 }}>{item.headline}</p>
                    <p className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                      Проаналізовано: {new Date(item.analyzedAt).toLocaleString("uk-UA")}
                    </p>
                  </div>
                  <div className="actions">
                    <a className="btn btn-sm" href={`/site/repos/${encodeURIComponent(item.slug)}/index.html`} target="_blank" rel="noreferrer">
                      Відкрити сторінку ↗
                    </a>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(item.slug)} disabled={busy}>
                      Видалити
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Підготовлені в кеші ({cached.length})</h2>
          <p className="muted">Розпаковані репозиторії у <code>gitmanual/.cache/repos/</code>, готові до читання агентом.</p>
          {cached.length === 0 ? (
            <div className="notice">Кеш порожній. Вставте GitHub URL вище, щоб підготувати перший репозиторій.</div>
          ) : (
            <div className="list">
              {cached.map((b) => {
                const published = publishedSlugs.has(b.slug);
                const prompt = agentPrompt(b.slug);
                return (
                  <div className="row-card" key={b.slug}>
                    <div className="row-info">
                      <div className="row-title">
                        <span>{b.repoMeta.fullName}</span>
                        <span className={`pill ${published ? "pill-yes" : "pill-warn"}`}>
                          {published ? "Опубліковано" : "Очікує аналізу агентом"}
                        </span>
                      </div>
                      <p className="muted" style={{ marginTop: 4 }}>
                        Файлів: {b.unpackedCount} / {b.fileCount} · Стек: {b.detectedStack.stacks.join(", ") || "не визначено"}
                      </p>
                    </div>
                    <div className="actions">
                      <button type="button" className="btn btn-sm" onClick={() => copyText(prompt, b.slug)}>
                        {copiedSlug === b.slug ? "Скопійовано" : "Копіювати команду для агента"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
