import { removeStudy } from "../lib/study/store";

const slug = process.argv[2];
if (!slug) {
  console.error("Використання: npm run site:remove -- <owner-repo>");
  process.exit(1);
}

const result = removeStudy(slug);
console.log(`Видалено "${slug}". Залишилось сторінок: ${result.count}`);
if (result.skillPath) {
  console.log(`Оновлено глобальний скіл: ${result.skillPath}`);
}
