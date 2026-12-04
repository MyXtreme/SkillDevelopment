# MyX API (planned)

Go + PostgreSQL + Redis. Not implemented yet; this is the agreed shape.

## Responsibilities

- Accounts and profiles; synced preferences (the client's
  `PreferenceStorage` gets an API-backed implementation).
- Typing results: the client uploads the **raw `TypingSession`** (events),
  never computed metrics. The API validates it and recomputes the metrics
  itself, so a client cannot alter its numbers.
- Progress history and leaderboards.

## Planned layout

```
cmd/api/              entry point
internal/session/     upload, validation, anti-tamper checks
internal/metrics/     Go port of @myx/typing-core/src/metrics
internal/leaderboard/ Redis sorted sets, periodic snapshots to Postgres
internal/store/       PostgreSQL access (sqlc or pgx)
api/openapi.yaml      the HTTP contract shared with the apps
```

## Parity with the client

`packages/typing-core/test/fixtures/*.session.json` are real recorded
sessions with their expected `*.metrics.json`. The Go metrics package must
reproduce every metrics file from its session file exactly; run them as
table tests. When the TypeScript metrics change on purpose, the fixtures
change in the same commit, and the Go port follows.

## Storage roles

- PostgreSQL: users, sessions (raw events as JSONB + computed metrics),
  progress aggregates.
- Redis: leaderboards (sorted sets), rate limits, short-lived caches.
