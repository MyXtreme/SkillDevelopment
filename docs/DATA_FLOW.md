# MyXtype data flow

How data moves through MyXtype: from a key press to the screen, into the store, to the result card, and (planned) to the API and back.

- **Client** parts describe the code at v0.2.2 (2026-12-07). They are marked **[now]**.
- **Server** parts are the agreed direction (see `services/api/README.md`) plus proposals. They are marked **[planned]**. Nothing on the server is built yet.
- **State library:** Redux Toolkit. Server data will go through **RTK Query** (decided 2026-12-08).

Path shorthands used below:

| Short | Full path |
|---|---|
| `myxtype/` | `apps/myxtype/src/` |
| `core/` | `packages/typing-core/src/` |
| `shell/` | `packages/shell/src/` |
| `api/` | `services/api/` |

---

## 1. Boundaries: who owns what

```
┌─────────────────────────── Browser: apps/myxtype + @myx/* ───────────────────────────┐
│                                                                                      │
│  keyboard ─► @myx/input ─► engine hook ─► recorder closure        (hot path, no store)│
│                               │                 │                                    │
│                  lifecycle    │                 │ finished TypingSession             │
│                  actions only ▼                 ▼                                    │
│           ┌───────────────── Redux store ─────────────────────────┐                  │
│           │ session · typingPrefs · resultView · shell · api*      │ ─► localStorage  │
│           └────────────────────────────────────────────────────────┘    (prefs)       │
│                │ selectors                    ▲ verdict, history,                    │
│                ▼                              │ bests, leaderboards*                  │
│           view hooks ─► React ─► DOM          │                                      │
│           (animation, measuring, caret)       │                                      │
└───────────────────────────────────────────────┼──────────────────────────────────────┘
                     raw TypingSession (JSON)*   │  HTTPS
┌───────────────────────────────────────────────┼─────── services/api (Go)* ───────────┐
│  auth · rate limit · validation + anti-cheat · metrics (Go port) · history · ranks   │
│  PostgreSQL: users, sessions (raw + metrics), aggregates                             │
│  Redis: leaderboards, rate limits, caches        jobs: recompute, snapshots, ...     │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                                                      * = [planned]
```

| Concern | Client | Server [planned] |
|---|---|---|
| Rendering, animation, DOM measuring, focus | all of it | none |
| Keyboard capture, what a key means, recording | all of it | replays the key log to check it |
| Session validation | **initial**: `validateSession` decides whether results can be shown and whether a run is worth uploading | **authoritative**: shape, integrity, replay, plausibility |
| Metrics (WPM, accuracy, …) | **provisional**, for instant feedback | **authoritative**, recomputed by a Go port of `core/metrics/` |
| Insights (graph series, rhythm, replay, minimap) | client only | never computed or stored |
| Passage text | casual runs: generated locally | ranked runs: issued with a run ticket (§9.5) |
| Preferences | local copy, read synchronously at boot | synced copy for signed-in users |
| Account, history, bests, leaderboards | displays and caches | source of truth |
| Scheduled scripts | none | recompute, snapshots, rollups, retention (§14) |

**The trust rule:**

1. The client uploads the **raw `TypingSession`** (events), never metrics.
2. The client's numbers are for instant feedback only. The server's numbers are the record (history, bests, leaderboards).
3. Anything the client checks can be bypassed. Client validation exists for user experience, not for security.

**Settings layers** (family-wide → app-specific):

| Layer | Where | Owns |
|---|---|---|
| Controls | `@myx/ui`: `Select`, `Toggle`, `Sheet` | generic widgets; no store, no MyX knowledge |
| Overlay | `@myx/shell/settings`: `SettingsDialog`, `SettingsButton`, `useSettingsOverlay`, General section | `shell.settings.open`, `shell.preferences` (theme) |
| Layout | `@myx/shell`: `SettingsSection`, `SettingRow` | the row/section look apps reuse |
| App sections | `apps/myxtype/src/features/settings`: `TypingSettings` → `useTypingSettings` → `typingSettingsOptions` | the app's own slices only (`typingPrefs`, `session.activity`) |

---

## 2. Five kinds of data: with the store and without it

### 2.1 Hot data: never in the store [now]

These change per key or per frame. Dispatching them would run every subscribed selector, the dev immutability and serializability checks, and the persist middleware at typing speed.

| Data | Lives in | Written | Read by |
|---|---|---|---|
| Key event (`InputKeyEvent`) | argument of `onKey` (`@myx/input` `useInputManager`) | every keydown | `useTypingEngine` |
| `typedText`: the raw input, letters and pressed spaces | `useState` in `myxtype/features/session/engine/useTypingEngine.ts` | every accepted key | `useTypingSurface` (tokens), `finish` |
| Latest status, config, text and typed input | `useLatestRef` in the engine | each render | `onKey`, so the window listener subscribes only once |
| Recorder: one object per run that starts and stops its parts together | closure of `createSessionRecorder` (`core/recording/`), one per mount via `useSessionRecorder` | start, each key, stop | the engine; `recorder.stop()` builds the record |
| Shared recording context: the session clock and the six counters | `recordingContext.ts` + `sessionClock.ts`, inside the recorder | each key (counters) | every part below |
| Key capture: key and mistake events, `typedDeltas` (exact undo), classifier streak | `keyCapture.ts`, inside the recorder | each key | the record |
| Timeline: counter snapshots and their 1 s interval | `timeline.ts`, inside the recorder | each 1 s tick, and once at stop | the record |
| Pause and AFK timers | `createPauseObserver`, inside the recorder | re-armed on each captured key | the record, and a callback fires on AFK and on resume |
| Run clock: `elapsedSeconds`, end timer | `useRunClock` (reads the recorder's clock) | 1 per second | progress display, `finish` |
| Caret position | `style.transform`, written by `useCaretPosition` in a layout effect | every caret move | the browser (no React re-render) |
| Line scroll offset and span refs | `useAutoScroll` (a `Map` of spans by text index) | when the caret changes line | `TypingText`, caret measuring |
| Caret resting/blinking | local state in `useTypingSurface` + a CSS animation | 500 ms after the last key | `TypingText` |
| Replay clock and current frame | `useReplayPlayer` (a `requestAnimationFrame` loop + refs) | every frame while playing | the passage during replay |
| Tooltip positions, DOM measurements on the result card | the view hooks of each widget | pointer moves, resize | the same widget |

### 2.2 Store data [now]

| Slice | Holds | Written by | Read by | Persisted |
|---|---|---|---|---|
| `session` | `activity`, `status`, `engagement`, `session` (the record) | engine (start, finish), text thunks, `useTypingLifecycle` (reset), `useSessionRecorder` (engagement) | `useTypingScreen`, engine, surface, results selector | no |
| `typingPrefs` | `config`, `results` (graph lines, speed windows), `appearance` (caret motion, visible lines, font size, start-line cue, progress style) | `useConfigBar`, the legend picker, `useTypingSettings` (settings overlay) | engine, surface, text thunks, results selector | `myx:myxtype.typingPrefs` |
| `shell.layout` | `mode`: `normal` or `focused` | listeners only | `MyxShell` (chrome fade), `useTypingScreen` | no |
| `shell.preferences` | `theme` | `themeChanged`, from the settings overlay's General section | `MyxShell` (`useDocumentTheme`: `data-theme` on `<html>`) | `myx:shell.preferences` |
| `shell.settings` | `open`: the shared settings overlay | `SettingsButton` (`settingsOpened`), `SettingsDialog` (`settingsClosed`) | `SettingsDialog`; the typing engine ignores keys while it is open | no |
| `resultView` | `view`, `hover`, `highlight`, `inspectTarget`, `scrollRequest`, `viewport` | result widgets | result widgets (§10) | no |
| `myxApi` [planned] | RTK Query cache: user, history, bests, leaderboards | endpoints | views | no (it is a cache) |
| `submission` [planned] | upload status per session id (§9.1) | submission listener | result card badge | no (the pending sessions are persisted separately) |

### 2.3 Derived data: computed, never stored [now]

- `selectSessionResults` (`myxtype/features/results/state/selectors.ts`) turns `session` + `status` + `typingPrefs.results` into `validateSession` → `analyzeSession` → `TypingAnalysis`. It is memoised by `createSelector`, so it runs once per finished run (and again if the graph-line preference changes).
- `selectIsImmersive`, `selectTheme`, `selectTypingConfig` and the like are plain field selectors.

### 2.4 Server state [planned]

The result of a submission (verdict and server metrics), the current user, history pages, personal bests and leaderboards. **These live only in the RTK Query cache.** They are never copied into a hand-written slice, so loading, error, refetch and invalidation come from one place.

### 2.5 Where does new data go?

Ask in order and stop at the first "yes":

1. Does it change per key or per frame? → hook-local state, a ref or a closure. Never the store.
2. Does it come from the server? → an RTK Query endpoint.
3. Can it be computed from existing state? → a selector (`createSelector` if expensive).
4. Does another component or feature, or a listener, need it? → a slice.
5. Must it survive a reload? → a slice plus a `persisted` entry with a `sanitize` function.
6. Otherwise → local state inside the one view hook that uses it.

---

## 3. The run lifecycle

```
                first letter                         time up / last word typed
  ┌──────┐     sessionStarted      ┌─────────┐      sessionFinished(session)      ┌──────────┐
  │ idle │ ──────────────────────► │ running │ ─────────────────────────────────► │ finished │
  └──────┘                         └─────────┘                                    └──────────┘
     ▲                                                                                 │
     └──────────────────── sessionReset({ keepText, configuration }) ◄─────────────────┘
                              Retry = same text, Next = new text
```

The listener effects, all in `myxtype/store/listeners.ts` [now]:

| Action | Listener effect | Why it lives in a listener |
|---|---|---|
| `sessionStarted` | `layoutModeChanged("focused")` | the session slice doesn't know the shell exists |
| `sessionFinished`, `sessionReset` | `layoutModeChanged("normal")`, `resultViewReset()` | chrome comes back, and the result card never shows stale hover or scroll |
| `durationChosen`, `wordRangeChosen`, `difficultyChanged` while idle | `regenerateText()` if `textConfigChanged(previous, next)` | compares `getOriginalState()` with the new state, so re-picking the same option does nothing |
| `sessionFinished` [planned] | submission flow (§9.1) | the upload must outlive the result card |
| `preferencesHydrated` while idle [planned] | `regenerateText()` if the text config changed | remote preferences can change the test |

**Submission sub-state [planned].** Each finished session also gets an upload status. It never blocks the lifecycle: the user can Retry or Next while it uploads.

```
local-only            (signed out, or failed client validation: never uploaded)
queued ─► submitting ─► verified   (accepted, ranked if it had a ticket)
             │      └─► flagged    (stored, not ranked, re-scored later)
             │      └─► rejected   (4xx: malformed or impossible; never retried)
             └─► queued            (offline or 5xx: retried later)
```

---

## 4. Flow: boot

```
main.tsx ─ mountMyxApp(makeStore(), <App />)          shell/root/mountMyxApp.tsx
  └─ makeStore()                                        myxtype/store/store.ts
       └─ createMyxStore({ reducers, persisted, prepend }) shell/state/createMyxStore.ts
            myxStoreParts({ persisted })                shell/state/myxStore.ts
            ├─ storage.load("shell.preferences")     ─► sanitizePreferences   ─┐ synchronous:
            └─ storage.load("myxtype.typingPrefs")   ─► sanitizeTypingPrefs   ─┤ the first render
                                                                               ▼ is already right
            preloadedState ──► configureStore(listeners ▸ RTK defaults ▸ persistMiddleware)
  └─ <StrictMode><Provider store>
       └─ App ─► <MyxShell appName="type" settings={<TypingSettings />}>
                     │                          theme → <html data-theme>,
                     │                          immersive → chrome fade
                     └─ TypingScreen ─ useTypingScreen: status idle → TypingDisplay
                          └─ useSessionText: text === null → dispatch(ensureText())
                               └─ textChanged(generateText(config))
```

[planned] after the first render, none of it blocking (the test is usable at once):

1. `getMe` (RTK Query) learns whether the user is signed in.
2. If signed in: `getPreferences` → `preferencesHydrated` (§12).
3. If the pending queue holds sessions for this user and the browser is online, flush them (§9.1).

---

## 5. Flow: idle settings → a fitting passage [now]

```
ConfigBar ─ useConfigBar ─ dispatch(durationChosen | wordRangeChosen |
                                    difficultyChanged | activityChanged)
                              │
                              ▼  typingPrefs reducer (Immer)
                              ├─► persistMiddleware: typingPrefs reference changed → localStorage
                              └─► listener: idle && textConfigChanged(prev, next)
                                     └─► regenerateText() ─► textChanged(textFor(config))
                                                                 │
useSessionText ◄── selectSessionText ◄───────────────────────────┘ ─► TypingText re-tokenises
```

- What the bar offers (durations, word ranges, difficulty toggles) comes from the activity definition in `myxtype/features/activities/activities.ts`. Only `measure` is defined so far.
- `textFor(config)` (`myxtype/features/session/state/textThunks.ts`) asks `generateText` (`core/text/generateText.ts`) for an exact word count for word tests, or a chunk for timed tests.
- `generateText` takes an injectable `random` function. It defaults to `Math.random`, which is why the server cannot check a casual run's text (§9.5).

---

## 6. Flow: the keystroke hot path (no store) [now]

```
window keydown
  └─ @myx/input useInputManager            → InputKeyEvent (bare Shift/Ctrl/Alt/Meta dropped)
      └─ useTypingEngine.onKey             myxtype/features/session/engine/useTypingEngine.ts
          1. routeKey(press, {status, config, recording, elapsedMs})   core/recording/routeKey.ts
               finished → ignore · Ctrl/Alt/Meta or non-character → otherKey (counted only)
               timed test past its duration → timeUp → finish("timeEnd")
          2. resolveWordKey(text, typedText, key)  → WordKey             core/recording/wordInput.ts
               letter · extra · space(skipped[]) · delete
               ignore(emptyWord | lockedWord | pastText)
          3. idle and a letter/extra? → recorder.start(config)   clock, capture, timeline, pauses
                                         dispatch(sessionStarted)
          4. input.preventDefault(); recorder.capture(key, wordKey, cursor) → blocked?
               records keyEvent / mistakeEvent, updates counters, pushes or pops a TextDelta,
               and re-arms the pause observer
          5. not blocked → setTypedText(typed ± key)                      React state, not the store
          6. word test: completesText(...) or a space on the last word → finish("textEnd", next)
          7. timed test: fewer than 40 text chars left → dispatch(extendText())
```

**The render path after `setTypedText`:**

```
useTypingSurface                              myxtype/features/session/text/useTypingSurface.ts
  ├─ generateTextTokens(text, typedText)      one span per text char + extras (built on alignWords)
  ├─ useAutoScroll(caret.textIndex, extras)   layout effect: measure the caret's line,
  │                                           translate by whole lines
  ├─ useCaretPosition({ getAnchor, ... })     layout effect: write caret style.transform directly
  ├─ useTestProgress(...)                     seconds (timed) or words completed (word test)
  └─ resting/blink                            "adjust state during render" + a 500 ms timer
TypingText (presentational) renders the tokens; the caret element is never re-rendered to move.
```

**The only store touch points during a run.** A 60-second run of about 400 keys produces roughly 5 to 10 actions, not 400.

| When | Dispatch | Effect |
|---|---|---|
| first letter | `sessionStarted` | status `running` → listener → layout `focused` → the shell fades its chrome |
| timed test, fewer than 40 chars left | `extendText()` → `textChanged` | the passage grows, and the surface re-tokenises |
| 2 s without a key, then the next key | `engagementChanged("passive" / "active")` | stored. Nothing reads it yet (§17) |
| end | `sessionFinished(session)` | §8 |

**Animation (all client-side, almost none driven by the store):**

| Animation | Mechanism | Trigger |
|---|---|---|
| Caret motion | `top` (line) always snaps with the scroll; `translateX` slides via a CSS transition when `data-animate`. `glide`: 90 ms, within a line only. `flow`: 140 ms, line changes included (a sweep back along the row). `instant`: none | `appearance.caretMotion` |
| Caret blink | CSS animation | `caretBlinks = idle ∥ resting` |
| Line scroll | `transform: translate` by whole lines | caret changes line |
| Chrome fade | CSS on the shell | `shell.layout.mode` (the one animation driven by the store) |
| Replay | `requestAnimationFrame` clock at ×1/×2/×4 | the user presses play |
| Result tabs, hover overlay | CSS transitions + pointer handlers in view hooks | pointer, keys |

---

## 7. Flow: time [now]

There is one source of time: the session clock (`core/recording/sessionClock.ts`). Every recording part and the screen timers read it. The timers are split by owner.

**Recording timers** live in the recorder. `recorder.start()` starts them and `stop()` / `abort()` clears them:

| Timer | What it does |
|---|---|
| Snapshot | the timeline's `setInterval(LOOP_TICK_INTERVAL_MS = 1000)` adds a `timeLine` snapshot of all counters |
| Pause / AFK | the pause observer, re-armed by every captured key (below) |

**Screen timers** live in `useRunClock` (`myxtype/features/session/engine/useRunClock.ts`) and run only while `status === "running"`:

| Timer | What it does |
|---|---|
| Display tick | a self-correcting `setTimeout` aligned to the session clock (`1000 - elapsed % 1000`) that sets `elapsedSeconds` |
| End timer | timed tests only: fires at `duration − elapsed` → `finish("timeEnd")` |

The pause observer (`core/recording/createPauseObserver.ts`):

- after 400 ms of silence it opens a `pause` segment;
- at 2000 ms it promotes the segment to `afk` and calls `onAfkStart`, which dispatches `engagementChanged("passive")`;
- the next key closes the segment (`onResume`, which dispatches `"active"`).

The session clock holds both kinds of time, and nothing else in `core/recording/` reads them directly. `performance.now()` gives elapsed time, which is monotonic and used by every metric; it freezes at stop. `Date.now()` gives wall time, used for the key, snapshot and header timestamps.

---

## 8. Flow: finish → instant local results [now]

```
finish(reason)                                 guarded: runs once per run
  ├─ recorder.stop(reason, text, typed)        → TypingSession { header, body }
  │     a last snapshot, timeline and pause timers stopped, open pause closed, clock frozen
  └─ dispatch(sessionFinished(session))
        ├─ sessionSlice: session = record, status = "finished"
        ├─ listener: layoutModeChanged("normal"), resultViewReset()
        └─ [planned] listener: submission flow (§9.1)

status "finished" → useTypingScreen swaps the views:
  TypingDisplay UNMOUNTS → recorder, typedText, timers and span refs are discarded
                           (a run still going is dropped by recorder.abort(): no record)
  TypingResults MOUNTS  → useSessionResults → selectSessionResults
        ├─ validateSession(session, status)          core/metrics/validateSession.ts
        │     invalid → { status: "invalid", error }  (or "idle" while not finished)
        └─ analyzeSession(finishedSession, resultsConfig)  core/insights/analyzeSession.ts
              ├─ computeMetrics(session, windows) → TypingMetrics (schemaVersion 1) + intermediates
              └─ buildInsights(session, computed) → timeline index, rhythm, breakdown, replay
              = TypingAnalysis → view hooks → pure *Model.ts helpers → presentational components
```

**The record (`core/model/session.ts`)** is what the server will receive:

- `header`: `id` (made by `crypto.randomUUID()` when typing starts), `startTimestamp`, `endTimestamp`, `configuration` (the config **when typing started**) and `reason`.
- `body`: `text`, `typed`, `keyEvent[]`, `mistakeEvent[]`, `pauseEvent[]`, `timeLine[]` (counter snapshots) and `summary` (derived from the counters).

**What "initial validation" means here.** `validateSession` answers two user-facing questions: can the result card be drawn, and is the run worth uploading? Its problems (`not-finished`, `no-timestamps`, `too-short` under 500 ms, `force-exit`, `no-keystrokes`, `incomplete-data`, `no-samples`) are ordinary failures, not attacks. The server runs the same checks again (§9.3) along with the real ones.

The finished record holds every event, so the store skips it in the dev checks (`uncheckedPaths: ["session.session"]` and the ignored `session/sessionFinished` action in `myxtype/store/store.ts`).

---

## 9. Flow: upload and server verification [planned]

### 9.1 Trigger and queue (client)

```
sessionFinished(session)
  └─ listener                                   myxtype/features/submission/submissionListeners.ts
       1. validateSession(session, "finished") invalid?  → submission "local-only", stop
       2. not signed in?                                 → submission "local-only", stop (§9.6)
       3. pendingSessions.add({ userId, session })       ← written BEFORE any network call
       4. submissionChanged({ id, status: "submitting" })
       5. await dispatch(myxApi.endpoints.submitSession.initiate(payload)).unwrap()
            201      → pendingSessions.remove(id)
                       submissionChanged({ id, "verified" | "flagged", verdict, metrics })
                       tags invalidated: History, Bests, Leaderboard  → open lists refetch
            4xx      → pendingSessions.remove(id); submissionChanged({ id, "rejected", code })
                       never retried: the same payload would fail again
            5xx / offline / timeout → stays in pendingSessions; status "queued"
                       retried on the window "online" event, at the next boot, after the next finish
```

- **Why a listener and not a component.** `TypingResults` unmounts on Retry or Next. A request started by a component would be tied to that component's life. The listener runs inside the store, so it survives screen changes.
- **Why write to storage first.** If the tab closes between the finish and the response, the run isn't lost. The next boot sends it again with the same `id`, and the server deduplicates it.
- **`pendingSessions`** is a small module next to the listener, using its own localStorage key (`myx:myxtype.pendingSessions`), capped at about 20 sessions. A 60-second run is roughly 50 to 100 KB of JSON. It is not a `PreferenceStorage` preference and not a slice: it is a durable outbox. IndexedDB is the upgrade path if the size limit starts to bite.

### 9.2 The payload

```
POST /v1/sessions
Idempotency-Key: <header.id>
Content-Encoding: gzip

{
  "session": { "header": { ... }, "body": { "text", "typed", "keyEvent", "mistakeEvent",
                                            "pauseEvent", "timeLine", "summary" } },
  "client":  { "app": "myxtype", "appVersion": "0.2.2", "recordVersion": 1 },
  "ticket":  "<runId>" | null
}
```

It never contains metrics, the analysis or insights. The server would ignore them anyway.

### 9.3 The server pipeline (`api/internal/session`)

```
request ─► 1 edge ─► 2 shape ─► 3 structure ─► 4 integrity ─► 5 replay ─► 6 plausibility
                                                                               │
            response ◄─ 9 respond ◄─ 8 persist ◄─ 7 metrics (internal/metrics) ◄┘
```

| # | Stage | Checks | On failure |
|---|---|---|---|
| 1 | Edge | session cookie → user id; rate limit (a Redis token bucket per user and IP); body size cap (for example 1 MB); idempotency: same `id` and same user → return the stored result | 401 / 429 / 413; a known id returns the stored result, or 409 for another user |
| 2 | Shape | JSON matches `openapi.yaml`; array length caps; `recordVersion` is supported | 422 `invalid-session`, or `update-client` |
| 3 | Structure | the Go port of `validateSession` (same rules as §8) | 422 `invalid-session` |
| 4 | Integrity | `elapsedMs` never decreases across `keyEvent`; snapshots increase; events lie within the run; `end − start` (wall) ≈ last elapsed (± tolerance); `endTimestamp` isn't in the future relative to receipt time (± skew); config values are in the activity's allowed sets; timed runs end at ≈ `duration`; word runs cover all words; ranked: the ticket is valid (§9.5) | 422, or `flagged` for soft issues |
| 5 | Replay | feed `keyEvent` in order through the Go port of `resolveWordKey`, counters and classifier: the rebuilt `typed` must equal `body.typed`, the counters at each snapshot's `elapsedTimeMs` must equal that snapshot, and the rebuilt mistakes must equal `mistakeEvent` | 422 `inconsistent-session` |
| 6 | Plausibility | scored heuristics, not hard rules (thresholds to tune on real data): many inter-key gaps under a human floor; near-constant gaps (very low variation, scripted input); sustained speed far above human records; paste-like bursts (many characters in the same millisecond); long runs with no pause and no variation | verdict `flagged` (stored, not ranked) |
| 7 | Metrics | `internal/metrics` (the Go port of `core/metrics/`) → `TypingMetrics` with `schemaVersion` | 500 (a server bug; the client keeps the session queued) |
| 8 | Persist | one transaction: a `sessions` row (user, raw JSONB, metrics JSONB, `schemaVersion`, verdict, ranked flag), personal bests, progress aggregates. After the commit, `ZADD` to the leaderboard if ranked and accepted | 500 |
| 9 | Respond | `201 { sessionId, verdict, metrics, personalBest, rank }` | none |

**Why stage 5 matters.** The metrics port alone only proves that the numbers follow from the timeline. A script can fabricate a self-consistent timeline. Replaying every keystroke and requiring `typed`, every snapshot and every mistake to agree makes a forged log as hard to produce as typing the run. This needs a Go port of `core/recording/` (`wordInput`, `keyCapture`, `counters`, `classifyKeystroke`) and the `core/text/` helpers they call, not just `core/metrics/`.

### 9.4 Client reconcile

- The result card already shows the local numbers the moment the run ends. The response only adds a badge next to the hero metrics: verified, not ranked (flagged) or not counted (rejected).
- The server's `metrics` should equal the local ones, because the algorithm is the same and the golden fixtures pin it. If they differ, the server's numbers are what history and leaderboards show. The card keeps the local ones (they drive the graph), and the mismatch is logged as a parity bug.
- Insights (graph, replay, rhythm, minimap) are always computed locally. The server never sends them.

### 9.5 Ranked runs: server-issued tickets (proposal)

A casual run's text comes from `Math.random` on the client, so the server cannot know whether the passage was fair. A ranked run (the `compete` activity) gets a ticket first:

```
idle, ranked activity, config settled
  └─ POST /v1/runs { activity, config } → { runId, text, issuedAt, expiresAt }
       ensureText / regenerateText use ticket.text instead of generateText
upload: payload.ticket = runId
server: the ticket exists, belongs to the user, is unused, config matches,
        body.text is a prefix of ticket.text, start ≥ issuedAt, end ≤ expiresAt
```

- **Simplest version:** the server sends enough text for the longest timed test, so `extendText` never needs more, and stores a hash of it.
- **Alternative:** send a `seed`. `generateText` already accepts an injectable `random`, so a seeded generator makes the passage reproducible. The server would then need a Go port of `generateText` and its corpus. This is worth it only if the passages get very long.
- One ticket allows one upload (replay protection), and it expires (for example after `duration` + 10 minutes).

### 9.6 Signed-out users (decision needed)

- **v1 (recommended):** `local-only`. Results show locally and nothing is uploaded.
- **Later:** keep the last few local sessions and offer to "claim" them on sign-in. They would upload as unranked, because they had no ticket.

---

## 10. Flow: the result card's sync bus [now]

The card shows one run three ways: the speed graph (time), the passage (text) and the minimap (compressed text). The widgets don't pass callbacks to each other. They all read and write `resultView` (`myxtype/features/results/state/resultViewSlice.ts`) through `useResultSync`, `useResultActions` and `useResultSnapshot` (`myxtype/features/results/state/hooks.ts`).

| Field | Written by | Read by | Meaning |
|---|---|---|---|
| `view` | hero tabs | canvas, sidebar, minimap | `graph` or `inspect`; switching drops all transient state |
| `hover {source, sliceIndex}` | graph pointer, minimap pointer, arrow keys | graph overlay, minimap lens | the one shared time cursor |
| `highlight` | sidebar stacked bar | minimap | dims everything except one mistake or rhythm type |
| `inspectTarget {charIndex, nonce}` | minimap click in graph view | `usePassageLayout` | switch to the passage, scroll there, pulse the word |
| `scrollRequest {charIndex, nonce}` | minimap drag or keys in inspect view | `usePassageLayout` | the minimap works as the passage's scrollbar |
| `viewport {firstChar, lastChar}` | the passage on scroll or resize | minimap lens | which characters are on screen |

- **Source-owned hover:** `hoverCleared(source)` clears the hover only if that source set it.
- **Equality guards** in the reducers return early on unchanged values. At pointer rate the state reference stays the same, so nothing re-renders.
- **Nonce requests** let "scroll to the same character again" fire twice.
- **Not in the store:** the replay clock, tooltip positions, measured passage rows and span offsets. They live in their widget's view hook.

---

## 11. Flow: Retry / Next [now]

```
ResultActions (onRetry / onNext props) ◄─ TypingScreen ◄─ useTypingScreen ◄─ useTypingLifecycle
   └─ dispatch(sessionReset({ keepText, configuration }))
   ├─ sessionSlice: createEmptySession(config, keepText ? text : null), status "idle"
   ├─ listener: layoutModeChanged("normal"), resultViewReset()
   └─ TypingResults unmounts · TypingDisplay mounts → a NEW recorder (new header.id at start)
        └─ useSessionText: text null (Next) → ensureText() · same text (Retry) → reuse it
```

[planned] A previous run that is still uploading is not affected. The submission listener and the outbox belong to the store, not to the screen.

---

## 12. Flow: preferences sync [planned]

**Today [now]:**

- `PreferenceStorage.load` is synchronous and is called only inside `makeStore`, to build `preloadedState`.
- `persistMiddleware` saves a slice whenever its reference changes.

A remote source is asynchronous, so it cannot simply become another `PreferenceStorage`.

```
boot      localStorage ── sync ──► preloadedState            first render is right for this device
sign-in   GET /v1/me/preferences ─► sanitize each key ─► preferencesHydrated({ entries, updatedAt })
                                                  each slice takes its own key if remote is newer
change    action ─► reducer ─► persistMiddleware ─► localStorage                        [now]
                                └─► remote-sync listener ─► debounced PUT /v1/me/preferences
```

- `preferencesHydrated` is one action defined in `@myx/shell`. Each slice handles it in `extraReducers` with its own `sanitize`, so the slices stay unaware of each other. The remote-sync listener skips a `PUT` for this action, so a hydration doesn't echo back to the server.
- Conflicts are resolved last-write-wins on `updatedAt`, which is stored next to each key locally.
- Keys stay separate documents (`shell.preferences`, `myxtype.typingPrefs`), so one MyX app's preferences never overwrite another's.
- Hydrating `typingPrefs.config` while idle must regenerate the passage. Add `preferencesHydrated` to the text listener's matcher (§3).
- Always sanitise the server's copy. It may come from an older or newer app version.

---

## 13. Flow: user and account data [planned]

**Authentication.**

- The server keeps a session in an `httpOnly`, `Secure`, `SameSite=Lax` cookie.
- Unsafe methods (POST, PUT, DELETE) need CSRF protection: `SameSite` plus a custom header.
- No tokens in localStorage, where any injected script could read them.

**One API definition shared by the apps.**

```
shell/api/myxApi.ts                 createApi({ baseQuery: fetchBaseQuery({ baseUrl: "/v1",
                                    credentials: "include" }), tagTypes, endpoints })
  base endpoints:                   getMe, signIn, signOut, getPreferences, putPreferences
myxtype/store/api.ts                myxApi.injectEndpoints({ submitSession, getRunTicket,
                                    getSessions, getSession, getBests, getLeaderboard })
store                               reducer[myxApi.reducerPath],
                                    middleware.concat(myxApi.middleware)
                                    (myxStoreParts can add both, like it adds the shell reducer)
```

Auth and preferences belong to every MyX app, and the shell already renders the profile button. So the base lives in `@myx/shell`, which is allowed to use Redux (only `typing-core` and `utils` are kept framework-free). Each app adds its own endpoints with `injectEndpoints`.

**Tag map:**

| Endpoint | Kind | Provides | Invalidates |
|---|---|---|---|
| `getMe` | query | `User` | none |
| `signIn` | mutation | none | `User`, `Preferences`, `History`, `Bests` |
| `signOut` | mutation | none | everything, via `myxApi.util.resetApiState()` |
| `getPreferences` / `putPreferences` | query / mutation | `Preferences` | none (local copy already updated) |
| `getRunTicket` | mutation | none | none |
| `submitSession` | mutation | none | `History`, `Bests`, `Leaderboard` |
| `getSessions(cursor)` | query | `History` | none |
| `getSession(id)` | query | `{ Session, id }` | none |
| `getBests` | query | `Bests` | none |
| `getLeaderboard(board)` | query | `{ Leaderboard, board }` | none |

**Sign out:**

- Reset the API cache and clear the `submission` statuses.
- Local preferences stay, because they belong to the device.
- Queued sessions stay but carry their `userId`. They are only ever sent for that user.

**Viewing a past run.** `getSession(id)` returns the stored raw session plus the server metrics. Because insights are computed on the client, the same `analyzeSession` can rebuild the full result card (graph, replay, minimap) for any past run. This needs a selector or hook that takes a session as an argument, beside today's `selectSessionResults`, which reads the current run.

---

## 14. Server jobs ("scripts") [planned]

| Job | Trigger | Does | Why it's possible |
|---|---|---|---|
| Metrics recompute | a deploy that bumps the metrics `schemaVersion` | re-runs `internal/metrics` over stored raw sessions, rewrites metrics and bests, rebuilds leaderboards | raw events are stored, not just numbers |
| Leaderboard snapshot | hourly or daily | Redis sorted sets → Postgres; rotates daily and weekly boards (one key per period, with a TTL) | Redis is the fast copy, Postgres the durable one |
| Progress rollups | nightly | per-user, per-day aggregates (average WPM, accuracy, time typed) | profile charts read one row, not every session |
| Re-score flagged | when the heuristics change | re-runs stage 6 on flagged and recent sessions; may promote them to ranked | verdicts are data, not final |
| Retention | monthly | drops `keyEvent` from old unranked sessions and keeps the metrics (**decision:** such sessions can no longer be recomputed) | the key log is the bulk of the storage |
| Ticket cleanup | hourly | deletes expired, unused run tickets | none |
| Parity check | CI, on any change to `core/metrics/` or `internal/metrics` | Go table tests over `packages/typing-core/test/fixtures/*.session.json` → `*.metrics.json` | the fixtures are the shared contract |

---

## 15. The client ↔ API contract [planned]

- **Source of truth:** `services/api/api/openapi.yaml`. TypeScript request and response types are generated from it, not written by hand.
- **Versions:**
  - The URL prefix (`/v1`) covers breaking API changes.
  - `recordVersion` covers the shape of `TypingSession`.
  - `schemaVersion` covers the shape of `TypingMetrics`.
  - An unsupported `recordVersion` gets 422 `update-client`.
- **Error shape:** `{ "code": string, "message": string }`. The client maps codes, not messages: `invalid-session`, `inconsistent-session`, `rate-limited`, `ticket-expired`, `update-client`.

| Method and path | Body → response | Used by |
|---|---|---|
| `GET /v1/me` | → `{ id, name } \| 401` | boot, shell profile |
| `POST /v1/auth/sign-in`, `POST /v1/auth/sign-out` | provider-specific | shell |
| `GET /v1/me/preferences` | → `{ entries: { key: value }, updatedAt }` | sign-in hydrate |
| `PUT /v1/me/preferences` | `{ key, value, updatedAt }` → 204 | remote-sync listener |
| `POST /v1/runs` | `{ activity, config }` → `{ runId, text, issuedAt, expiresAt }` | ranked idle |
| `POST /v1/sessions` | §9.2 → `{ sessionId, verdict, metrics, personalBest, rank }` | submission listener |
| `GET /v1/sessions?cursor=` | → `{ items: [{ id, metrics, config, createdAt }], next }` | history |
| `GET /v1/sessions/:id` | → `{ session, metrics, verdict }` | past-run card |
| `GET /v1/me/bests` | → bests per config | profile |
| `GET /v1/leaderboards/:board` | → `{ entries: [{ user, wpm, accuracy, rank }], you }` | leaderboard view |

---

## 16. Failure and edge cases

| Case | What happens |
|---|---|
| Offline when a run ends | the session stays in `pendingSessions` with status `queued`, and is sent on `online`, at the next boot or after the next finish |
| Tab closed after finish, before the response | the session is already in `pendingSessions`; the next boot resends it with the same `id` |
| Tab closed mid-run | the run is lost (the hot state is in memory only). This is intended: an unfinished run has no result |
| Double submit (a retry racing a response) | `Idempotency-Key` = `header.id`; the server returns the first result |
| Client clock wrong | metrics use `performance.now()`-based elapsed times; wall timestamps are only sanity-checked against receipt time with a tolerance |
| Huge payload (a stuck key, a long timed run) | spam is already blocked from the text; there is a server body cap, gzip, and array caps |
| Session fails client validation | never uploaded (`local-only`); the card shows the validation error |
| Server rejects (4xx) | removed from the queue, a "not counted" badge, never retried |
| Server error (5xx) | stays queued, retried with backoff |
| Outdated client | 422 `update-client` → a prompt to reload; the session stays queued until a new version can send it |
| Signed out with queued sessions | the sessions keep their `userId` and are sent only after that user signs in again |
| Local and server metrics differ | the server wins for history; logged as a parity bug |

---

## 17. Gaps to close before the first upload

- [ ] Add `recordVersion` to the `TypingSession` header. This changes the golden fixtures, so do it in its own commit.
- [ ] `preferencesHydrated` (in `@myx/shell`) + `extraReducers` per persisted slice + the remote-sync listener; add the action to the text-regeneration matcher.
- [ ] `features/submission/`: the `submission` slice, the `pendingSessions` outbox and the listener.
- [ ] `myxApi` base in `@myx/shell` and the MyXtype `injectEndpoints`.
- [ ] Ranked tickets, and a ticket-text path in `ensureText`/`regenerateText` for the `compete` activity.
- [ ] Go port scope: `core/metrics/` **and** `core/recording/` (`wordInput`, `keyCapture`, `counters`, `classifyKeystroke`) plus the `core/text/` helpers they use, all checked by the fixtures.
- [ ] `session.engagement` is written but never read. Either show it (an AFK indicator) or drop it.
- [ ] A session-taking variant of the results selector, for past runs.

---

## 18. File map

**Now:**

| Concern | File |
|---|---|
| Store assembly | `apps/myxtype/src/store/store.ts` |
| Cross-slice flow | `apps/myxtype/src/store/listeners.ts` |
| Shared store parts, persistence | `packages/shell/src/state/myxStore.ts`, `preferenceStorage.ts` |
| Lifecycle slice | `apps/myxtype/src/features/session/state/sessionSlice.ts` |
| Text thunks | `apps/myxtype/src/features/session/state/textThunks.ts` |
| Preferences slice | `apps/myxtype/src/features/session/preferences/typingPrefsSlice.ts` |
| Run orchestration | `apps/myxtype/src/features/session/engine/useTypingEngine.ts` |
| Recorder per mount | `apps/myxtype/src/features/session/engine/useSessionRecorder.ts` |
| Screen timers | `apps/myxtype/src/features/session/engine/useRunClock.ts` |
| Live surface | `apps/myxtype/src/features/session/text/useTypingSurface.ts` |
| Key meaning | `packages/typing-core/src/recording/routeKey.ts`, `wordInput.ts` |
| Recording | `packages/typing-core/src/recording/createSessionRecorder.ts` (the composite), `sessionClock.ts`, `recordingContext.ts`, `keyCapture.ts`, `timeline.ts`, `createPauseObserver.ts`, `counters.ts` |
| Initial validation | `packages/typing-core/src/metrics/validateSession.ts` |
| Metrics, analysis | `packages/typing-core/src/metrics/computeMetrics.ts`, `insights/analyzeSession.ts` |
| Results selector | `apps/myxtype/src/features/results/state/selectors.ts` |
| Result sync bus | `apps/myxtype/src/features/results/state/resultViewSlice.ts`, `hooks.ts` |
| Retry / Next | `apps/myxtype/src/features/session/state/useTypingLifecycle.ts` |

**Planned:**

| Concern | File |
|---|---|
| Shared API base | `packages/shell/src/api/myxApi.ts` |
| MyXtype endpoints | `apps/myxtype/src/store/api.ts` |
| Submission flow | `apps/myxtype/src/features/submission/` (`submissionSlice.ts`, `pendingSessions.ts`, `submissionListeners.ts`) |
| Preference hydrate | `packages/shell/src/state/preferencesHydrated.ts` + a remote-sync listener |
| HTTP contract | `services/api/api/openapi.yaml` |
| Server pipeline | `services/api/internal/session/`, `internal/metrics/`, `internal/leaderboard/`, `internal/store/` |
