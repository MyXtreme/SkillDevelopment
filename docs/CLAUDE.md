# MyXtype Development Rules

## Communication & Token Economy

- Be terse, skip filler, and show only relevant code diffs.
- Never repeat entire files unless explicitly requested.
- State file paths clearly before showing diffs.

## Tech Stack & Commands

- **Stack:** React, TypeScript, Vite, CSS Modules.
- **Commands:** Run `npm run build` or `npm run typecheck` to verify changes before finishing a task.

## Architecture & File Organization

- **Feature-First Structure:** Organize code by user behavior and typing activity rather than generic buckets like `hooks/` or `utils/`.
- **Component Separation:** Keep UI components strictly presentational. Colocate CSS Modules directly beside their component files.
- **Logic Placement:** Put lifecycle effects in feature-specific hooks. Put domain calculations (WPM, accuracy, timeline/mistake analysis) in isolated logic modules.
- **Shared Boundaries:** Only move components or utilities to shared folders when genuinely reused across features. Never create catch-all shared folders.

## State Management

- **App State:** Use global Context API only for app-wide state (current skill, theme, layout mode, global preferences).
- **Typing State:** Isolate all typing session state inside a dedicated Typing Context.

## Product Model & Domain Rules

- **Activities:** Build around user intent (`Measure`, `Practice`, `Compete`, `Explore`) rather than legacy modes.
- **Configurations:** Keep settings (duration, word count, difficulty, punctuation, numbers, uppercase) attached to activity definitions.

- **Post-Session Flow:** Guide users toward next actions (retry, continue, practice weaknesses, compete, explore) instead of ending on static stats.

## Strict V1 Scope Guardrails

- **Current Focus:** Stabilize Typing V1, session visualization, results UX, activity configs, and UI polish.
- **Do NOT Build:** AI personalization, backend/APIs, authentication, analytics, cloud sync, Reading features, or Memory features.
