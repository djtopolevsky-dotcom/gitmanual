import { buildSite } from "../lib/study/store";

const result = buildSite();
console.log(`Зібрано статичний сайт у ${result.siteDir}`);
console.log(`Сторінок репозиторіїв: ${result.count}${result.slugs.length ? ` (${result.slugs.join(", ")})` : ""}`);
if (result.skillPath) {
  console.log(`Оновлено глобальний скіл: ${result.skillPath}`);
}
if (result.warnings.length) {
  console.warn("Попередження щодо шляхів файлів:");
  for (const w of result.warnings) console.warn(`- ${w}`);
}
