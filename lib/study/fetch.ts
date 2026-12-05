import fs from "node:fs";
import path from "node:path";
import { analyze, inFolder, mainSubfolder, presentPaths, selectFiles } from "../detect";
import { getFiles, getHeadSha, getRepoMeta, getTree, GitHubError, parseRepoUrl, type RepoMeta, type TreeEntry } from "../github";
import { download } from "../inspection/archive";
import { defaultCacheDir } from "./store";
import { slugOf, type RepoBrief } from "./types";

function safeWriteRepoFile(filesRoot: string, relPath: string, content: string): boolean {
  const cleanRel = relPath.replace(/^\/+/, "");
  if (!cleanRel || cleanRel.includes("\u0000")) return false;
  const resolvedRoot = path.resolve(filesRoot);
  const target = path.resolve(resolvedRoot, cleanRel);
  if (target !== resolvedRoot && !target.startsWith(`${resolvedRoot}${path.sep}`)) {
    return false;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
  return true;
}

function buildEntries(paths: string[], files: Record<string, string>): TreeEntry[] {
  return paths.map((p) => ({ path: p, size: Buffer.byteLength(files[p] ?? "", "utf8") }));
}

function runStaticDetect(
  owner: string,
  name: string,
  language: string | null,
  description: string | null,
  paths: string[],
  files: Record<string, string>,
) {
  const entries = buildEntries(paths, files);
  const workdir = mainSubfolder(entries);
  const sub = workdir ? inFolder(entries, workdir) : [];
  const subFiles = workdir
    ? Object.fromEntries(
        Object.entries(files)
          .filter(([p]) => p.startsWith(`${workdir}/`))
          .map(([p, t]) => [p.slice(workdir.length + 1), t]),
      )
    : {};
  const rootFiles = Object.fromEntries(Object.entries(files).filter(([p]) => !p.includes("/") || !workdir || !p.startsWith(`${workdir}/`)));
  const asRoot = workdir ? { ...rootFiles, ...subFiles } : files;

  const analysis = workdir
    ? analyze(
        { owner, repo: name },
        asRoot,
        new Set([...presentPaths(entries), ...presentPaths(sub)]),
        [...paths.filter((p) => !p.includes("/")), ...sub.map((e) => e.path)],
        language,
        description,
        { workdir, treePaths: paths },
      )
    : analyze({ owner, repo: name }, files, presentPaths(entries), paths, language, description);

  return {
    stacks: analysis.stacks,
    runtimes: analysis.runtimes.map((r) => (r.detail ? `${r.name} ${r.detail}` : r.name)),
    packageManagers: analysis.packageManagers.map((p) => p.name),
    services: analysis.services.map((s) => s.name),
    envVars: analysis.envVars.map((e) => ({
      name: e.name,
      secret: e.secret,
      optional: Boolean(e.optional),
    })),
  };
}

export async function fetchRepoForStudy(
  inputUrl: string,
  opts: { cacheDir?: string } = {},
): Promise<{ brief: RepoBrief; dir: string }> {
  const ref = parseRepoUrl(inputUrl);
  if (!ref) {
    throw new Error(`Некоректне посилання на GitHub-репозиторій: "${inputUrl}". Очікується URL виду https://github.com/owner/repo або owner/repo.`);
  }

  let meta: RepoMeta | null = null;
  let rateLimited = false;
  try {
    meta = await getRepoMeta(ref);
  } catch (err) {
    if (err instanceof GitHubError && (err.status === 403 || err.status === 429)) {
      rateLimited = true;
    } else {
      throw err;
    }
  }

  if (meta?.private) {
    throw new Error(`Репозиторій ${meta.fullName} є приватним або недоступним без токена доступу.`);
  }

  const fullName = meta?.fullName ?? `${ref.owner}/${ref.repo}`;
  const branch = ref.ref ?? meta?.defaultBranch ?? "HEAD";
  const sha = meta ? await getHeadSha(ref, branch).catch(() => null) : null;
  const [owner, name] = fullName.split("/");
  const slug = slugOf(owner, name);

  let source: "archive" | "api-fallback" = "archive";
  let files: Record<string, string> = {};
  let paths: string[] = [];
  let skipped: RepoBrief["skipped"] = [];

  const snap = await download(fullName, sha ?? branch, meta?.sizeKb ?? 0);
  if (snap) {
    files = snap.files;
    paths = snap.paths;
    skipped = snap.skipped;
  } else if (rateLimited || !meta) {
    throw new Error("GitHub API вичерпав ліміт запитів і не вдалося завантажити архів із codeload.github.com. Додайте GITHUB_TOKEN у .env.local.");
  } else {
    source = "api-fallback";
    const tree = await getTree(ref, branch);
    paths = tree.entries.map((e) => e.path);
    const picked = selectFiles(tree.entries);
    files = await getFiles(ref, branch, picked);
    const workdir = mainSubfolder(tree.entries);
    if (workdir) {
      const sub = inFolder(tree.entries, workdir);
      const subPicked = selectFiles(sub).filter((e) => !/^readme(\.\w+)?$/i.test(e.path));
      if (subPicked.length) {
        const subFiles = await getFiles(
          ref,
          branch,
          subPicked.map((e) => ({ ...e, path: `${workdir}/${e.path}` })),
        );
        files = { ...files, ...subFiles };
      }
    }
    skipped = [
      {
        reason: "API fallback: завантажено лише ключові файли конфігурації та README (репозиторій перевищив ліміт архіву)",
        count: Math.max(0, paths.length - Object.keys(files).length),
        examples: [],
      },
    ];
  }

  const repoMeta: RepoBrief["repoMeta"] = meta
    ? {
        fullName: meta.fullName,
        description: meta.description,
        defaultBranch: meta.defaultBranch,
        language: meta.language,
        stars: meta.stars,
        license: meta.license,
        htmlUrl: meta.htmlUrl,
        pushedAt: meta.pushedAt,
        topics: meta.topics,
        archived: meta.archived,
        homepage: meta.homepage,
        sizeKb: meta.sizeKb,
      }
    : {
        fullName,
        description: null,
        defaultBranch: branch === "HEAD" ? "main" : branch,
        language: null,
        stars: 0,
        license: null,
        htmlUrl: `https://github.com/${fullName}`,
        pushedAt: new Date().toISOString(),
        topics: [],
        archived: false,
        homepage: null,
        sizeKb: 0,
      };

  const detectedStack = runStaticDetect(owner, name, repoMeta.language, repoMeta.description, paths, files);

  const cacheDir = opts.cacheDir ?? defaultCacheDir();
  const repoCacheDir = path.join(cacheDir, slug);
  const filesRoot = path.join(repoCacheDir, "files");
  fs.rmSync(filesRoot, { recursive: true, force: true });
  fs.mkdirSync(filesRoot, { recursive: true });

  let unpackedCount = 0;
  for (const [relPath, text] of Object.entries(files)) {
    if (safeWriteRepoFile(filesRoot, relPath, text)) {
      unpackedCount++;
    }
  }

  const brief: RepoBrief = {
    slug,
    fetchedAt: new Date().toISOString(),
    repoMeta,
    branch: repoMeta.defaultBranch,
    commit: sha,
    source,
    fileCount: paths.length,
    unpackedCount,
    skipped,
    detectedStack,
    paths,
  };

  fs.mkdirSync(repoCacheDir, { recursive: true });
  fs.writeFileSync(path.join(repoCacheDir, "brief.json"), `${JSON.stringify(brief, null, 2)}\n`, "utf8");

  return { brief, dir: repoCacheDir };
}

export function listCachedRepos(cacheDir = defaultCacheDir()): RepoBrief[] {
  if (!fs.existsSync(cacheDir)) return [];
  const items: RepoBrief[] = [];
  for (const entry of fs.readdirSync(cacheDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const briefPath = path.join(cacheDir, entry.name, "brief.json");
    if (!fs.existsSync(briefPath)) continue;
    try {
      items.push(JSON.parse(fs.readFileSync(briefPath, "utf8")) as RepoBrief);
    } catch {
      // ignore corrupted cache entries
    }
  }
  items.sort((a, b) => Date.parse(b.fetchedAt) - Date.parse(a.fetchedAt));
  return items;
}
