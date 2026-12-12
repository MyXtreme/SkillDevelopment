# MyX Development Rules

## Communication & Token Economy

- Be terse, skip filler, and show only relevant code diffs.
- Never repeat entire files unless explicitly requested.
- State file paths clearly before showing diffs.

## Repository

pnpm + Turborepo monorepo. Each MyX experience is its own app; everything
the apps repeat is a shared `@myx/*` package, consumed as TypeScript source.

```
apps/myxtype/          MyXtype (typing). Future: myxread, myxrecall, myxevoke
packages/typing-core/  typing domain: model, recording, metrics, insights (no React)
packages/ui/           presentational components + design tokens/themes CSS
packages/hooks/        generic React hooks (DOM, focus, disclosure, listbox...)
packages/input/        keyboard input manager
packages/shell/        MyX frame (nav/footer), layout + preferences Redux state
packages/utils/        pure helpers: math, search, stats, formatting
tooling/               shared tsconfig and ESLint config
services/api/          Go + PostgreSQL + Redis API (planned)
```

Commands (from the root): `pnpm dev`, `pnpm check` (typecheck, lint, test,
build), or `pnpm turbo run <task> --filter <package>`. Run `pnpm check`
before finishing a task.

## Architecture rules

- **Components are presentational.** They render props or the return value
  of one view hook. No effects, DOM measuring, domain maths or store access
  in a `.tsx` component.
- **View hooks orchestrate.** A `useXxx` hook reads state (selectors), calls
  generic hooks, then pure helpers in order, and returns values and
  callbacks. It knows the flow, not how each helper computes.
- **Helpers are pure and single-purpose.** No React, no globals; they know
  their own task, not the wider flow. Put them next to the feature
  (`*Model.ts`, `*Layout.ts`) or in a package when shared.
- **Dependency direction:** apps → shell → ui → hooks → utils;
  apps → typing-core → utils; input → hooks. Packages never import apps.
  `typing-core` and `utils` never import React (ESLint enforces this).
- **Shared only when shared:** move code into a package when a second app
  (or a clearly generic concern) needs it. No catch-all folders.
- CSS Modules colocated with their component; global tokens and themes live
  in `@myx/ui/styles.css`, app-only tokens in the app's `styles/`.
- Icons: `lucide-react`.

## State (Redux Toolkit)

- App-wide and cross-component state lives in slices with typed selectors
  (`store/hooks.ts`: `useAppSelector`, `useAppDispatch`). No React Context
  stores.
- Cross-slice flow lives in one listener file per app (`store/listeners.ts`);
  slices stay unaware of each other.
- Every app builds its store with the shell's `createMyxStore({ reducers,
  persisted, prepend })` and mounts with `mountMyxApp(store, <App />)`; the
  shell state (layout, preferences, settings) is never rebuilt per app.
- Persisted preferences go through the shell's `PreferenceStorage`
  (`createMyxStore({ persisted })`); always sanitise what storage returns.
- Settings: the shell owns the overlay and its General section (shell
  state only). An app passes its own sections as `<MyxShell settings>`,
  built from `SettingsSection` / `SettingRow` and `@myx/ui` `Select` /
  `Toggle`; they change only that app's slices.
- Per-keystroke state (typed text, recorder, timers) stays out of the store;
  dispatch lifecycle transitions only.

## Typing domain

- `@myx/typing-core/metrics` is **authoritative**: the Go API will recompute
  it from the uploaded raw `TypingSession`. Keep it deterministic and
  framework-free; never trust client-computed metrics server-side.
- `insights/` is client-only view data (replay, timeline, rhythm).
- Golden fixtures in `packages/typing-core/test/fixtures` pin the analysis
  output. A change that alters them is a metric change: make it on purpose,
  in its own commit, and review the diff.
- Activities (measure, practice, compete, explore) are definitions in
  `apps/myxtype/src/features/activities`; configuration belongs to them.

## Current focus

Stabilise MyXtype V1 (results UX, activity configs, polish) while keeping
the packages ready for the next apps and the backend.
