import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { RepoStudy } from "./types";

export const DEFAULT_SKILL_NAME = "useful-repos";

export function defaultSkillPath(): string {
  const override = process.env.SKILL_SYNC_PATH;
  if (override !== undefined) {
    const trimmed = override.trim();
    if (!trimmed || ["false", "0", "off"].includes(trimmed.toLowerCase())) {
      return "";
    }
    return path.resolve(trimmed);
  }
  return path.join(os.homedir(), ".gemini", "config", "skills", DEFAULT_SKILL_NAME, "SKILL.md");
}

function escapeCell(text: string): string {
  return text.replace(/[\r\n\t]+/g, " ").replace(/\|/g, "\\|").trim();
}

export function renderRepoCatalogSkill(studies: RepoStudy[], siteDir: string): string {
  const catalogPath = path.join(siteDir, "data", "catalog.json");
  const reposDir = path.join(siteDir, "data", "repos");

  const lines: string[] = [
    "---",
    `name: ${DEFAULT_SKILL_NAME}`,
    "description: >-",
    "  Personal catalog of studied open-source GitHub repositories (video editing,",
    "  AI video/audio/voice generation, screen recording, FFmpeg tooling, motion",
    "  graphics, agent skills). Use when the user asks to recommend, choose,",
    "  compare, install, or recall a repository or open-source tool from their",
    "  curated collection.",
    "---",
    "",
    "# Каталог вивчених GitHub-репозиторіїв",
    "",
    "> Цей файл генерується автоматично з каталогу вивчених репозиторіїв (`npm --prefix gitmanual run site:build` або `npm run skill:sync`). Не редагуйте його вручну.",
    "",
    `- **Усього репозиторіїв у каталозі:** ${studies.length}`,
    `- **Індекс каталогу:** \`${catalogPath}\``,
    `- **Повні картки репозиторіїв:** \`${reposDir}/<slug>.json\``,
    "",
    "## Як використовувати цей скіл",
    "",
    "1. Підбирай 1–3 найбільш релевантні репозиторії з таблиці нижче під задачу користувача, пояснюй чому вони підходять, додавай GitHub-посилання та коротко описуй стек.",
    `2. Якщо потрібні глибокі деталі (архітектура, фічі, змінні \`.env\`, ключові файли), прочитай повну картку \`${reposDir}/<slug>.json\` (якщо поточний workspace має доступ до цієї теки) або відкрий репозиторій.`,
    "3. Якщо користувач просить встановити чи налаштувати обраний репозиторій, запропонуй точні кроки встановлення на основі його стеку й офіційного README.",
    "",
    `## Репозиторії (${studies.length})`,
    "",
  ];

  if (studies.length === 0) {
    lines.push("_Каталог порожній. Додайте JSON-описи у `site/data/repos/` та виконайте `npm run site:build`._");
  } else {
    lines.push("| Репозиторій | Категорія | Опис | Стек і теги | Картка |");
    lines.push("|---|---|---|---|---|");
    for (const study of studies) {
      const repoLink = `[${escapeCell(study.repo.fullName)}](${study.repo.url})`;
      const category = escapeCell(study.summary.category);
      const headline = escapeCell(study.summary.headline);
      const stackAndTags = escapeCell([...study.techStack.stacks.slice(0, 4), ...study.summary.tags.slice(0, 4)].join(", "));
      const card = `\`${study.slug}.json\``;
      lines.push(`| ${repoLink} | ${category} | ${headline} | ${stackAndTags} | ${card} |`);
    }
  }

  return `${lines.join("\n")}\n`;
}

export function syncGlobalSkill(
  studies: RepoStudy[],
  siteDir: string,
  skillPath?: string | null,
): { synced: boolean; path: string | null; warning?: string } {
  const target = skillPath === undefined ? defaultSkillPath() : skillPath ?? "";
  if (!target) {
    return { synced: false, path: null };
  }

  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, renderRepoCatalogSkill(studies, siteDir), "utf8");
    return { synced: true, path: target };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      synced: false,
      path: target,
      warning: `Не вдалося оновити глобальний скіл (${target}): ${message}`,
    };
  }
}
