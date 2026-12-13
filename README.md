# ai-ass

Минимальный HTTP-сервер на **Express 5** и **TypeScript**. TypeScript выполняется напрямую в Node.js (type stripping), без шага сборки.

## Требования

- Node.js >= 24
- pnpm 10 (`corepack enable` подтянет версию из `packageManager`)

## Быстрый старт

```sh
pnpm install
cp .env.example .env   # и впиши GEMINI_API_KEY
pnpm dev               # http://localhost:3000, перезапуск при изменениях
```

Переменные окружения читаются из `.env` встроенным флагом Node `--env-file-if-exists` (dotenv не нужен). `.env` в git не коммитится.

## Скрипты

| Команда                             | Что делает                             |
| ----------------------------------- | -------------------------------------- |
| `pnpm dev`                          | запуск в watch-режиме (`node --watch`) |
| `pnpm start`                        | обычный запуск                         |
| `pnpm typecheck`                    | проверка типов (`tsc`, без emit)       |
| `pnpm lint` / `pnpm lint:fix`       | ESLint с type-aware правилами          |
| `pnpm format` / `pnpm format:check` | Prettier                               |
| `pnpm check`                        | typecheck + lint + format check        |

## Структура

```
src/app.ts             точка входа сервера
src/gemini.ts          клиент Gemini (@google/genai), ключ из GEMINI_API_KEY
data/docs/             документация будущего SaaS-продукта (данные для RAG)
eslint.config.js       ESLint (flat config, typescript-eslint strictTypeChecked)
tsconfig.json          строгий TS-конфиг, только type-check
.claude/settings.json  хуки Claude Code
.claude/hooks/         скрипты хуков
```

## Особенности TypeScript

- Node запускает `.ts` напрямую, поэтому разрешён только «стираемый» синтаксис: без `enum`, `namespace`, parameter properties. Типы импортируются через `import type` или `import { type X }`.
- Относительные импорты пишутся с расширением `.ts`: `import { foo } from "./foo.ts"`.
- Установлены две версии TypeScript: `typescript7` даёт `tsc` для `pnpm typecheck`, а `typescript` — это алиас TS 6. Он нужен typescript-eslint, который пока не поддерживает API TS 7.

## Хуки Claude Code

В `.claude/settings.json` настроены хуки для работы с [Claude Code](https://claude.com/claude-code):

- **PreToolUse / Bash** (`.claude/hooks/guard-bash.ts`) блокирует `rm -rf` во всех вариантах флагов, force push (`--force`, `-f`, `--force-with-lease`, `+refspec`) и push в `main`/`master`, в том числе `git push` с текущей ветки `main`.
- **PostToolUse / Edit|Write** (`.claude/hooks/check-file.ts`) после каждой правки форматирует файл Prettier, а для `.ts`/`.js` запускает ESLint по файлу и `tsc` по проекту. Найденные ошибки возвращаются Claude, чтобы он их исправил.
