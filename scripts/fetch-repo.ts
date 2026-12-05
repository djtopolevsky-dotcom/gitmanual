import { fetchRepoForStudy } from "../lib/study/fetch";

async function main() {
  const url = process.argv[2];
  if (!url) {
    console.error("Використання: npm run study:fetch -- <github-url>");
    process.exit(1);
  }

  const { brief, dir } = await fetchRepoForStudy(url);
  console.log(`Репозиторій підготовлено: ${brief.repoMeta.fullName}`);
  console.log(`Slug: ${brief.slug}`);
  console.log(`Джерело: ${brief.source} · Усього файлів: ${brief.fileCount} · Розпаковано: ${brief.unpackedCount}`);
  console.log(`Визначений стек: ${brief.detectedStack.stacks.join(", ") || "не визначено"}`);
  console.log(`Кеш: ${dir}`);
  console.log(
    `Далі: прочитайте brief.json та ключові файли у files/, запишіть site/data/repos/${brief.slug}.json і запустіть npm run site:build`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
