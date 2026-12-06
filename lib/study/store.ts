import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderFaviconSvg, renderHomePage, renderRepoPage, renderSearchScript, renderStyles } from "./render";
import { syncGlobalSkill } from "./skill";
import {
  CatalogSchema,
  RepoBriefSchema,
  RepoStudySchema,
  type Catalog,
  type CatalogEntry,
  type RepoStudy,
} from "./types";

const SAFE_SLUG = /^[a-z0-9][a-z0-9._-]*$/;

export function defaultSiteDir(): string {
  return process.env.SITE_DIR ? path.resolve(process.env.SITE_DIR) : path.resolve(process.cwd(), "..", "site");
}

export function defaultCacheDir(): string {
  return process.env.STUDY_CACHE_DIR
    ? path.resolve(process.env.STUDY_CACHE_DIR)
    : path.resolve(process.cwd(), ".cache", "repos");
}

export function assertSafeSlug(slug: string): string {
  if (!SAFE_SLUG.test(slug) || slug.includes("..")) {
    throw new Error(`Некоректний slug репозиторію: "${slug}".`);
  }
  return slug;
}

export function toCatalogEntry(study: RepoStudy): CatalogEntry {
  return {
    slug: study.slug,
    fullName: study.repo.fullName,
    url: study.repo.url,
    headline: study.summary.headline,
    overview: study.summary.overview,
    category: study.summary.category,
    language: study.repo.language,
    stars: study.repo.stars,
    stacks: study.techStack.stacks,
    tags: study.summary.tags,
    featureCount: study.features.length,
    analyzedAt: study.repo.analyzedAt,
  };
}

export function validateStudyPaths(study: RepoStudy, knownPaths: Set<string>): string[] {
  const missing = new Set<string>();
  const check = (p: string) => {
    if (p && !knownPaths.has(p)) missing.add(p);
  };
  for (const f of study.features) {
    for (const p of f.files) check(p);
  }
  for (const ep of study.architecture.entryPoints) check(ep.path);
  for (const comp of study.architecture.components) {
    for (const p of comp.files) check(p);
  }
  for (const kf of study.keyFiles) check(kf.path);
  return [...missing];
}

export function loadAllStudies(siteDir = defaultSiteDir()): RepoStudy[] {
  const reposDataDir = path.join(siteDir, "data", "repos");
  if (!fs.existsSync(reposDataDir)) return [];
  const entries = fs.readdirSync(reposDataDir).filter((f) => f.endsWith(".json"));
  const studies: RepoStudy[] = [];
  for (const file of entries) {
    const raw = fs.readFileSync(path.join(reposDataDir, file), "utf8");
    const parsed = RepoStudySchema.parse(JSON.parse(raw));
    assertSafeSlug(parsed.slug);
    studies.push(parsed);
  }
  studies.sort((a, b) => Date.parse(b.repo.analyzedAt) - Date.parse(a.repo.analyzedAt) || a.slug.localeCompare(b.slug));
  return studies;
}

export function readCatalog(siteDir = defaultSiteDir()): Catalog {
  const catalogPath = path.join(siteDir, "data", "catalog.json");
  if (!fs.existsSync(catalogPath)) {
    return { updatedAt: new Date().toISOString(), items: [] };
  }
  const raw = fs.readFileSync(catalogPath, "utf8");
  return CatalogSchema.parse(JSON.parse(raw));
}

export function detectSiteUrl(siteDir: string, explicitUrl?: string): string | undefined {
  const fromArgOrEnv = (explicitUrl ?? process.env.SITE_URL)?.trim();
  if (fromArgOrEnv) {
    const withScheme = /^https?:\/\//i.test(fromArgOrEnv) ? fromArgOrEnv : `https://${fromArgOrEnv}`;
    return withScheme.replace(/\/+$/, "");
  }

  const cnamePath = path.join(siteDir, "CNAME");
  if (!fs.existsSync(cnamePath)) return undefined;
  const firstLine = fs
    .readFileSync(cnamePath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return undefined;
  const withScheme = /^https?:\/\//i.test(firstLine) ? firstLine : `https://${firstLine}`;
  return withScheme.replace(/\/+$/, "");
}

function resolveOgImageSource(): string | null {
  const candidates = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "assets", "og-image.jpg"),
    path.resolve(process.cwd(), "lib", "study", "assets", "og-image.jpg"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function buildSite(
  siteDir = defaultSiteDir(),
  opts: { cacheDir?: string; skillPath?: string | null; siteUrl?: string } = {},
): { count: number; slugs: string[]; siteDir: string; warnings: string[]; skillPath: string | null } {
  const assetsDir = path.join(siteDir, "assets");
  const dataReposDir = path.join(siteDir, "data", "repos");
  const reposHtmlDir = path.join(siteDir, "repos");

  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(dataReposDir, { recursive: true });
  fs.mkdirSync(reposHtmlDir, { recursive: true });

  fs.writeFileSync(path.join(assetsDir, "style.css"), renderStyles(), "utf8");
  fs.writeFileSync(path.join(assetsDir, "search.js"), renderSearchScript(), "utf8");
  fs.writeFileSync(path.join(assetsDir, "favicon.svg"), renderFaviconSvg(), "utf8");
  const ogSrc = resolveOgImageSource();
  if (ogSrc) {
    fs.copyFileSync(ogSrc, path.join(assetsDir, "og-image.jpg"));
  }

  const siteUrl = detectSiteUrl(siteDir, opts.siteUrl);
  const studies = loadAllStudies(siteDir);
  const activeSlugs = new Set(studies.map((s) => s.slug));
  const warnings: string[] = [];
  const cacheDir = opts.cacheDir ?? defaultCacheDir();

  for (const study of studies) {
    const outDir = path.join(reposHtmlDir, study.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), renderRepoPage(study, { siteUrl }), "utf8");

    const briefPath = path.join(cacheDir, study.slug, "brief.json");
    if (fs.existsSync(briefPath)) {
      try {
        const brief = RepoBriefSchema.parse(JSON.parse(fs.readFileSync(briefPath, "utf8")));
        const missing = validateStudyPaths(study, new Set(brief.paths));
        if (missing.length) {
          warnings.push(`${study.slug}: не знайдено у дереві репо: ${missing.join(", ")}`);
        }
      } catch {
        // Невалідний кеш не повинен зривати збірку статичного сайту
      }
    }
  }

  for (const dir of fs.readdirSync(reposHtmlDir, { withFileTypes: true })) {
    if (dir.isDirectory() && !activeSlugs.has(dir.name)) {
      fs.rmSync(path.join(reposHtmlDir, dir.name), { recursive: true, force: true });
    }
  }

  const catalog: Catalog = {
    updatedAt: new Date().toISOString(),
    items: studies.map(toCatalogEntry),
  };

  fs.writeFileSync(path.join(siteDir, "data", "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
  fs.writeFileSync(path.join(siteDir, "index.html"), renderHomePage(catalog, { siteUrl }), "utf8");

  const skillSync = syncGlobalSkill(studies, siteDir, opts.skillPath);
  if (skillSync.warning) {
    warnings.push(skillSync.warning);
  }

  return {
    count: studies.length,
    slugs: studies.map((s) => s.slug),
    siteDir,
    warnings,
    skillPath: skillSync.synced ? skillSync.path : null,
  };
}

export function saveStudy(
  study: RepoStudy,
  siteDir = defaultSiteDir(),
  opts: { cacheDir?: string; skillPath?: string | null; siteUrl?: string } = {},
) {
  const valid = RepoStudySchema.parse(study);
  assertSafeSlug(valid.slug);
  const dataReposDir = path.join(siteDir, "data", "repos");
  fs.mkdirSync(dataReposDir, { recursive: true });
  fs.writeFileSync(path.join(dataReposDir, `${valid.slug}.json`), `${JSON.stringify(valid, null, 2)}\n`, "utf8");
  return buildSite(siteDir, opts);
}

export function removeStudy(
  slug: string,
  siteDir = defaultSiteDir(),
  opts: { cacheDir?: string; skillPath?: string | null; siteUrl?: string } = {},
) {
  const safe = assertSafeSlug(slug);
  const jsonPath = path.join(siteDir, "data", "repos", `${safe}.json`);
  const htmlDir = path.join(siteDir, "repos", safe);
  if (fs.existsSync(jsonPath)) fs.rmSync(jsonPath, { force: true });
  if (fs.existsSync(htmlDir)) fs.rmSync(htmlDir, { recursive: true, force: true });
  return buildSite(siteDir, opts);
}
