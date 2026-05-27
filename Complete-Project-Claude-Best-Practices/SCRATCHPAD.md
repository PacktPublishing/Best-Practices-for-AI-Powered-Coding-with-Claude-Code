# SCRATCHPAD.md

Working document for the AI Slide Deck Generator project. Tracks analysis, architecture decisions, and project progress.

---

## 1. Slide Generation Flow Analysis

### Full Request Lifecycle

```
Client                          Server
──────                          ──────
MarkdownEditor.onSubmit
  └─> useSlides.generateSlides()
        └─> slidesAPI.generateSlides()           ──POST /api/slides/generate──>
              (axios, 30s timeout)                    │
                                                      ├─ validation.validateMarkdown (Joi)
                                                      ├─ validation.sanitizeInput (regex strip)
                                                      ├─ slideGenerator.generateSlides()
                                                      │     ├─ markdownParser.validateMarkdown()
                                                      │     ├─ [optional] aiService.enhanceSlideContent()
                                                      │     │     ├─ OpenAI GPT-4o  (max_tokens: 1000)
                                                      │     │     └─ OR Ollama      (num_predict: 800, 120s timeout)
                                                      │     ├─ markdownParser.parseToSlides()
                                                      │     │     ├─ split on \n---\n
                                                      │     │     ├─ marked.parse() per slide
                                                      │     │     ├─ extractTitle()
                                                      │     │     └─ determineSlideType()
                                                      │     └─ attach theme + metadata
                                                      └─ res.json({ success, data })
              <─────────────────────────────────
        setSlides(response.data.slides)
        setCurrentSlide(0)
```

### File Upload Variant

```
MarkdownEditor (file select)
  └─> useSlides.uploadFile()
        └─> slidesAPI.uploadFile()               ──POST /api/slides/upload──>
              (FormData, multipart)                   │
                                                      ├─ multer diskStorage (uploads/)
                                                      ├─ fs.readFile → sanitizeInput
                                                      ├─ fs.unlink (cleanup temp file)
                                                      ├─ slideGenerator.generateSlides()
                                                      │     (same path as above)
                                                      └─ res.json({ success, data })
```

### Enhance Single Slide

```
(user action on specific slide)
  └─> useSlides.enhanceSlide(slideId, content, type)
        └─> slidesAPI.enhanceSlide()             ──POST /api/slides/enhance/:slideId──>
                                                      │
                                                      ├─ sanitizeInput(content)
                                                      ├─ slideGenerator.enhanceSlide()
                                                      │     ├─ aiService.enhanceSlideContent(content, type)
                                                      │     └─ markdownParser.parseToSlides(enhanced)
                                                      └─ res.json({ success, data })
```

### Export Flow

```
ExportOptions (format selection)
  └─> slidesAPI.exportSlides()                   ──POST /api/slides/export/:format──>
                                                      │
                                                      ├─ switch(format):
                                                      │   pdf  → exportService.exportToPDF()
                                                      │           ├─ slideGenerator.generatePDFHTML()
                                                      │           ├─ puppeteer.launch()
                                                      │           ├─ page.setContent(html)
                                                      │           └─ page.pdf() → exports/
                                                      │   html → exportService.exportToHTML()
                                                      │           └─ slideGenerator.generatePresentationHTML()
                                                      │   markdown → exportService.exportToMarkdown()
                                                      │   json     → exportService.exportToJSON()
                                                      └─ res.json({ success, data: { downloadUrl, size } })
```

### Speaker Notes Flow

```
SpeakerNotes component
  └─> slidesAPI.generateSpeakerNotes()           ──POST /api/slides/ai/speaker-notes──>
                                                      │
                                                      ├─ aiService.generateSpeakerNotes()
                                                      │     ├─ OpenAI (max_tokens: 400)
                                                      │     └─ OR Ollama (num_predict: 800)
                                                      └─ res.json({ success, data })
```

---

## 2. Where Usage Tracking Could Be Added

### Server-Side Tracking Points

| # | Location | File:Line | What to Track | Why |
|---|----------|-----------|---------------|-----|
| 1 | **Slide generation** | `routes/slides.js:39` (`POST /generate`) | Request count, markdown size (bytes), slide count produced, theme chosen, enhance flag, response time | Core feature — measures primary usage |
| 2 | **File upload** | `routes/slides.js:60` (`POST /upload`) | Upload count, file size, original filename extension, processing time | Tracks file-based usage vs. direct input |
| 3 | **AI enhancement (bulk)** | `services/slideGenerator.js:42-48` (inside `generateSlides`) | AI call count, provider used, success/failure, latency, fallback-to-original events | Monitors AI reliability and cost |
| 4 | **AI enhancement (single slide)** | `routes/slides.js:99` (`POST /enhance/:slideId`) | Per-slide enhancement count, slide type, provider, latency | Tracks granular AI usage |
| 5 | **Speaker notes generation** | `routes/slides.js:248` (`POST /ai/speaker-notes`) | Request count, provider, latency, token usage | Separate AI cost center |
| 6 | **Export** | `routes/slides.js:147` (`POST /export/:format`) | Format distribution (pdf/html/md/json), slide count, export file size, PDF generation time | Identifies most-used export formats, Puppeteer load |
| 7 | **AI provider switch** | `routes/slides.js:220` (`POST /ai/provider`) | Provider switch frequency, from→to direction | Reveals provider preference patterns |
| 8 | **Theme selection** | `routes/slides.js:132` (`GET /themes`) + generate body | Theme distribution | Informs whether more themes are needed |
| 9 | **Rate limiter hits** | `index.js:14` (rateLimit config) | 429 response count per IP window | Detects abuse or undersized limits |
| 10 | **Error rates** | Global error handler `index.js:45` | Error count by route, error type, stack trace hash | Reliability monitoring |

### Client-Side Tracking Points

| # | Location | File | What to Track | Why |
|---|----------|------|---------------|-----|
| 11 | **Session start** | `App.js:28` (health check useEffect) | Session count, server connection success/failure | User engagement baseline |
| 12 | **Slide navigation** | `useSlides.js:115-127` (next/prev/goTo) | Navigation events, slides viewed vs. total, time per slide | Engagement depth |
| 13 | **Editor interactions** | `MarkdownEditor` component | Markdown length at submit, time-to-submit, edit count before submit | Content creation patterns |
| 14 | **Presentation mode** | `PresentationMode` component | Fullscreen entry/exit, duration in presentation mode | Feature adoption |
| 15 | **Export clicks** | `ExportOptions` component | Format chosen client-side (pre-confirmation) | Intent vs. completion funnel |

### Recommended Tracking Architecture

```
Option A: Lightweight middleware (no external deps)
  └─ Express middleware on /api/slides/* that logs to structured JSON
  └─ In-memory counters with periodic flush to a JSON file in data/
  └─ Pros: zero dependencies, works offline
  └─ Cons: no persistence across restarts (unless flushed), no dashboarding

Option B: Event emitter pattern
  └─ Node EventEmitter in a services/usageTracker.js singleton
  └─ Emit events at each tracking point, listeners aggregate
  └─ Pros: decoupled from route logic, easy to swap storage backend
  └─ Cons: more boilerplate upfront

Option C: Express middleware + SQLite
  └─ sqlite3 or better-sqlite3 for durable local storage
  └─ Queryable usage history
  └─ Pros: persistent, queryable, still no external service
  └─ Cons: adds a dependency, mild schema management overhead
```

---

## 3. Edge Cases

### Markdown Parsing

| # | Edge Case | Current Behavior | Potential Issue |
|---|-----------|------------------|-----------------|
| 1 | Empty markdown (whitespace only) | `useSlides` checks `content.trim()` client-side; Joi requires `content` server-side | Double validation is good, but `markdownParser.validateMarkdown` only checks type + length, not emptiness after trim |
| 2 | No `---` separators | `parseToSlides` fallback returns single slide with full content | Works, but user may expect auto-splitting on `## headings` |
| 3 | Consecutive `---` separators (`---\n---\n---`) | `.filter(slide => slide.trim().length > 0)` removes empty splits | Correct, but slide IDs will have gaps in mental model (e.g., slides 1, 2 with 5 separators) |
| 4 | `---` inside code blocks | Split regex `\n---\n` doesn't respect fenced code blocks | **Bug risk**: a code block containing `---` on its own line will incorrectly split the slide |
| 5 | Very large slide count (100+ slides) | No limit on number of slides | Puppeteer PDF export with 100+ slides could OOM or timeout |
| 6 | Markdown with `<script>` tags | `sanitizeInput` strips `<script>` tags via regex | Regex-based sanitization can be bypassed (e.g., `<scr<script>ipt>`) — nested tag edge case |
| 7 | Markdown > 100KB | `markdownParser.validateMarkdown` rejects; Joi also caps at 100000 chars | 100000 chars != 100KB for multi-byte content (UTF-8). Joi validates char count, not byte count |
| 8 | AI enhancement returns non-markdown | `enhanceSlideContent` returns raw AI output | AI could return explanatory text, markdown fences, or conversation-style response instead of clean markdown |
| 9 | AI enhancement returns content with `---` | Enhanced content is parsed by `parseToSlides` | May produce more/fewer slides than original, breaking single-slide enhance expectations |
| 10 | Upload non-UTF8 file | `fs.readFile(path, 'utf8')` | Binary or non-UTF8 files will produce garbled content, not an error |
| 11 | Concurrent exports | Each export writes to `exports/` with timestamp-based names | `Date.now()` collision if two exports happen in same millisecond (unlikely but possible) |
| 12 | `slideId` parameter as non-integer | `parseInt(slideId)` in enhance route | `parseInt("abc")` returns `NaN`, passed into enhanceSlide without validation |
| 13 | Ollama model not pulled | `callOllama` sends request to Ollama | Ollama returns an error if model isn't pulled; error message may be unclear to user |
| 14 | `theme` in request body not matching known theme | `this.themes[theme] \|\| this.themes.default` fallback | Silent fallback — user won't know their requested theme was invalid |
| 15 | Client 30s timeout vs. Ollama 120s timeout | Axios timeout is 30s, Ollama call can take up to 120s | Client will timeout and show error while server is still waiting for Ollama. The request succeeds server-side but the client never sees the result |

### Export-Specific

| # | Edge Case | Risk |
|---|-----------|------|
| 16 | Puppeteer not installed / Chrome not found | `exportToPDF` throws; user sees generic "PDF export failed" |
| 17 | `exports/` directory deleted at runtime | `ensureExportsDir` only runs at construction time, not before each export |
| 18 | Export file downloaded but never cleaned up (cleanup not scheduled) | `cleanupOldFiles` exists but is never called anywhere in the codebase |
| 19 | Slide `content` contains absolute local file paths in `<img>` | PDF/HTML export will render broken images |

---

## 4. Performance-Sensitive Paths

### Critical Hot Paths

| Priority | Path | Concern | Current Mitigation |
|----------|------|---------|-------------------|
| **P0** | `POST /api/slides/export/pdf` — Puppeteer launch | Launches a full Chromium instance per request. ~500ms-2s cold start, ~200MB memory per instance | None. No pooling, no concurrency limit. Two simultaneous PDF exports = two Chromium instances |
| **P0** | AI enhancement via Ollama (`callOllama`) | 120s timeout, blocks the entire request. Local GPU/CPU bound | Timeout cap at 120s. No queue, no abort, no streaming |
| **P1** | AI enhancement via OpenAI | Network-bound, depends on OpenAI latency (~1-5s typical) | No retry, no circuit breaker. Single failure = enhancement skipped silently in bulk mode |
| **P1** | `marked.parse()` for large slides | Synchronous markdown parsing on the event loop | `validateMarkdown` caps input at 100KB, which bounds the worst case |
| **P2** | Rate limiter (100 req/15min per IP) | In-memory store. Resets on server restart. Shared across all endpoints | Fine for single-user app, but if deployed behind reverse proxy, all users may share one IP |
| **P2** | Static file serving for `/exports` | Files served directly by Express, not a CDN or nginx | Acceptable for single-user, but large PDF files served through Node is suboptimal |
| **P3** | `sanitizeInput` regex | Three `.replace()` calls per input | Negligible for typical input sizes. Could be slow for pathological 100KB inputs with many matches |

### Latency Budget Breakdown (Estimated)

```
Generate (no AI):      ~50ms  (validate + parse + respond)
Generate (with AI):    ~2-30s (depends on provider)
  ├─ OpenAI:           ~1-5s
  └─ Ollama (local):   ~5-30s (model dependent)
Export PDF:            ~2-10s (Puppeteer launch + render + PDF generation)
Export HTML/MD/JSON:   ~10-50ms (string concat + file write)
Speaker Notes:         ~1-10s (AI call)
```

### Memory Pressure Points

1. **Puppeteer** — Each instance uses ~200MB. No concurrent request limit.
2. **Express `json({ limit: '10mb' })** — A 10MB JSON body is fully buffered in memory.
3. **Multer file upload** — 10MB file written to disk (good), then read entirely into memory as string.
4. **`generatePresentationHTML` / `generatePDFHTML`** — Builds full HTML string in memory with all slides. For 100+ slides, this string can be large.
5. **Ollama response** — `stream: false` means the entire response is buffered, not streamed.

---

## 5. Risks and Assumptions

### Risks

| # | Risk | Severity | Likelihood | Detail |
|---|------|----------|------------|--------|
| R1 | **Sanitization bypass** | High | Medium | Regex-based XSS prevention (`sanitizeInput`) is fragile. `marked` has `sanitize: false`. A crafted markdown input could inject HTML that bypasses the three regex patterns. Example: `<img src=x onerror=alert(1)>` — the `on\w+=` regex strips `onerror=` but `<img src=x oNeRrOr=alert(1)>` with mixed case is also handled by `/gi`. However, `<svg/onload=alert(1)>` patterns or `&#x6F;nload=` HTML entities could bypass. |
| R2 | **Puppeteer resource exhaustion** | High | Medium | No concurrency guard on PDF export. If multiple exports are triggered simultaneously (even by one user rapidly clicking), multiple Chromium instances launch. On a machine with limited RAM, this can crash the server. |
| R3 | **AI cost runaway (OpenAI)** | Medium | Low | No token budget or usage cap. Each enhancement call uses GPT-4o. A user could trigger many enhance calls without any throttle beyond the global rate limiter (100 req/15 min). |
| R4 | **Client-server timeout mismatch** | Medium | High | Axios client timeout (30s) < Ollama server timeout (120s). Enhancement requests via Ollama will routinely exceed 30s for larger content, causing the client to show an error while the server continues processing. Wasted compute. |
| R5 | **Export cleanup never runs** | Low | Certain | `cleanupOldFiles()` method exists in `exportService.js:140` but is **never invoked** — no cron, no setInterval, no startup call. Export files accumulate indefinitely until manual cleanup. |
| R6 | **Singleton state in multi-instance deploy** | Medium | Low | `aiService` stores `currentProvider` in instance memory. If the app were ever load-balanced across multiple instances, provider state would be inconsistent. (Single-user app today, so low likelihood.) |
| R7 | **`---` code block splitting** | Medium | Medium | As noted in edge case #4, `---` inside fenced code blocks will split slides incorrectly. This is a correctness bug that affects any user showing YAML front matter, markdown examples, or horizontal rules in code samples. |

### Assumptions

| # | Assumption | Basis | What Breaks If Wrong |
|---|------------|-------|----------------------|
| A1 | Single-user operation | CLAUDE.md states "single-user with no login" | Rate limiter (100/15min) could be too restrictive for rapid development workflows; or too loose if exposed publicly |
| A2 | AI services are optional | Code gracefully falls back when AI is unavailable | Core generate flow works without AI, but the `enhance` flag silently does nothing if AI is down — no user-visible feedback that enhancement was skipped |
| A3 | Export files are ephemeral | CLAUDE.md says "cleaned up after 24 hours" | But cleanup is never actually triggered (R5). Files persist indefinitely. |
| A4 | Ollama is running locally | Default URL `http://localhost:11434` | `isAvailable()` for Ollama returns `true` without testing connection (line 219). The actual connection test only happens on `GET /ai/status`. Users could select Ollama as provider and only find out it's down when they try to enhance. |
| A5 | `marked` output is safe | `sanitize: false` in marked options, relying on `sanitizeInput` | See R1. The sanitization layer is regex-based and incomplete. |
| A6 | Puppeteer and Chrome are available | `exportToPDF` calls `puppeteer.launch()` | No pre-check. If Chromium isn't installed or can't launch, the error message is opaque. |
| A7 | All markdown content is UTF-8 | `fs.readFile(path, 'utf8')` for uploads | Non-UTF-8 files will produce garbled output rather than a clear error |

---

## 6. Project Progress Tracker

### Current Status: Implementation Phase

| Task | Status | Notes |
|------|--------|-------|
| Read CLAUDE.md and understand project scope | Done | Full-stack monorepo, Express + CRA |
| Trace slide generation flow (generate endpoint) | Done | See section 1 |
| Trace file upload flow | Done | See section 1 |
| Trace AI enhancement flow (bulk + single) | Done | See section 1 |
| Trace export flow (all 4 formats) | Done | See section 1 |
| Trace speaker notes flow | Done | See section 1 |
| Identify usage tracking insertion points | Done | 15 points identified (section 2) |
| Catalog edge cases | Done | 19 cases identified (section 3) |
| Identify performance-sensitive paths | Done | 6 paths ranked P0-P3 (section 4) |
| Document risks and assumptions | Done | 7 risks, 7 assumptions (section 5) |
| Propose usage tracking architecture | Done | 3 options outlined (section 2) |
| **Implement usage tracking (server-side)** | **Done** | ADR-001 resolved. See section 8 for details |
| Server-side usage tracking tests | Done | Tests passed (run interactively, no test files persisted) |
| Client-side usage tracking tests | Skipped | Deferred — not yet started |

### Backlog

| Task | Priority | Depends On |
|------|----------|------------|
| Fix `---` inside code blocks splitting bug (R7) | High | — |
| Add Puppeteer concurrency guard (R2) | High | — |
| Align client/server timeouts (R4) | Medium | — |
| Wire up `cleanupOldFiles` on interval or startup (R5) | Medium | — |
| Evaluate sanitization approach — consider DOMPurify or rehype-sanitize (R1) | High | — |
| Add connection pre-check for Ollama before allowing provider switch (A4) | Low | — |
| ~~Add usage tracking dashboard / reporting endpoint~~ | ~~Low~~ | **Done** — `UsageStats` floating panel component added to client |

---

## 7. Architecture Decision Log

### ADR-001: Usage Tracking Approach — DECIDED & IMPLEMENTED

**Context**: No usage tracking exists. Need to understand feature adoption, AI cost, and performance.

**Options considered**: See section 2 (Option A / B / C).

**Decision**: Option A simplified — singleton service (`server/services/usageTracker.js`) writing a single JSON file (`data/usage.json`) to disk. In-memory accumulation with 5-second debounced writes. Zero new dependencies (Node built-ins only). Persists across restarts via synchronous load on startup. Graceful shutdown flushes pending writes via SIGINT/SIGTERM handlers. New `GET /api/slides/usage` endpoint exposes collected data.

**Constraints**: No external databases, no new npm packages. File-based persistence only.

**Status**: Implemented. See section 8 for file-level details.

### ADR-002: Sanitization Strategy (Pending)

**Context**: Current regex-based `sanitizeInput` is fragile. `marked` runs with `sanitize: false`.

**Options**:
- A) Keep regex, expand patterns (low effort, still fragile)
- B) Use DOMPurify server-side via jsdom (robust, adds dependency)
- C) Switch marked to use `sanitize: true` (deprecated in marked v4+)
- D) Post-process with rehype-sanitize in a unified/remark pipeline (most robust, larger refactor)

**Decision**: TBD.

---

## 8. Usage Tracking Implementation (ADR-001)

### Files Created

| File | Purpose |
|------|---------|
| `server/services/usageTracker.js` | Singleton `UsageTracker` class. In-memory data store with 5s debounced writes to `data/usage.json`. Synchronous load on startup (`loadSync`). `track(event, metadata)` method for all event types. `flush()` for graceful shutdown. `getData()` returns deep-cloned snapshot. |

### Files Modified

| File | Changes |
|------|---------|
| `server/routes/slides.js` | Added `require('../services/usageTracker')` (line 10). Instrumented 6 route handlers with `usageTracker.track()` calls (success + error paths): `POST /generate`, `POST /upload`, `POST /enhance/:slideId`, `POST /export/:format`, `POST /ai/provider`, `POST /ai/speaker-notes`. Added new `GET /usage` endpoint (lines 325-332). Each instrumented route captures `start = Date.now()` at entry and passes `durationMs` on completion. |
| `server/index.js` | Added `require('./services/usageTracker')` (line 58). Added SIGINT and SIGTERM handlers (lines 60-69) that call `usageTracker.flush()` before `process.exit(0)`. |

### Data Schema (`data/usage.json`)

```json
{
  "version": 1,
  "startedAt": "ISO timestamp",
  "lastUpdatedAt": "ISO timestamp",
  "endpoints": {
    "generate":       { "count": 0, "totalDurationMs": 0, "errors": 0 },
    "upload":         { "count": 0, "totalDurationMs": 0, "errors": 0 },
    "enhance":        { "count": 0, "totalDurationMs": 0, "errors": 0 },
    "export":         { "count": 0, "totalDurationMs": 0, "errors": 0 },
    "speakerNotes":   { "count": 0, "totalDurationMs": 0, "errors": 0 },
    "providerSwitch": { "count": 0, "totalDurationMs": 0, "errors": 0 }
  },
  "totals": { "slidesGenerated": 0, "aiEnhancements": 0, "errors": 0 },
  "ai": {
    "openai": { "count": 0, "errors": 0 },
    "ollama": { "count": 0, "errors": 0 }
  },
  "exports": { "pdf": 0, "html": 0, "markdown": 0, "json": 0 },
  "themes": { "default": 0, "dark": 0, "blue": 0, "green": 0 }
}
```

### Tracking Points Covered

| Tracking Point (from section 2) | Covered? | How |
|----------------------------------|----------|-----|
| #1 Slide generation | Yes | `routes/slides.js` POST /generate — tracks count, duration, slide count, theme, enhance flag, content size |
| #2 File upload | Yes | `routes/slides.js` POST /upload — tracks count, duration, slide count, theme, enhance flag, file size |
| #3 AI enhancement (bulk) | Partial | Tracked via enhance flag on generate, but not separately instrumented inside `slideGenerator` |
| #4 AI enhancement (single) | Yes | `routes/slides.js` POST /enhance/:slideId — tracks count, duration, slide type, AI provider |
| #5 Speaker notes | Yes | `routes/slides.js` POST /ai/speaker-notes — tracks count, duration, AI provider |
| #6 Export | Yes | `routes/slides.js` POST /export/:format — tracks count, duration, format, slide count, file size |
| #7 AI provider switch | Yes | `routes/slides.js` POST /ai/provider — tracks count, provider name |
| #8 Theme selection | Yes | Tracked as part of generate/upload metadata |
| #9 Rate limiter hits | No | Not instrumented (would require custom handler on rate limiter) |
| #10 Error rates | Yes | Each route tracks errors via `{ error: true }` path + global `totals.errors` counter |
| #11-15 Client-side | No | Client-side tracking not implemented |

### Notes

- The `data/` directory is created lazily by `ensureDataDir()` on first write. It does not exist until the first `writeToDisk()` call fires (5s after first tracked event).
- No test files were persisted to disk. Server-side tests were run interactively and passed.
- The `GET /api/slides/usage` endpoint returns the full data snapshot (deep clone via JSON round-trip).

---

## 9. Usage Stats Panel (Client-Side UI)

### Files Created

| File | Purpose |
|------|---------|
| `client/src/components/UsageStats.js` | Self-contained floating panel component. Toggle button (fixed bottom-right, `📊`/`✕`), glassmorphic panel with sections: summary cards (Total Slides, AI Calls, Errors), endpoint breakdown (count, avg duration, errors), AI provider counts, export format & theme counts, timestamps. Fetches from `GET /api/slides/usage` on open + manual refresh. All local state, no props. |

### Files Modified

| File | Changes |
|------|---------|
| `client/src/services/api.js` | Added `getUsageStats()` method to `slidesAPI` — calls `GET /slides/usage` |
| `client/src/App.js` | Imported `UsageStats` component, rendered it before closing `</div>` in the connected state return |

### Design Decisions

- **No auto-polling** — stats are fetched on panel open and manual refresh only, to avoid unnecessary requests
- **Inline styles** — matches project convention; avoids `.card` hover transform side effect
- **Rendered unconditionally** — toggle button always visible when server is connected; panel content fetched lazily
- **Glassmorphic card** — uses `backdrop-filter: blur(10px)` with semi-transparent white background, consistent with modern card aesthetic without relying on `.card` class

---

*Last updated: 2026-02-11*
