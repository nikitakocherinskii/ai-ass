# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Minimal Express 5 server written in TypeScript (`src/app.ts`, listens on port 3000). Package manager is pnpm (`packageManager: pnpm@10.23.0`), Node >= 24, ESM (`"type": "module"`).

## Commands

- `pnpm dev` — run the server in watch mode (`node --watch`, restarts on file changes)
- `pnpm start` — run the server once
- `pnpm typecheck` — type-check with `tsc` (no emit)
- `pnpm lint` / `pnpm lint:fix` — ESLint (type-aware)
- `pnpm format` / `pnpm format:check` — Prettier
- `pnpm check` — typecheck + lint + format check; run before finishing a change

There is no build step and no test runner yet.

## How TypeScript runs here

- No transpile step: Node executes `.ts` directly via built-in type stripping. Hence `erasableSyntaxOnly` + `verbatimModuleSyntax`: only erasable TS syntax (no `enum`, `namespace`, parameter properties), and type-only imports must use `import type` / inline `type` (ESLint enforces inline style).
- Relative imports use the `.ts` extension (`import { x } from "./foo.ts"`).
- `tsconfig.json` is strict beyond `strict`: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature` etc. — e.g. index access returns `T | undefined`, and `process.env` must be read as `process.env["X"]`.

## Two TypeScript versions (intentional)

- `typescript7` (alias of `typescript@7`, native compiler) provides the `tsc` binary used by `pnpm typecheck`.
- `typescript` is aliased to `@typescript/typescript6` because typescript-eslint's typed linting requires `typescript <6.1` and does not work with TS 7's native API. Don't "fix" this alias back to `typescript@7` — it breaks `pnpm lint`.

## Lint / format setup

- `eslint.config.js` (flat config): `@eslint/js` recommended + typescript-eslint `strictTypeChecked` + `stylisticTypeChecked` with `projectService`; `.js` files are linted without type info; `eslint-config-prettier` goes last so ESLint never fights Prettier.
- Prettier ignores `docs/` (hand-written markdown) and `pnpm-lock.yaml`.
