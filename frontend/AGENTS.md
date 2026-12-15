# Repository Guidelines

## Project Structure & Module Organization

This repository is a Vite + React + TypeScript frontend.

- `src/` contains the application code.
- `src/main.tsx` bootstraps the app.
- `src/App.tsx` is the main UI entry point.
- `src/*.css` holds global and component styles.
- `src/assets/` stores static images and other imported assets.
- `public/` is for files served as-is by Vite.
- `README.md` is the main place for repo-level usage notes.

## Key Features

- **Landing, Pricing & Legal Pages**: `/` landing overview with 1-click sample report demo, `/app` analyzer workspace, `/pricing` tier preview, and `/privacy` + `/terms`.
- **Upload & Analyze**: Drag and drop PDF contracts for risk extraction with live SSE stage progress.
- **Auto-Redlining (Rewrite)**: Users can automatically rewrite high-risk clauses to be more neutral.
- **Contract Chat**: Users can open the sidebar to ask questions about the analyzed contract.

Keep feature code close to the UI that uses it. Prefer small, focused components over large monoliths.

## Build, Test, and Development Commands

Run commands from the repository root. Use `make` as the primary workflow; it wraps `pnpm`.

- `make install`: install dependencies with `pnpm install`.
- `make dev`: start the local Vite dev server.
- `make build`: type-check and produce a production build.
- `make lint`: run ESLint across the project.
- `make format`: format the codebase.
- `make preview`: serve the built app locally.
- `make clean`: remove generated artifacts and install state.

## Coding Style & Naming Conventions

Use TypeScript and React functional components. Follow the existing ESLint configuration in `eslint.config.js`.

- Use 2-space indentation in frontend source files.
- Prefer `PascalCase` for components and `camelCase` for variables, functions, and hooks.
- Name assets descriptively, such as `hero.png` or `contract-preview.svg`.
- Keep CSS classes and file names consistent with the feature they support.

## Testing Guidelines

Unit tests for API validation, error mapping, and diff utilities live under `tests/` (`tests/contractUtils.test.ts`) and run with Node's built-in test runner (`node --test tests/*.test.ts` or `pnpm test`).

- At minimum, run `make build`, `make lint`, and `pnpm test` before opening a PR.
- Add tests for new behavior when practical, especially for stateful UI or data handling.

## Commit & Pull Request Guidelines

Recent commits use short, imperative subjects such as `fix: ...`, `feat: ...`, and `Update ...`.

- Keep commit messages focused on one change.
- Write PR descriptions that explain what changed and why.
- Link related issues when applicable.
- Include screenshots or short videos for visible UI changes.

## Configuration & Asset Notes

Do not commit secrets or environment-specific values. Keep static assets in `src/assets/` or `public/` depending on whether they are imported or served directly.

There is no dedicated frontend `docs/` tree in this repo today. If you add one later, keep it short and focused on UI-specific setup or design notes.
