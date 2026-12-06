import type { Catalog, CatalogEntry, RepoStudy } from "./types";

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ESC[ch]);
}

export function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "#";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed) && !trimmed.startsWith("//")) return trimmed;
  return "#";
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("uk-UA", { year: "numeric", month: "short", day: "numeric" });
}

function githubBlobUrl(study: RepoStudy, filePath: string): string {
  const base = study.repo.url.replace(/\/$/, "");
  const ref = encodeURIComponent(study.repo.commit || study.repo.defaultBranch);
  const encodedPath = filePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return safeHref(`${base}/blob/${ref}/${encodedPath}`);
}

export function normalizeSiteUrl(siteUrl?: string): string | undefined {
  const trimmed = siteUrl?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return undefined;
  return trimmed.replace(/\/+$/, "");
}

function renderSocialMeta(opts: {
  title: string;
  description: string;
  imageUrl: string;
  type: "website" | "article";
  pageUrl?: string;
}): string {
  const lines = [
    `  <meta name="description" content="${escapeHtml(opts.description)}" />`,
    `  <meta property="og:type" content="${opts.type}" />`,
    `  <meta property="og:site_name" content="Довідник репозиторіїв" />`,
    `  <meta property="og:locale" content="uk_UA" />`,
    `  <meta property="og:title" content="${escapeHtml(opts.title)}" />`,
    `  <meta property="og:description" content="${escapeHtml(opts.description)}" />`,
  ];

  if (opts.pageUrl) {
    lines.push(`  <meta property="og:url" content="${escapeHtml(opts.pageUrl)}" />`);
    lines.push(`  <link rel="canonical" href="${escapeHtml(opts.pageUrl)}" />`);
  }

  lines.push(
    `  <meta property="og:image" content="${escapeHtml(opts.imageUrl)}" />`,
    `  <meta property="og:image:type" content="image/jpeg" />`,
    `  <meta property="og:image:width" content="1200" />`,
    `  <meta property="og:image:height" content="630" />`,
    `  <meta property="og:image:alt" content="Довідник репозиторіїв — огляд функцій та архітектури GitHub-репозиторіїв" />`,
    `  <meta name="twitter:card" content="summary_large_image" />`,
    `  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />`,
    `  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />`,
    `  <meta name="twitter:image" content="${escapeHtml(opts.imageUrl)}" />`,
  );

  return lines.join("\n");
}

export function renderFaviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
  <rect x="8" y="8" width="50" height="50" rx="12" fill="#15161a"/>
  <rect x="4" y="4" width="50" height="50" rx="12" fill="#ff6b2c" stroke="#15161a" stroke-width="3.5"/>
  <path fill="#ffffff" fill-rule="evenodd" d="M18 16H30.5C35.8 16 39 19.1 39 23.8C39 27.3 37 29.9 33.8 31L39.8 42H33.6L28.2 31.8H23.6V42H18V16ZM23.6 20.8V27H30C32.3 27 33.7 25.8 33.7 23.9C33.7 22 32.3 20.8 30 20.8H23.6Z"/>
</svg>
`;
}

export function renderStyles(): string {
  return `/* Довідник репозиторіїв — автономні стилі статичного сайту */
:root {
  --paper: #f2f3f5;
  --sheet: #ffffff;
  --ink: #15161a;
  --pencil: #5f6470;
  --line: #dfe2e8;
  --line-strong: #c4c9d2;
  --accent: #ff6b2c;
  --accent-dark: #e0561c;
  --sky: #e6f2ff;
  --sky-ink: #164e87;
  --yes: #d8f8ea;
  --yes-ink: #0f5c3e;
  --warn: #fff1cc;
  --warn-ink: #6e4e00;
  --sans: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  --shadow: 3px 3px 0 var(--ink);
  color-scheme: light;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 24px; }
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font: 15px/1.65 var(--sans);
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; }
code, pre { font-family: var(--mono); }
code {
  font-size: 0.88em;
  background: var(--paper);
  border: 1px solid var(--line);
  padding: 1px 6px;
  border-radius: 5px;
  word-break: break-word;
}

.wrap { max-width: 1160px; margin: 0 auto; padding: 0 24px; }

.topbar {
  background: var(--sheet);
  border-bottom: 1.5px solid var(--ink);
  padding: 14px 0;
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  font-size: 18px;
  text-decoration: none;
  letter-spacing: -0.02em;
}
.brand-mark {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background: var(--accent);
  color: #fff;
  border: 1.5px solid var(--ink);
  border-radius: 6px;
  font: 800 14px/1 var(--mono);
  box-shadow: 2px 2px 0 var(--ink);
}
.top-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13.5px;
  color: var(--pencil);
}
.top-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  padding: 6px 12px;
  border: 1.5px solid var(--ink);
  border-radius: 8px;
  background: var(--sheet);
  box-shadow: 2px 2px 0 var(--ink);
  transition: transform 0.12s ease;
}
.top-link:hover { transform: translate(-1px, -1px); }

.hero { padding: 40px 0 28px; }
.eyebrow {
  font: 600 12px/1 var(--mono);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--pencil);
  margin: 0 0 10px;
}
h1 {
  margin: 0;
  font-size: clamp(28px, 4vw, 44px);
  line-height: 1.1;
  letter-spacing: -0.03em;
  font-weight: 800;
}
.lead {
  margin: 12px 0 0;
  font-size: 17px;
  color: var(--pencil);
  max-width: 68ch;
}

.controls {
  background: var(--sheet);
  border: 1.5px solid var(--ink);
  border-radius: 12px;
  padding: 18px;
  box-shadow: var(--shadow);
  margin-bottom: 24px;
}
.search-row {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.search-input {
  flex: 1 1 280px;
  padding: 10px 14px;
  border: 1.5px solid var(--ink);
  border-radius: 8px;
  font: 15px/1.4 var(--sans);
  background: var(--paper);
  color: var(--ink);
}
.search-input:focus { outline: 2px solid var(--accent); outline-offset: 2px; background: var(--sheet); }
.count-pill {
  font: 600 13px/1 var(--mono);
  padding: 8px 12px;
  background: var(--paper);
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  color: var(--pencil);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  align-items: center;
}
.filter-label {
  font: 600 12px/1 var(--mono);
  text-transform: uppercase;
  color: var(--pencil);
  margin-right: 4px;
}
.chip-btn {
  appearance: none;
  border: 1px solid var(--line-strong);
  background: var(--paper);
  color: var(--ink);
  border-radius: 999px;
  padding: 5px 12px;
  font: 600 13px/1.2 var(--sans);
  cursor: pointer;
}
.chip-btn[aria-pressed="true"] {
  background: var(--ink);
  color: var(--sheet);
  border-color: var(--ink);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 18px;
  padding-bottom: 56px;
}

.repo-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--sheet);
  border: 1.5px solid var(--ink);
  border-radius: 12px;
  padding: 20px;
  text-decoration: none;
  box-shadow: var(--shadow);
  transition: transform 0.12s ease;
}
.repo-card:hover { transform: translate(-2px, -2px); }
.repo-card[hidden] { display: none; }

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.card-title {
  margin: 0;
  font: 700 18px/1.25 var(--sans);
  letter-spacing: -0.015em;
  word-break: break-word;
}
.badge {
  display: inline-block;
  font: 600 12px/1.2 var(--mono);
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--line-strong);
  background: var(--paper);
  white-space: nowrap;
}
.badge-accent { background: var(--accent); color: #fff; border-color: var(--ink); }
.badge-sky { background: var(--sky); color: var(--sky-ink); border-color: #b7d7f8; }
.badge-warn { background: var(--warn); color: var(--warn-ink); border-color: #ebd082; }
.badge-yes { background: var(--yes); color: var(--yes-ink); border-color: #96dfc0; }

.card-headline { margin: 0; font-weight: 600; font-size: 15px; }
.card-overview {
  margin: 0;
  color: var(--pencil);
  font-size: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tag-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 6px; }
.tag {
  font: 500 12px/1.2 var(--mono);
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--paper);
  border: 1px solid var(--line);
  color: var(--pencil);
}
.card-foot {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  font: 500 12.5px/1.2 var(--mono);
  color: var(--pencil);
}

.empty-box {
  background: var(--sheet);
  border: 1.5px dashed var(--line-strong);
  border-radius: 14px;
  padding: 40px 24px;
  text-align: center;
  margin-bottom: 56px;
}
.empty-box h2 { margin: 0 0 8px; font-size: 20px; }
.empty-box p { margin: 0 auto; max-width: 54ch; color: var(--pencil); }

/* Сторінка репозиторію */
.passport {
  background: var(--sheet);
  border: 1.5px solid var(--ink);
  border-radius: 14px;
  padding: 24px;
  box-shadow: var(--shadow);
  margin: 28px 0 24px;
}
.meta-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1.5px solid var(--ink);
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  font: 600 14px/1.2 var(--sans);
  text-decoration: none;
  box-shadow: 2px 2px 0 var(--ink);
}
.btn-ghost { background: var(--sheet); color: var(--ink); }

.repo-layout {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  padding-bottom: 56px;
}
.toc {
  position: sticky;
  top: 20px;
  background: var(--sheet);
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  padding: 16px;
}
.toc-title {
  font: 700 12px/1 var(--mono);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--pencil);
  margin: 0 0 10px;
}
.toc a {
  display: block;
  padding: 6px 0;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  color: var(--pencil);
  border-bottom: 1px solid var(--line);
}
.toc a:last-child { border-bottom: 0; }
.toc a:hover { color: var(--ink); }

.content { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
.section {
  background: var(--sheet);
  border: 1.5px solid var(--ink);
  border-radius: 14px;
  padding: 24px;
  box-shadow: var(--shadow);
}
.section h2 {
  margin: 0 0 14px;
  font-size: 22px;
  letter-spacing: -0.02em;
  border-bottom: 1px solid var(--line);
  padding-bottom: 10px;
}
.section h3 { margin: 18px 0 8px; font-size: 17px; }
.section p { margin: 0 0 12px; }
.section p:last-child { margin-bottom: 0; }

.feature-list { display: flex; flex-direction: column; gap: 16px; }
.feature-card {
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  padding: 18px;
  background: #fafbfc;
}
.feature-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 8px;
}
.feature-num {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-radius: 6px;
  background: var(--accent);
  color: #fff;
  border: 1.5px solid var(--ink);
  font: 700 13px/1 var(--mono);
}
.feature-name { margin: 0; font-size: 18px; font-weight: 700; }
.feature-how {
  margin-top: 10px;
  padding: 10px 12px;
  background: var(--sheet);
  border-left: 3px solid var(--accent);
  border-radius: 0 8px 8px 0;
  font-size: 14.5px;
}
.file-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.file-link {
  display: inline-block;
  font: 500 12.5px/1.3 var(--mono);
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--sheet);
  border: 1px solid var(--line-strong);
  text-decoration: none;
}
.file-link:hover { border-color: var(--ink); background: var(--sky); }

.clean-list { margin: 8px 0 0; padding-left: 20px; }
.clean-list li { margin-bottom: 6px; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font: 700 12px/1.2 var(--mono); text-transform: uppercase; color: var(--pencil); background: var(--paper); }

.footer {
  border-top: 1px solid var(--line-strong);
  padding: 20px 0 36px;
  color: var(--pencil);
  font-size: 13px;
}
.footer-inner {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 860px) {
  .repo-layout { grid-template-columns: 1fr; }
  .toc { position: static; }
}

@media print {
  body { background: #fff; }
  .topbar, .toc, .controls { display: none; }
  .passport, .section, .repo-card { box-shadow: none; break-inside: avoid; }
}
`;
}

export function renderSearchScript(): string {
  return `(function () {
  var input = document.getElementById("repo-search");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".repo-card"));
  var countEl = document.getElementById("visible-count");
  var emptyEl = document.getElementById("search-empty");
  var langButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter-lang]"));
  var catButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter-cat]"));
  if (!cards.length) return;

  var activeLang = "";
  var activeCat = "";

  function applyFilters() {
    var query = (input && input.value ? input.value : "").trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();
      var lang = card.getAttribute("data-lang") || "";
      var cat = card.getAttribute("data-category") || "";
      var okQuery = !query || haystack.indexOf(query) !== -1;
      var okLang = !activeLang || lang === activeLang;
      var okCat = !activeCat || cat === activeCat;
      var show = okQuery && okLang && okCat;
      card.hidden = !show;
      if (show) visible++;
    });
    if (countEl) countEl.textContent = String(visible);
    if (emptyEl) emptyEl.hidden = visible > 0;
  }

  if (input) input.addEventListener("input", applyFilters);

  langButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-filter-lang") || "";
      activeLang = activeLang === val ? "" : val;
      langButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", (b.getAttribute("data-filter-lang") || "") === activeLang ? "true" : "false");
      });
      applyFilters();
    });
  });

  catButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-filter-cat") || "";
      activeCat = activeCat === val ? "" : val;
      catButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", (b.getAttribute("data-filter-cat") || "") === activeCat ? "true" : "false");
      });
      applyFilters();
    });
  });
})();
`;
}

function renderCard(item: CatalogEntry): string {
  const searchBlob = [
    item.fullName,
    item.headline,
    item.overview,
    item.category,
    item.language ?? "",
    ...item.stacks,
    ...item.tags,
  ]
    .join(" ")
    .toLowerCase();

  return `<a class="repo-card" href="${escapeHtml(`repos/${item.slug}/index.html`)}" data-search="${escapeHtml(searchBlob)}" data-lang="${escapeHtml(item.language ?? "")}" data-category="${escapeHtml(item.category)}">
  <div class="card-head">
    <h2 class="card-title">${escapeHtml(item.fullName)}</h2>
    ${item.language ? `<span class="badge badge-sky">${escapeHtml(item.language)}</span>` : ""}
  </div>
  <p class="card-headline">${escapeHtml(item.headline)}</p>
  <p class="card-overview">${escapeHtml(item.overview)}</p>
  <div class="tag-list">
    <span class="badge">${escapeHtml(item.category)}</span>
    ${item.tags.slice(0, 4).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
  </div>
  <div class="card-foot">
    <span>★ ${item.stars.toLocaleString("uk-UA")}</span>
    <span>Функцій: ${item.featureCount}</span>
    <span>${escapeHtml(formatDate(item.analyzedAt))}</span>
  </div>
</a>`;
}

export function renderHomePage(catalog: Catalog, opts: { siteUrl?: string } = {}): string {
  const languages = [...new Set(catalog.items.map((x) => x.language).filter((x): x is string => Boolean(x)))].sort();
  const categories = [...new Set(catalog.items.map((x) => x.category).filter(Boolean))].sort();
  const hasItems = catalog.items.length > 0;
  const title = "Довідник репозиторіїв — статичний архів аналізів";
  const description = "Огляд функцій, архітектури, технічного стеку та карти файлів вивчених GitHub-репозиторіїв.";
  const base = normalizeSiteUrl(opts.siteUrl);
  const imageUrl = base ? `${base}/assets/og-image.jpg` : "./assets/og-image.jpg";
  const pageUrl = base ? `${base}/` : undefined;

  return `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
${renderSocialMeta({ title, description, imageUrl, type: "website", pageUrl })}
  <link rel="icon" type="image/svg+xml" href="./assets/favicon.svg" />
  <meta name="theme-color" content="#ff6b2c" />
  <link rel="stylesheet" href="./assets/style.css" />
</head>
<body>
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="./index.html">
        <span class="brand-mark" aria-hidden="true">R</span>
        <span>Довідник репозиторіїв</span>
      </a>
      <div class="top-meta">
        <span>Вивчено проєктів: <strong>${catalog.items.length}</strong></span>
        <span>Оновлено: ${escapeHtml(formatDate(catalog.updatedAt))}</span>
      </div>
    </div>
  </header>

  <main class="wrap">
    <section class="hero">
      <p class="eyebrow">Статичний інформаційний сайт</p>
      <h1>Огляд функцій та архітектури GitHub-репозиторіїв</h1>
      <p class="lead">Кожна сторінка цього сайту створена локально на основі аналізу вихідного коду репозиторію: призначення проєкту, ключові функції, модулі та карта файлів.</p>
    </section>

    ${
      hasItems
        ? `<section class="controls" aria-label="Пошук та фільтри">
      <div class="search-row">
        <input id="repo-search" class="search-input" type="search" placeholder="Пошук за назвою, описом, тегом або технологією…" autocomplete="off" />
        <div class="count-pill">Показано: <span id="visible-count">${catalog.items.length}</span> / ${catalog.items.length}</div>
      </div>
      ${
        languages.length
          ? `<div class="filter-row">
        <span class="filter-label">Мова:</span>
        ${languages.map((l) => `<button type="button" class="chip-btn" data-filter-lang="${escapeHtml(l)}" aria-pressed="false">${escapeHtml(l)}</button>`).join("")}
      </div>`
          : ""
      }
      ${
        categories.length
          ? `<div class="filter-row">
        <span class="filter-label">Категорія:</span>
        ${categories.map((c) => `<button type="button" class="chip-btn" data-filter-cat="${escapeHtml(c)}" aria-pressed="false">${escapeHtml(c)}</button>`).join("")}
      </div>`
          : ""
      }
    </section>

    <section class="grid" aria-label="Список вивчених репозиторіїв">
      ${catalog.items.map(renderCard).join("\n      ")}
    </section>

    <div id="search-empty" class="empty-box" hidden>
      <h2>Нічого не знайдено</h2>
      <p>Спробуйте змінити пошуковий запит або скинути фільтри за мовою та категорією.</p>
    </div>`
        : `<section class="empty-box">
      <h2>Поки що жодного репозиторію не додано</h2>
      <p>Це початкова сторінка сайту. Щойно буде проаналізовано перший GitHub-репозиторій, тут з'явиться його картка з посиланням на окрему статичну сторінку.</p>
    </section>`
    }
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <span>Автономний статичний сайт (працює без бекенду та бази даних).</span>
      <span>Усі сторінки містять лише довідкову інформацію з вихідного коду.</span>
    </div>
  </footer>

  ${hasItems ? `<script src="./assets/search.js" defer></script>` : ""}
</body>
</html>
`;
}

export function renderRepoPage(study: RepoStudy, opts: { siteUrl?: string } = {}): string {
  const { repo, summary, features, architecture, keyFiles, techStack } = study;
  const shortCommit = repo.commit ? repo.commit.slice(0, 7) : null;
  const title = `${repo.fullName} — опис функцій і архітектури`;
  const description = summary.headline;
  const base = normalizeSiteUrl(opts.siteUrl);
  const imageUrl = base ? `${base}/assets/og-image.jpg` : "../../assets/og-image.jpg";
  const pageUrl = base ? `${base}/repos/${encodeURIComponent(study.slug)}/` : undefined;

  return `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
${renderSocialMeta({ title, description, imageUrl, type: "article", pageUrl })}
  <link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg" />
  <meta name="theme-color" content="#ff6b2c" />
  <link rel="stylesheet" href="../../assets/style.css" />
</head>
<body>
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="../../index.html">
        <span class="brand-mark" aria-hidden="true">R</span>
        <span>Довідник репозиторіїв</span>
      </a>
      <a class="top-link" href="../../index.html">← Усі репозиторії</a>
    </div>
  </header>

  <main class="wrap">
    <section class="passport">
      <p class="eyebrow">${escapeHtml(summary.category)}</p>
      <h1>${escapeHtml(repo.fullName)}</h1>
      <p class="lead">${escapeHtml(summary.headline)}</p>
      ${repo.description ? `<p style="margin:10px 0 0;color:var(--pencil)">Опис на GitHub: ${escapeHtml(repo.description)}</p>` : ""}
      <div class="meta-pills">
        ${repo.language ? `<span class="badge badge-sky">${escapeHtml(repo.language)}</span>` : ""}
        ${repo.license ? `<span class="badge">Ліцензія: ${escapeHtml(repo.license)}</span>` : ""}
        <span class="badge">★ ${repo.stars.toLocaleString("uk-UA")}</span>
        <span class="badge">Гілка: ${escapeHtml(repo.defaultBranch)}${shortCommit ? ` @ ${escapeHtml(shortCommit)}` : ""}</span>
        <span class="badge">Проаналізовано: ${escapeHtml(formatDate(repo.analyzedAt))}</span>
      </div>
      <div class="actions">
        <a class="btn" href="${escapeHtml(safeHref(repo.url))}" target="_blank" rel="noreferrer">Відкрити на GitHub ↗</a>
        ${repo.homepage ? `<a class="btn btn-ghost" href="${escapeHtml(safeHref(repo.homepage))}" target="_blank" rel="noreferrer">Сайт проєкту ↗</a>` : ""}
      </div>
    </section>

    <div class="repo-layout">
      <aside class="toc" aria-label="Зміст сторінки">
        <p class="toc-title">Зміст</p>
        <a href="#overview">1. Огляд і призначення</a>
        <a href="#features">2. Основні функції (${features.length})</a>
        <a href="#architecture">3. Як це працює</a>
        <a href="#files">4. Карта файлів (${keyFiles.length})</a>
        <a href="#stack">5. Технічний стек</a>
      </aside>

      <div class="content">
        <section id="overview" class="section">
          <h2>1. Огляд і призначення</h2>
          <p>${escapeHtml(summary.overview)}</p>
          ${
            summary.audience.length
              ? `<h3>Для кого підходить</h3>
          <ul class="clean-list">
            ${summary.audience.map((a) => `<li>${escapeHtml(a)}</li>`).join("\n            ")}
          </ul>`
              : ""
          }
          ${
            summary.tags.length
              ? `<div class="tag-list" style="margin-top:14px">
            ${summary.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join("")}
          </div>`
              : ""
          }
        </section>

        <section id="features" class="section">
          <h2>2. Основні функції</h2>
          ${
            features.length
              ? `<div class="feature-list">
            ${features
              .map(
                (f, idx) => `<article class="feature-card">
              <div class="feature-head">
                <span class="feature-num">${idx + 1}</span>
                <h3 class="feature-name">${escapeHtml(f.name)}</h3>
              </div>
              <p>${escapeHtml(f.summary)}</p>
              <div class="feature-how"><strong>Як реалізовано:</strong> ${escapeHtml(f.howItWorks)}</div>
              ${
                f.highlights?.length
                  ? `<ul class="clean-list">
                ${f.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("\n                ")}
              </ul>`
                  : ""
              }
              ${
                f.files.length
                  ? `<div class="file-links">
                ${f.files.map((p) => `<a class="file-link" href="${escapeHtml(githubBlobUrl(study, p))}" target="_blank" rel="noreferrer">${escapeHtml(p)}</a>`).join("")}
              </div>`
                  : ""
              }
            </article>`,
              )
              .join("\n            ")}
          </div>`
              : `<p>Основні функції не виділено.</p>`
          }
        </section>

        <section id="architecture" class="section">
          <h2>3. Архітектура та принцип роботи</h2>
          <p>${escapeHtml(architecture.overview)}</p>

          ${
            architecture.entryPoints.length
              ? `<h3>Точки входу</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Файл</th><th>Роль</th></tr></thead>
              <tbody>
                ${architecture.entryPoints
                  .map(
                    (ep) => `<tr><td><a class="file-link" href="${escapeHtml(githubBlobUrl(study, ep.path))}" target="_blank" rel="noreferrer">${escapeHtml(ep.path)}</a></td><td>${escapeHtml(ep.role)}</td></tr>`,
                  )
                  .join("\n                ")}
              </tbody>
            </table>
          </div>`
              : ""
          }

          ${
            architecture.components.length
              ? `<h3>Основні модулі та компоненти</h3>
          <div class="feature-list">
            ${architecture.components
              .map(
                (c) => `<div class="feature-card">
              <strong>${escapeHtml(c.name)}</strong>
              <p style="margin-top:6px">${escapeHtml(c.role)}</p>
              ${
                c.files.length
                  ? `<div class="file-links">
                ${c.files.map((p) => `<a class="file-link" href="${escapeHtml(githubBlobUrl(study, p))}" target="_blank" rel="noreferrer">${escapeHtml(p)}</a>`).join("")}
              </div>`
                  : ""
              }
            </div>`,
              )
              .join("\n            ")}
          </div>`
              : ""
          }

          ${
            architecture.dataFlow.length
              ? `<h3>Потік виконання</h3>
          <ol class="clean-list">
            ${architecture.dataFlow.map((step) => `<li>${escapeHtml(step)}</li>`).join("\n            ")}
          </ol>`
              : ""
          }
        </section>

        <section id="files" class="section">
          <h2>4. Карта ключових файлів</h2>
          ${
            keyFiles.length
              ? `<div class="table-wrap">
            <table>
              <thead><tr><th>Шлях у репозиторії</th><th>Призначення</th></tr></thead>
              <tbody>
                ${keyFiles
                  .map(
                    (kf) => `<tr><td><a class="file-link" href="${escapeHtml(githubBlobUrl(study, kf.path))}" target="_blank" rel="noreferrer">${escapeHtml(kf.path)}</a></td><td>${escapeHtml(kf.role)}</td></tr>`,
                  )
                  .join("\n                ")}
              </tbody>
            </table>
          </div>`
              : `<p>Список ключових файлів відсутній.</p>`
          }
        </section>

        <section id="stack" class="section">
          <h2>5. Технічний стек і конфігурація</h2>
          <div class="table-wrap">
            <table>
              <tbody>
                <tr><th>Стеки / фреймворки</th><td>${techStack.stacks.length ? techStack.stacks.map((s) => `<span class="badge badge-accent" style="margin:2px">${escapeHtml(s)}</span>`).join(" ") : "—"}</td></tr>
                <tr><th>Рантайми</th><td>${techStack.runtimes.length ? techStack.runtimes.map((r) => `<code>${escapeHtml(r)}</code>`).join(" ") : "—"}</td></tr>
                <tr><th>Пакетні менеджери</th><td>${techStack.packageManagers.length ? techStack.packageManagers.map((p) => `<code>${escapeHtml(p)}</code>`).join(" ") : "—"}</td></tr>
                <tr><th>Зовнішні сервіси / БД</th><td>${techStack.services.length ? techStack.services.map((s) => `<span class="badge badge-sky" style="margin:2px">${escapeHtml(s)}</span>`).join(" ") : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          ${
            techStack.envVars.length
              ? `<h3>Змінні середовища (.env)</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Змінна</th><th>Статус</th></tr></thead>
              <tbody>
                ${techStack.envVars
                  .map(
                    (v) => `<tr><td><code>${escapeHtml(v.name)}</code></td><td>${v.secret ? '<span class="badge badge-warn">секрет</span> ' : ""}${v.optional ? '<span class="badge">опціональна</span>' : '<span class="badge badge-yes">обов’язкова</span>'}</td></tr>`,
                  )
                  .join("\n                ")}
              </tbody>
            </table>
          </div>`
              : ""
          }
        </section>
      </div>
    </div>
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <span>Джерело: ${escapeHtml(repo.fullName)} (${escapeHtml(repo.defaultBranch)}${shortCommit ? ` @ ${escapeHtml(shortCommit)}` : ""})</span>
      <span>Останній коміт: ${escapeHtml(formatDate(repo.pushedAt))} · Зібрано: ${escapeHtml(formatDate(repo.analyzedAt))}</span>
    </div>
  </footer>
</body>
</html>
`;
}
