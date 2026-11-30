# Cloudflare Pages: статика на Pages, бот на Python-хосте

Cloudflare Pages умеет раздавать только статику. Python-бот, база и FastAPI
остаются на Bothost (или другом хосте). Pages раздаёт `web/`, а запросы
`/api/*` через Pages Function незаметно проксируются на бэкенд.

В репозитории уже лежат:

- `functions/api/[[path]].js` — прокси `/api/*` на `BOT_ORIGIN`;
- `web/_routes.json` — в Functions уходят только `/api` и `/api/*`.

Если `BOT_ORIGIN` не задан или бэкенд недоступен, мини-апп не показывает
ошибку: он открывается и работает на встроенных данных (сделки хранятся в
браузере). Реальный бэкенд нужен только для общих сделок, баланса и бота.

## 1. Создать проект Pages

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git**.
2. Выбрать репозиторий с проектом.
3. Production branch: `main`.
4. Framework preset: **None**.
5. Build command: оставить пустым (или `exit 0`).
6. Build output directory: `web`.
7. Root directory: оставить пустым (корень репозитория).

## 2. Переменная BOT_ORIGIN (необязательно)

Переменная нужна только если есть живой Python-бэкенд. В проекте Pages:
**Settings → Variables and Secrets → Production**:

```env
BOT_ORIGIN=https://<домен-бота>
```

Без завершающего `/`. Это адрес, где реально работает FastAPI и бот.
После добавления переменной сделать **Retry deployment** / новый деплой.
Без переменной приложение работает локально, без общей базы.

## 3. Проверить

После сборки открыть:

```text
https://<project>.pages.dev/api/health
```

Должно вернуться что-то вроде `{"ok":true}`. Если вернулось
`BOT_ORIGIN is not configured`, значит переменная не задана — приложение
всё равно откроется и будет работать локально.

Затем проверить страницы:

```text
https://<project>.pages.dev/
https://<project>.pages.dev/app/
https://<project>.pages.dev/market/
https://<project>.pages.dev/pay/
```

## 4. Переключить бота на Pages

На хосте с ботом (Bothost) добавить/изменить:

```env
WEBAPP_URL=https://<project>.pages.dev/app/
MARKET_URL=https://<project>.pages.dev/market/
```

`PUBLIC_URL` можно оставить адресом бэкенда — вебхуки Crypto Pay тогда идут
напрямую на Python-хост. Если `PUBLIC_URL` не задан, Bothost определит его сам.

Перезапустить контейнер. Бот при старте поставит Menu Button на `WEBAPP_URL`.
Mini App, маркет, ссылки-приглашения и страница оплаты будут открываться с
домена Pages, а API — уходить на бэкенд через прокси.

## 5. Свой домен (необязательно)

Pages → **Custom domains** → добавить домен и DNS-запись. После этого
использовать его в `WEBAPP_URL` и `MARKET_URL`.

Telegram требует HTTPS — Pages даёт его автоматически.

## Ограничения и нюансы

- Free-план Pages Functions: 100 000 запросов в день. Для мини-аппа этого
  обычно хватает; при росте можно перейти на Workers Paid или прямой API.
- Каждый `/api/*`-запрос — один вызов Function. Статика (`/app/`, `/market/`,
  `/assets/`, `/static/`) идёт напрямую, без Functions.
- Размер репозитория `web/` — около 4 700 файлов и 38 МБ, лимиты Pages
  (20 000 файлов, 25 МБ на файл) не превышены.
- Страницы `/app`, `/market`, `/pay` должны открываться с завершающим `/`.
- Если нужен прямой cross-origin доступ без прокси, в FastAPI уже стоит
  `allow_origins=["*"]`, но тогда `app.js`, `market`, `orders.js` и
  `landing.js` придётся перевести на настраиваемый `API_BASE`. Прокси проще:
  фронтенд не меняется.

## Альтернатива: уже готовый Worker

В `deploy/workers/` лежит Worker `hdfhdfb` с той же схемой: он раздаёт `web/`
и проксирует `/api/*` и `/health` на `BOT_ORIGIN`. Если Pages не нужен,
можно задеплоить его через Workers Builds (root directory: `deploy/workers`,
deploy command: `npx wrangler deploy`) и использовать
`https://hdfhdfb.m44763294.workers.dev`.
