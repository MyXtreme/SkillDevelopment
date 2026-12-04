# MyX

A family of focused skill apps that share one look, one shell and one set
of building blocks. **MyXtype** (typing) is the first; MyXread follow.

## Workspace

| Path                   | Package                               | What it is                                                                 |
| ---------------------- | ------------------------------------- | -------------------------------------------------------------------------- |
| `apps/myxtype`         | `@myx/myxtype`                        | The typing app (Vite + React + Redux Toolkit)                              |
| `packages/typing-core` | `@myx/typing-core`                    | Typing domain: session model, recording, metrics, insights. Framework-free |
| `packages/ui`          | `@myx/ui`                             | Presentational components, design tokens and themes                        |
| `packages/hooks`       | `@myx/hooks`                          | Generic React hooks                                                        |
| `packages/input`       | `@myx/input`                          | Keyboard input manager                                                     |
| `packages/shell`       | `@myx/shell`                          | The MyX frame, layout and preferences state, store parts                   |
| `packages/utils`       | `@myx/utils`                          | Pure helpers                                                               |
| `tooling/*`            | `@myx/tsconfig`, `@myx/eslint-config` | Shared configs                                                             |
| `services/api`         | —                                     | Go API (planned, see its README)                                           |

Packages are consumed as TypeScript source; there is no package build step.

## Getting started

Requires Node 22+ and pnpm 10 (`npm i -g pnpm` or `corepack enable`).

```sh
pnpm install
pnpm dev      # MyXtype dev server
pnpm check    # typecheck, lint, test and build everything
```

## Architecture in one paragraph

Components only render. Each one gets its values and callbacks from a single
view hook. The hook orchestrates: it reads Redux state through selectors,
uses generic hooks, and calls pure helpers that each do one job. Domain
calculations live in `@myx/typing-core`, whose `metrics/` part is the one
the API will recompute on the server. See `docs/CLAUDE.md` for the rules and
`docs/Project_Vision.md` for the product direction.
