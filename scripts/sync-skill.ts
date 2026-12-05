import { syncGlobalSkill } from "../lib/study/skill";
import { defaultSiteDir, loadAllStudies } from "../lib/study/store";

const siteDir = defaultSiteDir();
const studies = loadAllStudies(siteDir);
const result = syncGlobalSkill(studies, siteDir);

if (result.warning) {
  console.error(result.warning);
  process.exit(1);
}

if (result.synced && result.path) {
  console.log(`Оновлено глобальний скіл (${studies.length} репозиторіїв): ${result.path}`);
} else {
  console.log("Синхронізацію глобального скілу вимкнено через SKILL_SYNC_PATH.");
}
