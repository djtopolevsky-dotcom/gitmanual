# Repo Study Studio (`gitmanual`)

Локальний інструмент для детального вивчення будь-якого публічного GitHub-репозиторію та генерації автономного статичного сайту-довідника у директорії [`../site/`](../site/).

Проєкт перероблено так, щоб працювати **повністю локально**:
- **без зовнішніх LLM API-ключів** — глибокий аналіз вихідного коду виконує локальний AI-агент за регламентом [`STUDY_WORKFLOW.md`](STUDY_WORKFLOW.md);
- **без бази даних, авторизації та платежів** — панель керування працює виключно в режимі розробки (`NODE_ENV=development`);
- **автономний результат** — згенерований сайт у `../site/` складається лише зі статичних HTML, CSS, JS та JSON-файлів і відкривається напряму в браузері без сервера.

---

## Як це працює

1. **Підготовка репозиторію (`study:fetch` або через панель адміністратора).**
   - Парсить URL або `owner/repo` (`lib/github.ts`), отримує метадані та `commit SHA`.
   - Потоково завантажує вихідний код із `codeload.github.com` (`lib/inspection/archive.ts`) без клонування `.git`, відсіюючи `node_modules`, бінарники й lock-файли (із fallback на GitHub API для великих репозиторіїв).
   - Запускає статичний аналізатор (`lib/detect.ts`) для визначення стеку, рантаймів, пакетних менеджерів, сервісів і змінних `.env`.
   - Розпаковує файли у `.cache/repos/<slug>/files/` та зберігає `.cache/repos/<slug>/brief.json`.

2. **Дослідження коду AI-агентом.**
   - Агент читає `brief.json` і вихідні файли з `.cache/repos/<slug>/files/` за правилами [`STUDY_WORKFLOW.md`](STUDY_WORKFLOW.md).
   - Записує структурований опис функцій, архітектури та ключових файлів українською мовою у `../site/data/repos/<slug>.json` відповідно до Zod-схеми `RepoStudySchema` (`lib/study/types.ts`).

3. **Збірка статичного сайту (`site:build`).**
   - Валідує всі файли `../site/data/repos/*.json` за `RepoStudySchema` та звіряє згадані шляхи з `brief.json`.
   - Генерує статичну сторінку `../site/repos/<slug>/index.html`.
   - Оновлює каталог `../site/data/catalog.json`, стилі `../site/assets/style.css`, скрипт пошуку `../site/assets/search.js` та головну сторінку `../site/index.html`.

4. **Перегляд результату.**
   - Відкрийте `../site/index.html` безпосередньо у браузері або перейдіть на `http://localhost:3000/site` під час запущеного `npm run dev`.

---

## Вимоги та швидкий старт

Потрібен **Node.js 20.9+**.

```bash
cd gitmanual
npm install
cp .env.example .env.local   # опціонально: додайте GITHUB_TOKEN
npm run dev
```

Після запуску відкрийте <http://localhost:3000>.

---

## Команди (`package.json`)

| Команда | Призначення |
|---|---|
| `npm run dev` | Запускає локальний Next.js dev-сервер із панеллю адміністратора (`/`) та прев'ю статичного сайту (`/site`) |
| `npm run study:fetch -- <url>` | Завантажує та розпаковує репозиторій у `.cache/repos/<slug>/` і створює `brief.json` |
| `npm run site:build` | Валідує JSON у `../site/data/repos/` та повністю перезбирає статичний сайт `../site/` |
| `npm run site:remove -- <slug>` | Видаляє сторінку репозиторію з `../site/` і перезбирає каталог та `index.html` |
| `npm run typecheck` | Перевірка типів TypeScript (`tsc --noEmit`) |
| `npm test` | Запуск тестів (`tests/*.test.mts`) через вбудований test runner Node.js |
| `npm run build` | Продакшен-збірка Next.js |
| `npm start` | Запуск зібраного Next.js-сервера (панель і dev API у цьому режимі заблоковані) |

---

## Локальна панель адміністратора та Dev API

Панель адміністратора (`app/page.tsx`, `app/admin-panel.tsx`) і всі маршрути керування захищені перевіркою `lib/study/dev-guard.ts` і працюють **лише** при `NODE_ENV=development` (повертають HTTP `403` в іншому режимі).

### Маршрути інтерфейсу
- `/` — панель підготовки репозиторію за URL, копіювання команди для AI-агента, список кешованих та опублікованих проєктів, кнопки перезбірки HTML і видалення сторінок.
- `/site` (`app/site/[[...path]]/route.ts`) — локальний перегляд згенерованого статичного сайту `../site/`.

### API-ендпоінти
- `GET /api/admin/state` — повертає поточний `catalog.json`, список підготовлених репозиторіїв у кеші та `siteDir`.
- `POST /api/admin/fetch` — приймає `{ "url": "..." }`, виконує `fetchRepoForStudy` і повертає `brief` та шлях до кешу.
- `POST /api/admin/rebuild` — викликає `buildSite()` для перезбірки `../site/`.
- `DELETE /api/admin/pages?slug=<slug>` — видаляє сторінку репозиторію через `removeStudy(slug)` і перезбирає каталог.

---

## Конфігурація

Усі змінні середовища опціональні. Для локального використання достатньо налаштувань за замовчуванням (див. [`.env.example`](.env.example)).

| Змінна | Призначення |
|---|---|
| `GITHUB_TOKEN` | Опціонально: підвищує ліміт GitHub REST API з 60 до 5 000 запитів/год |
| `SITE_DIR` | Опціонально: шлях до директорії статичного сайту (за замовчуванням `../site`) |
| `STUDY_CACHE_DIR` | Опціонально: шлях до кешу розпакованих репозиторіїв (за замовчуванням `.cache/repos`) |

---

## Структура проєкту

```text
gitmanual/
├── app/
│   ├── page.tsx                  # Локальна панель адміністратора (лише dev-режим)
│   ├── admin-panel.tsx           # Клієнтський UI панелі керування
│   ├── layout.tsx / globals.css  # Кореневий макет і стилі панелі
│   ├── site/[[...path]]/route.ts # Прев'ю статичного сайту ../site/ на /site
│   └── api/admin/                # Dev API: state, fetch, rebuild, pages
├── lib/
│   ├── study/
│   │   ├── types.ts              # Zod-схеми RepoStudy, Catalog, RepoBrief
│   │   ├── fetch.ts              # Завантаження архіву/API fallback і запуск аналізу
│   │   ├── render.ts             # Генерація HTML, style.css і search.js для ../site/
│   │   ├── store.ts              # Збірка сайту, валідація шляхів, видалення сторінок
│   │   └── dev-guard.ts          # Обмеження доступу лише в NODE_ENV=development
│   ├── github.ts                 # Парсинг URL та клієнт GitHub REST API
│   ├── detect.ts                 # Статичне визначення стеку, сервісів і .env
│   ├── os.ts  readme.ts  hardware.ts  # Допоміжні правила статичного аналізу
│   └── inspection/archive.ts     # Потокове розпакування tar.gz з codeload.github.com
├── scripts/
│   ├── fetch-repo.ts             # CLI для study:fetch
│   ├── build-site.ts             # CLI для site:build
│   └── remove-repo.ts            # CLI для site:remove
├── tests/
│   ├── study.test.mts            # Тести схем, рендеру, XSS-захисту та store
│   ├── hardware.test.mts         # Тести визначення апаратних вимог
│   └── readme.test.mts           # Тести парсингу README і .env правил
├── STUDY_WORKFLOW.md             # Покроковий регламент аналізу для AI-агента
├── .env.example                  # Шаблон змінних середовища
└── package.json

../site/                          # Вихідний автономний статичний сайт
├── index.html                    # Головна сторінка каталогу з пошуком і фільтрами
├── assets/
│   ├── style.css
│   └── search.js
├── data/
│   ├── catalog.json              # Індекс опублікованих репозиторіїв
│   └── repos/<slug>.json         # Валідований JSON-опис кожного репозиторію
└── repos/<slug>/index.html       # Статична сторінка конкретного репозиторію
```

---

## Ліцензія

[MIT](LICENSE).
