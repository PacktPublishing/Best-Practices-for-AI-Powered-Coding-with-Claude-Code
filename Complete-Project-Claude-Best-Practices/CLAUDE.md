# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI Slide Deck Generator — a full-stack web app that converts Markdown into slide presentations with optional AI enhancement (OpenAI or local Ollama).

## Development Commands

```bash
# Install dependencies (run from each directory)
cd server && npm install
cd client && npm install

# Start both servers together (from server/)
cd server && npm run dev:both

# Start individually
cd server && npm run dev          # Backend on :3001 (nodemon)
cd client && npm start            # Frontend on :3000 (CRA dev server)

# Production
cd client && npm run build        # Build frontend
cd server && npm start            # Serve (node, no nodemon)

# Tests
cd client && npm test             # React tests (jest via react-scripts)
cd client && npm test -- --watchAll=false   # Single run
cd client && npm test -- MyComponent.test   # Single test file
```

## Architecture

**Monorepo with two independent npm projects** — `server/` (Express API) and `client/` (Create React App). The client proxies API requests to `:3001` in development (configured in `client/package.json` `"proxy"` field).

### Server (`server/`)

- **`index.js`** — Express app entry point. Configures helmet, CORS (localhost:3000), rate limiting (100 req/15min), and static serving for `/uploads` and `/exports`.
- **`routes/slides.js`** — All API routes under `/api/slides`. Handles generate, upload (multer), enhance, export, themes, and AI provider/status endpoints.
- **`services/aiService.js`** — Singleton `AIService` class supporting two providers: OpenAI (GPT-4o) and Ollama (local, default model `gemma3:4b`). Provider is switchable at runtime. Used for content enhancement and speaker notes generation.
- **`services/slideGenerator.js`** — Singleton. Orchestrates markdown parsing via `markdownParser`, optional AI enhancement, theme application. Also generates full HTML for presentation/PDF export.
- **`services/exportService.js`** — Exports to PDF (Puppeteer), HTML, Markdown, JSON. Files saved to `exports/` directory.
- **`utils/markdownParser.js`** — Uses `marked` library. Splits markdown on `\n---\n` to create slides. Classifies slides by type (title/code/image/content). Custom renderer adds CSS classes.
- **`middleware/validation.js`** — Joi schema validation for markdown input. Sanitizes script tags and JS event handlers.

### Client (`client/src/`)

- **`App.js`** — Root component. Checks server health on mount, renders editor + preview layout.
- **`hooks/useSlides.js`** — Central state management hook. Manages slides array, current slide index, theme, loading/error state, AI availability. All slide operations (generate, upload, enhance, navigate) live here.
- **`services/api.js`** — Axios client wrapping all `/api/slides/*` endpoints. Points to `:3001` in dev, relative paths in production.
- **Components**: `MarkdownEditor` (input), `SlidePreview` (display + navigation), `ThemeSelector`, `ExportOptions`, `AIProviderSelector`, `SpeakerNotes`, `PresentationMode`.

### Data Flow

1. User writes/uploads Markdown in `MarkdownEditor`
2. `useSlides.generateSlides()` calls `POST /api/slides/generate`
3. Server parses markdown on `---` separators into slide objects (id, content HTML, markdown, title, type)
4. If AI enhancement requested, content is processed through `aiService` before parsing
5. Client receives slides array and renders via `SlidePreview`

## Key Conventions

- Slides are separated by `---` (horizontal rule) in markdown source
- Slide types are auto-detected: `title` (has `# heading`), `code` (has triple backticks), `image` (has `![`), otherwise `content`
- All API responses follow `{ success: boolean, data: {...} }` or `{ success: boolean, error: string }` shape
- Server services are singletons (exported as `new Class()`)
- Themes are hardcoded in `slideGenerator.js` with `primaryColor`, `backgroundColor`, `accentColor`
- Valid themes: `default`, `dark`, `blue`, `green`

## Project Boundaries

### In-scope

- Markdown-to-slides conversion using `---` as the slide separator
- AI-powered content enhancement and speaker notes (OpenAI GPT-4o or local Ollama)
- Four hardcoded themes (default, dark, blue, green) applied at generation and export time
- Export to PDF (via Puppeteer), standalone HTML, Markdown, and JSON
- Markdown file upload (`.md` / plain text, 10 MB limit) with temporary storage in `uploads/`
- Keyboard-driven slide navigation and fullscreen presentation mode
- Runtime AI provider switching (OpenAI vs Ollama) — no restart required
- Input sanitization (script tags, JS event handlers) and Joi validation
- Rate limiting, Helmet security headers

### Out-of-scope

- User authentication, accounts, or sessions — the app is single-user with no login
- Database — no persistent storage; slides live in React state, exports are ephemeral files cleaned up after 24 hours
- Collaborative or real-time multi-user editing
- Custom or user-created themes — themes are hardcoded in `slideGenerator.js`
- Non-markdown input formats (PowerPoint, Google Slides, PDF import, etc.)
- Image upload or hosting — image slides reference external URLs only
- Deployment, CI/CD, or containerization configuration
- Internationalization / localization
- Server-side rendering of the React client

## Environment Variables (server/.env)

- `OPENAI_API_KEY` — Required for OpenAI features, optional overall
- `PORT` — Server port (default 3001)
- `OLLAMA_URL` — Ollama server URL (default `http://localhost:11434`)
- `OLLAMA_MODEL` — Ollama model name (default `gemma3:4b`)

## Environment Facts

| Tool       | Version                          |
|------------|----------------------------------|
| OS         | Windows NT 10.0.26200.0          |
| PowerShell | 5.1.26100.7705                   |
| Python     | 3.13.12                          |
| Node.js    | v24.13.0                         |
| Docker     | 29.2.0                           |
