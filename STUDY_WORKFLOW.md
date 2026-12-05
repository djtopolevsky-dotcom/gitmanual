# Регламент вивчення репозиторію (для локального AI-агента)

Цей документ описує точний порядок дій, за яким AI-агент (Antigravity) досліджує будь-який GitHub-репозиторій за його URL і додає готову статичну інформаційну сторінку на сайт `../site/`.

Зовнішні LLM API-ключі не потрібні — весь аналіз коду виконує сам агент локально.

---

## Крок 1. Завантажити й розпакувати репозиторій у локальний кеш

Запустіть у директорії `gitmanual/`:

```bash
npm run study:fetch -- <URL_репозиторію>
```

Скрипт:
- отримає метадані та `commit SHA` через GitHub API;
- завантажить архів вихідного коду з `codeload.github.com` у пам'ять (без клонування `.git`, із автоматичним відсіюванням `node_modules`, бінарників і lock-файлів);
- запустить статичний аналізатор `lib/detect.ts` (стек, рантайми, пакетні менеджери, сервіси, змінні `.env`);
- розпакує текстові файли у `gitmanual/.cache/repos/<slug>/files/` і створить `gitmanual/.cache/repos/<slug>/brief.json`.

---

## Крок 2. Дослідити вихідний код

1. Прочитайте `gitmanual/.cache/repos/<slug>/brief.json`:
   - зверніть увагу на `repoMeta`, `branch`, `commit`, `detectedStack` та повне дерево шляхів `paths`.
2. Прочитайте ключові файли у `gitmanual/.cache/repos/<slug>/files/`:
   - `README*` і головні конфіги (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Dockerfile`, `docker-compose.yml` тощо);
   - **обов'язково** точки входу та реальний вихідний код основних модулів (`src/`, `lib/`, `app/`, `cmd/`, `pkg/`, роути API, CLI-команди, головні класи/функції).
3. Спирайтеся лише на факти, які безпосередньо бачите у прочитаних файлах. Усі шляхи файлів (`files`, `entryPoints`, `keyFiles`) повинні точно збігатися зі шляхами в `brief.json`.

---

## Крок 3. Записати результат аналізу у JSON

Створіть файл `/Users/kostantinkrivula/Desktop/manual/site/data/repos/<slug>.json`, який відповідає схемі `RepoStudySchema` з `gitmanual/lib/study/types.ts`.

Усі описові тексти пишіть **українською мовою**, чітко і зрозуміло:
- `slug` — точний `slug` з `brief.json`;
- `repo` — метадані з `brief.json` (`fullName`, `owner`, `name`, `url: repoMeta.htmlUrl`, `homepage`, `description`, `language`, `license`, `stars`, `topics`, `defaultBranch: branch`, `commit`, `pushedAt`, `analyzedAt: new Date().toISOString()`);
- `summary` — `headline` (1 речення, суть проєкту), `overview` (розгорнутий огляд призначення), `category` (напр. `Веб-фреймворк`, `CLI-утиліта`, `AI-агент`, `Бібліотека`, `DevTools`), `audience`, `tags`;
- `features` — **головний розділ**: перелік основних функцій проєкту з полями `name`, `summary` (що робить), `howItWorks` (як саме це реалізовано в коді), `files` (реальні шляхи файлів) і опціонально `highlights`;
- `architecture` — `overview`, `entryPoints` (`path`, `role`), `components` (`name`, `role`, `files`), `dataFlow` (покроковий потік виконання);
- `keyFiles` — карта найважливіших файлів і їх ролей;
- `techStack` — фактичний стек із `brief.json` (`detectedStack`), за потреби доповнений знайденими бібліотеками.

---

## Крок 4. Зібрати статичний сайт і перевірити результат

Запустіть у директорії `gitmanual/`:

```bash
npm run site:build
```

Скрипт:
1. Перевірить усі JSON-файли в `site/data/repos/` за `RepoStudySchema` та звірить шляхи з `brief.json`.
2. Згенерує статичну сторінку `/Users/kostantinkrivula/Desktop/manual/site/repos/<slug>/index.html`.
3. Оновить `/Users/kostantinkrivula/Desktop/manual/site/data/catalog.json` та головну сторінку `/Users/kostantinkrivula/Desktop/manual/site/index.html`.
4. Автоматично оновить глобальний скіл `~/.gemini/config/skills/useful-repos/SKILL.md` актуальним переліком усіх вивчених репозиторіїв.

Після успішного виконання надайте користувачеві клікабельні посилання на нову сторінку репозиторію та на оновлену головну сторінку сайту.
