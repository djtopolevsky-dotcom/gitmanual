import { isDevMode } from "@/lib/study/dev-guard";
import { listCachedRepos } from "@/lib/study/fetch";
import { defaultSiteDir, readCatalog } from "@/lib/study/store";
import { AdminPanel } from "./admin-panel";

export const dynamic = "force-dynamic";

export default function HomePage() {
  if (!isDevMode()) {
    return (
      <main className="wrap main">
        <section className="panel">
          <h1>Лише для локальної розробки</h1>
          <p className="muted">
            Ця панель адміністратора працює виключно в режимі <code>NODE_ENV=development</code> (<code>npm run dev</code>). Готовий статичний сайт зберігається окремо в папці <code>site/</code>.
          </p>
        </section>
      </main>
    );
  }

  const siteDir = defaultSiteDir();
  const catalog = readCatalog(siteDir);
  const cached = listCachedRepos();

  return <AdminPanel initialCatalog={catalog} initialCached={cached} siteDir={siteDir} />;
}
