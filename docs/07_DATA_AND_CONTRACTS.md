# Data model and internal API

Canonical TypeScript interface: `contracts/domain.ts`. All data operations asynchronous; no remote API. Storage adapters must pass the same contract tests except persistence/wipe across process (web intentionally ephemeral). User-facing errors map to typed codes `VALIDATION`, `NOT_FOUND`, `STORAGE_UNAVAILABLE`, `WIPE_INCOMPLETE`, `CORRUPT_DATA`; error text never contains input or stack trace. ID uses secure random UUID v4; injected deterministic IDs in tests. Use clock injection and normalized UTC ISO strings (`YYYY-MM-DDTHH:mm:ss.sssZ`). Validate parsing and canonical round trip.

## Database v3 (SQLCipher on iOS)
```
CREATE TABLE thoughts (
 id TEXT PRIMARY KEY NOT NULL,
 text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 1000),
 drawing TEXT CHECK(drawing IS NULL OR length(drawing)<=18000),
 next_step TEXT CHECK(next_step IS NULL OR length(next_step) <= 300),
 revisit_at TEXT,
 status TEXT NOT NULL CHECK(status IN ('open','handled')),
 origin TEXT NOT NULL DEFAULT 'note' CHECK(origin IN ('note','boat')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, handled_at TEXT,
 CHECK((status='open' AND handled_at IS NULL) OR (status='handled' AND handled_at IS NOT NULL))
);
CREATE INDEX thoughts_order ON thoughts(status,revisit_at,created_at,id);
CREATE INDEX thoughts_return ON thoughts(origin,status,revisit_at);
CREATE TABLE settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 onboarding_accepted INTEGER NOT NULL CHECK(onboarding_accepted IN(0,1)),
 reduce_motion INTEGER NOT NULL CHECK(reduce_motion IN(0,1))
);
INSERT INTO settings VALUES (1,0,0);
PRAGMA user_version = 3;
```
Run after encryption key applied, in transaction; schema version read after key. Future migrations sequential, transactional, preserve existing data or rollback. Use bound parameters for user data. List query `ORDER BY (revisit_at IS NULL), revisit_at ASC, created_at ASC, id ASC` within selected status. Return `nextOffset` only when additional records exist (fetch limit+1). UI resets pagination after mutation. Delete nonexistent ID is idempotent; update nonexistent ID fails NOT_FOUND. Schema 3 adds `origin` (existing rows become `note`) and preserves existing `rating_pairs`. New ratings are session-only ([ADR 0011](adr/0011-return-eligibility.md)). `lake(nowMs)` returns the ID of the earliest open `boat` with `revisit_at <= now` (ordered by revisit, creation, id) and whether any open boat has a future `revisit_at`; undated and handled boats never return. Origin is set on insert and never changed by edits. Disable duplicate tap while pending; IDs stable across retry. No persisted mood, new rating, session history or perspective draft.

## Domain functions to implement
- `recommend(mood: Mood): Experience` exactly RECOMMENDATION mapping; skip -> unsure. Recommendation is just a default. Direct entry uses `unsure` and no before rating.
- `normalizeThought(input: ThoughtInput, nowMs: number): { text: string; drawing?: string; nextStep: string | null; revisitAt: ISOInstant | null }` trims Unicode whitespace, rejects empty text without a drawing and text over 1000 Unicode code points. Schema 2 permits an optional validated drawing and uses the text label “Drawing” for a drawing alone (see [ADR 0004](adr/0004-set-something-down.md)). The next step is trimmed, blank -> null, max 300 code points. Invalid/nonfuture timestamps rejected for new date or reschedule; unchanged previously saved overdue timestamp allowed when editing text via separate update validation. Reject control characters except newline/tab; display as plain text, never HTML. Do not silently truncate.
- `resolveRevisit(choice: RevisitChoice, nowMs: number, custom?: ISOInstant): ISOInstant | null` `later_today`: now + 2h if still same local date, otherwise next local midnight minus one minute if strictly future; if no future minute available, show error and offer tomorrow. `tomorrow`: 09:00 next local calendar date (not +24h); `custom`: valid future instant; `none`: null. Use local calendar date constructors and test DST; native/web picker shows local time; if nonexistent DST time reject or ask user to confirm displayed normalized time; ambiguous time shows resulting local time and UTC offset. Never silently alter saved instant when timezone changes. Render absolute date/time with timezone on detail; list can use relative labels.
- Return use cases: `dockBoat(id, nextStep)` keeps the thought open, clears `revisitAt` and validates the next step; `sailAgain(id, revisitAt)` requires a future instant; `lightenBoat(id)` marks it handled; letting go calls `deleteThought` only after the UI's separate confirmation.
- `isDue(thought: Thought, nowMs: number): boolean` iff open, date non-null and <= now. Handled rows excluded from due list. Mark handled sets handledAt/updatedAt now; reopen clears handledAt and sets updatedAt; revisit date retained. List sections ready / later / no date.
- `isRating(value: unknown): value is Rating` only integer 0..10; no string coercion, NaN, infinity, null or decimals.
- `transitionTimer(state: TimerState, action: TimerAction): TimerState` start from idle; pause accumulates max(0, now-start), resume sets anchor; tick ends at duration when elapsed >= duration; end marks early unless already reached duration. Untimed never auto-finishes; finished is terminal. Clamp displayed elapsed to duration, remaining = max(0, duration*1000 - elapsed); round remaining up to seconds. Recompute on foreground; app background may throttle ticks. Use monotonic clock when possible; on wall-clock rollback don't subtract elapsed; on substantial clock jump treat as best-effort and never claim exact time. No alarm or sound. Invalid transitions no-op.

## Application layer
`createThought(input, deps): Promise<Thought>` validates then inserts; `editThought(id,input,deps)`, `markHandled(id,deps)`, `reopenThought(id,deps)`, `deleteThought(id,deps)` use repository; `completeSession(session, after, explicitConsent, deps): Promise<'saved'|'skipped'>` skips unless both valid and explicit consent. `wipeData(deps): Promise<void>` clears active session/drafts, calls repository wipe, returns to welcome only on success; on failure lock access to stored data and retry. `deps` includes repository, clock, ID generator; stable ID for save retry passed through controller. No HTTP endpoints or network credentials are required. Any future API must have separate authorization/consent/threat model and contract; do not scaffold now.
