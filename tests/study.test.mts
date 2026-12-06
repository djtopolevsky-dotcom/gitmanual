import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { escapeHtml, renderHomePage, renderRepoPage, safeHref } from "../lib/study/render.ts";
import { renderRepoCatalogSkill, syncGlobalSkill } from "../lib/study/skill.ts";
import { buildSite, readCatalog, removeStudy, saveStudy, validateStudyPaths } from "../lib/study/store.ts";
import { RepoStudySchema, slugOf, type RepoStudy } from "../lib/study/types.ts";

function sampleStudy(overrides: Partial<RepoStudy> = {}): RepoStudy {
  return {
    slug: "acme-widget",
    repo: {
      fullName: "acme/widget",
      owner: "acme",
      name: "widget",
      url: "https://github.com/acme/widget",
      homepage: "https://widget.example.com",
      description: "Корисний інструмент для автоматизації",
      language: "TypeScript",
      license: "MIT",
      stars: 420,
      topics: ["cli", "automation"],
      defaultBranch: "main",
      commit: "abcdef1234567890",
      pushedAt: "2026-11-10T10:00:00Z",
      analyzedAt: "2026-12-05T09:00:00Z",
    },
    summary: {
      headline: "Локальний інструмент для аналізу конфігурацій.",
      overview: "Допомагає розробникам перевіряти проєкти перед запуском.",
      category: "CLI-утиліта",
      audience: ["Backend-розробники", "DevOps-інженери"],
      tags: ["typescript", "cli"],
    },
    features: [
      {
        name: "Сканування конфігів",
        summary: "Зчитує маніфести та перевіряє обов'язкові поля.",
        howItWorks: "Використовує парсер у src/scanner.ts та схему Zod.",
        files: ["src/scanner.ts", "src/schema.ts"],
        highlights: ["Підтримує JSON та YAML"],
      },
    ],
    architecture: {
      overview: "Побудовано як модульний CLI без зовнішніх сервісів.",
      entryPoints: [{ path: "src/index.ts", role: "Головна точка входу CLI" }],
      components: [{ name: "Scanner", role: "Аналіз файлів", files: ["src/scanner.ts"] }],
      dataFlow: ["Зчитує аргументи CLI", "Аналізує файли", "Друкує звіт"],
    },
    keyFiles: [
      { path: "src/index.ts", role: "Запуск команд" },
      { path: "src/scanner.ts", role: "Логіка сканування" },
    ],
    techStack: {
      stacks: ["Node.js", "TypeScript"],
      runtimes: ["Node.js 22"],
      packageManagers: ["npm"],
      services: [],
      envVars: [{ name: "API_TOKEN", secret: true, optional: true }],
    },
    ...overrides,
  };
}

test("slugOf normalizes owner and repo into safe slug", () => {
  assert.equal(slugOf("ZainNoori", "GitManual"), "zainnoori-gitmanual");
  assert.equal(slugOf("org_1", "my.app"), "org_1-my.app");
});

test("RepoStudySchema accepts valid study and rejects missing required fields", () => {
  const valid = sampleStudy();
  assert.equal(RepoStudySchema.parse(valid).slug, "acme-widget");
  assert.throws(() => RepoStudySchema.parse({ ...valid, slug: "" }));
});

test("escapeHtml and safeHref neutralize XSS payloads", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script>'&`), `&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&#39;&amp;`);
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("data:text/html,<script>"), "#");
  assert.equal(safeHref("//evil.example/x"), "#");
  assert.equal(safeHref("https://github.com/acme/widget"), "https://github.com/acme/widget");
  assert.equal(safeHref("../../index.html"), "../../index.html");
});

test("renderHomePage handles both empty and populated catalogs with relative paths", () => {
  const emptyHtml = renderHomePage({ updatedAt: "2026-12-05T09:00:00Z", items: [] });
  assert.ok(emptyHtml.includes("./assets/favicon.svg"));
  assert.ok(emptyHtml.includes("./assets/style.css"));
  assert.ok(emptyHtml.includes("Поки що жодного репозиторію не додано"));
  assert.ok(!emptyHtml.includes("./assets/search.js"));

  const populatedHtml = renderHomePage({
    updatedAt: "2026-12-05T09:00:00Z",
    items: [
      {
        slug: "acme-widget",
        fullName: "acme/widget",
        url: "https://github.com/acme/widget",
        headline: "Тестовий опис",
        overview: "Короткий огляд",
        category: "CLI-утиліта",
        language: "TypeScript",
        stars: 420,
        stacks: ["Node.js"],
        tags: ["cli"],
        featureCount: 1,
        analyzedAt: "2026-12-05T09:00:00Z",
      },
    ],
  });
  assert.ok(populatedHtml.includes('href="repos/acme-widget/index.html"'));
  assert.ok(populatedHtml.includes("./assets/search.js"));
  assert.ok(populatedHtml.includes('property="og:image" content="./assets/og-image.jpg"'));
  assert.ok(populatedHtml.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(populatedHtml.includes('property="og:title"'));

  const absHtml = renderHomePage({ updatedAt: "2026-12-05T09:00:00Z", items: [] }, { siteUrl: "https://gitman.topolevsky.cloud/" });
  assert.ok(absHtml.includes('property="og:image" content="https://gitman.topolevsky.cloud/assets/og-image.jpg"'));
  assert.ok(absHtml.includes('property="og:url" content="https://gitman.topolevsky.cloud/"'));
  assert.ok(absHtml.includes('rel="canonical" href="https://gitman.topolevsky.cloud/"'));
  assert.ok(absHtml.includes('name="twitter:image" content="https://gitman.topolevsky.cloud/assets/og-image.jpg"'));
});

test("renderRepoPage renders all sections, relative links and escapes user content", () => {
  const xssStudy = sampleStudy({
    summary: {
      headline: `<img src=x onerror=alert(1)>`,
      overview: "Огляд",
      category: "CLI",
      audience: ["Розробники"],
      tags: ["test"],
    },
  });
  const html = renderRepoPage(xssStudy);
  assert.ok(html.includes("../../assets/favicon.svg"));
  assert.ok(html.includes("../../assets/style.css"));
  assert.ok(html.includes('href="../../index.html"'));
  assert.ok(html.includes("https://github.com/acme/widget/blob/abcdef1234567890/src/scanner.ts"));
  assert.ok(!html.includes("<img src=x onerror=alert(1)>"));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(html.includes('property="og:image" content="../../assets/og-image.jpg"'));
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));

  const absRepoHtml = renderRepoPage(xssStudy, { siteUrl: "https://gitman.topolevsky.cloud" });
  assert.ok(absRepoHtml.includes('property="og:image" content="https://gitman.topolevsky.cloud/assets/og-image.jpg"'));
  assert.ok(absRepoHtml.includes('property="og:url" content="https://gitman.topolevsky.cloud/repos/acme-widget/"'));
  assert.ok(absRepoHtml.includes('rel="canonical" href="https://gitman.topolevsky.cloud/repos/acme-widget/"'));
});

test("store buildSite, saveStudy, removeStudy and validateStudyPaths manage site directory cleanly", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "study-site-"));
  const siteDir = path.join(tmpRoot, "site");
  const cacheDir = path.join(tmpRoot, "cache");
  const skillPath = path.join(tmpRoot, "skills", "useful-repos", "SKILL.md");
  try {
    const empty = buildSite(siteDir, { cacheDir, skillPath });
    assert.equal(empty.count, 0);
    assert.equal(empty.skillPath, skillPath);
    assert.ok(fs.existsSync(path.join(siteDir, "index.html")));
    assert.ok(fs.existsSync(path.join(siteDir, "assets", "style.css")));
    assert.ok(fs.existsSync(path.join(siteDir, "assets", "search.js")));
    assert.ok(fs.existsSync(path.join(siteDir, "assets", "favicon.svg")));
    assert.ok(fs.readFileSync(path.join(siteDir, "assets", "favicon.svg"), "utf8").startsWith("<svg"));
    assert.ok(fs.existsSync(path.join(siteDir, "assets", "og-image.jpg")));
    assert.ok(fs.existsSync(skillPath));

    fs.writeFileSync(path.join(siteDir, "CNAME"), "gitman.topolevsky.cloud\n", "utf8");
    const study = sampleStudy();
    const saved = saveStudy(study, siteDir, { cacheDir, skillPath });
    assert.equal(saved.count, 1);
    assert.ok(fs.existsSync(path.join(siteDir, "repos", "acme-widget", "index.html")));
    assert.ok(
      fs.readFileSync(path.join(siteDir, "index.html"), "utf8").includes("https://gitman.topolevsky.cloud/assets/og-image.jpg"),
    );
    assert.ok(
      fs
        .readFileSync(path.join(siteDir, "repos", "acme-widget", "index.html"), "utf8")
        .includes("https://gitman.topolevsky.cloud/assets/og-image.jpg"),
    );
    assert.equal(readCatalog(siteDir).items.length, 1);
    assert.ok(fs.readFileSync(skillPath, "utf8").includes("acme/widget"));

    const missing = validateStudyPaths(study, new Set(["src/index.ts", "src/scanner.ts"]));
    assert.deepEqual(missing, ["src/schema.ts"]);

    const removed = removeStudy("acme-widget", siteDir, { cacheDir, skillPath });
    assert.equal(removed.count, 0);
    assert.ok(!fs.existsSync(path.join(siteDir, "repos", "acme-widget")));
    assert.equal(readCatalog(siteDir).items.length, 0);
    assert.ok(!fs.readFileSync(skillPath, "utf8").includes("acme/widget"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("renderRepoCatalogSkill and syncGlobalSkill format catalog safely and allow opt-out", () => {
  const study = sampleStudy({
    summary: {
      headline: "Лінійка 1\nЛінійка 2 | з пайпом",
      overview: "Огляд",
      category: "CLI | DevTools",
      audience: ["Розробники"],
      tags: ["cli", "node"],
    },
  });
  const md = renderRepoCatalogSkill([study], "/tmp/demo-site");
  assert.ok(md.startsWith("---\nname: useful-repos\n"));
  assert.ok(md.includes("# Каталог вивчених GitHub-репозиторіїв"));
  assert.ok(md.includes("## Репозиторії (1)"));
  assert.ok(md.includes("[acme/widget](https://github.com/acme/widget)"));
  assert.ok(md.includes("CLI \\| DevTools"));
  assert.ok(md.includes("Лінійка 1 Лінійка 2 \\| з пайпом"));
  assert.ok(md.includes("`acme-widget.json`"));

  const disabled = syncGlobalSkill([study], "/tmp/demo-site", null);
  assert.equal(disabled.synced, false);
  assert.equal(disabled.path, null);
});
