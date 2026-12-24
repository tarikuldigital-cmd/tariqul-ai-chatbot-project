# Tariq AI — Full-Stack Architecture & AI Agent Handoff

This document describes the live Node.js + Express + React + Vite implementation of **Tariq AI** so any developer or AI coding agent can understand, run, and extend the project immediately after downloading the repository.

> Public brand name: **Tariq AI** (no dot).  
> Original PHP/MySQL planning docs live in `docs/01`–`docs/14` and `AGENTS.md`. This file documents the active **Node.js + React + Firebase Auth** full-stack build.

---

## 1. Stack Overview

| Layer | Technology | Entry / Location |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4 (`@tailwindcss/postcss`) | `src/App.tsx`, `src/components/*`, `src/index.css` |
| Backend | Node.js 22, Express 5 (`tsx server.ts` in dev, `node dist-server/server.js` in prod) | `server.ts`, `server/auth.ts`, `server/store.ts` |
| Authentication | Firebase Authentication (Google Sign-In popup) | `src/firebase.ts`, `firebase-applet-config.json`, `server/auth.ts` |
| Server Storage | MySQL or MariaDB (InnoDB). Tables are created on first use. The gateway key is stored with AES-256-GCM encryption | `server/db.ts`, `server/store.ts` |
| AI Gateway | OpenAI-compatible SSE streaming endpoint (`/chat/completions`), optional server-side Gemini fallback, two attempts at most. After HTTP 502, 503 or 504 the second attempt uses the fast model, and that model is used first for the next 5 minutes | `server/ai.ts` |
| Installable app | `vite-plugin-pwa`: manifest and service worker. API answers are never cached | `vite.config.ts`, `public/` |

> **Firebase note:** Firebase is used only for Google sign-in, through the owner's project `ai-tariq` (`firebase-applet-config.json`, public web values). All data is in MySQL. New site addresses must be added to Authentication > Settings > Authorized domains.

---

## 2. Project File Map

```text
/
├── index.html                        # HTML entry point & Bangla/mono fonts
├── package.json                      # Scripts: dev (tsx server.ts), build (vite build), start
├── postcss.config.js                 # Tailwind CSS v4 PostCSS plugin
├── vite.config.ts                    # Vite config (port 3000, allowedHosts: true)
├── tsconfig.json                     # TypeScript config
├── .env.example                      # Empty environment variable placeholders
├── firebase-applet-config.json       # Firebase public web configuration
├── server.ts                         # Express 5 server + API routes + Vite dev middleware
├── server/
│   ├── auth.ts                       # Firebase ID token verification & RBAC middleware
│   ├── ai.ts                         # AI providers: gateway, fast-model fallback, Gemini fallback
│   ├── db.ts                         # MySQL pool, table definitions, transactions
│   └── store.ts                      # Data persistence, quotas, encryption, chats, skills, stats
└── src/
    ├── main.tsx                      # React root mount
    ├── index.css                     # Tailwind v4 + @custom-variant dark + base typography
    ├── types.ts                      # Shared TypeScript interfaces
    ├── theme.ts                      # Static accent color themes (Emerald, Indigo, Amber, Rose)
    ├── firebase.ts                   # Firebase Auth Google Sign-In & ID token helper
    ├── api.ts                        # Typed frontend API & SSE stream client
    ├── App.tsx                       # App shell, navigation, auth/quota state, modals
    └── components/
        ├── AuthModal.tsx             # Google Login prompt (manual or after guest free limit)
        ├── AccountModal.tsx          # Profile, unique User ID, export, theme/accent, language
        ├── ChatView.tsx              # Easy/Pro chat UI, SSE stop, copy, regenerate, feedback, voice
        ├── EcommerceHub.tsx          # Streaming Product Kit Generator + Profit Calculator
        ├── SkillsView.tsx            # Dynamic skills library (managed from Admin Panel)
        └── AdminPanel.tsx            # Owner-only Admin Console (5 tabs)
```

---

## 3. Environment Variables & Secrets Boundary

Define secrets **only** in the server runtime environment (never in `VITE_*` variables, client code, logs, or markdown docs). See `.env.example`:

| Variable | Side | Purpose |
|---|---|---|
| `PORT` | Server | HTTP port (default `3000`) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Server | MySQL connection |
| `TRUST_PROXY_HOPS` | Server | Proxies in front of the app, used to find the guest's address (default `1`) |
| `OWNER_EMAIL` | Server | Verified Google email automatically promoted to `admin` on sign-in |
| `UNIFIED_BASE_URL` | Server | Default OpenAI-compatible AI gateway base URL (e.g. `https://ai.bunonfabrics.com/v1`) |
| `UNIFIED_API_KEY` | Server | Secret bearer token for the AI gateway (or set encrypted from Admin Panel) |
| `GEMINI_API_KEY` | Server | Optional server-side fallback via `@google/genai` if the primary gateway fails |
| `KEY_ENCRYPTION_SECRET` | Server | Secret passphrase hashed with SHA-256 for AES-256-GCM encryption of admin-entered API keys |

**Security rules enforced in code:**
- Raw API keys are **never** returned in any API response (`GET /api/admin/settings` returns only `apiKeyConfigured`, `apiKeySource`, and `apiKeyLast4`).
- Gateway URLs entered in the Admin Panel must be public `https` addresses. `isSafeExternalUrl()` checks them when saved, `resolvesToPublicAddress()` looks the name up before each call, and redirects are refused (SSRF protection).
- Message bodies are never written to server logs, including when a request is malformed.
- All protected `/api/chats/*` and `/api/admin/*` endpoints verify the Firebase ID token via Google Identity Toolkit (`accounts:lookup`) and enforce strict ownership or `role === 'admin'`.
- When a provider call fails before returning text, the reserved daily quota is automatically refunded.

---

## 4. Authentication, User IDs & Daily Quota Flow

1. **Client Sign-In (`src/firebase.ts`):**
   - Uses Firebase Auth `GoogleAuthProvider` with `signInWithPopup`.
   - Every authenticated user receives a permanent unique **Firebase UID** (`user.uid`), displayed in the Account modal (with copy button) and in the Admin Users table.
2. **Server Token Verification (`server/auth.ts`):**
   - Every request from `src/api.ts` attaches:
     - `Authorization: Bearer <firebaseIdToken>` (when signed in)
     - `x-guest-id: <random-persistent-id>` (used with hashed IP + User-Agent for guest tracking)
   - The server verifies the Bearer token against Google Identity Toolkit `accounts:lookup` (cached briefly by SHA-256 token hash) and calls `upsertVerifiedUser()`.
   - If `emailVerified === true` and `email === OWNER_EMAIL`, the user is granted `role: 'admin'`.
3. **Guest Free Limit → Login Gate:**
   - Unauthenticated visitors can send `guestDailyLimit` free messages per day (default **3**; adjustable in Admin Panel).
   - After hitting the limit, `POST /api/chat` returns HTTP `401` with `error.code: "login_required"`, and the frontend automatically opens `AuthModal` prompting Google Sign-In.
4. **Logged-In User Isolation:**
   - Signed-in users receive `userDailyLimit` messages per day (default **30**; admins can set per-user `dailyLimitOverride`).
   - Every chat record stores `userId === req.user.uid`. All read, rename, delete, feedback, and export routes check ownership on the server so User A can never access User B's chats.
   - Daily counters reset automatically when the UTC date (`YYYY-MM-DD`) changes.

---

## 5. Backend API Routes Reference

### Public / Health
- `GET /api/health` — Returns `{ status, app, database, yourIp, proxyChain }`. `database` is `ok` or `unavailable`.
- `GET /api/stream-test` — Sends 5 SSE events to confirm streaming is not buffered.
- `GET /api/bootstrap` — Returns `{ config, quota, user, isAdmin }`. Contains public config, enabled skills, and current guest/user quota (no secrets).

### Chat & Streaming
- `POST /api/chat` — Body: `{ message, mode: "auto" | "fast" | "deep", chatId?, history? }`.
  - Streams SSE events: `meta`, `chunk`, `error`, `done`.
  - Enforces maintenance mode, ban status, monthly budget cap, guest 3-msg daily limit, and user daily limit.
  - Persists completed turns to the authenticated user's chat history.

### Authenticated User Routes (`Authorization: Bearer <idToken>`)
- `GET /api/me` — Current user profile, `uid`, `role`, and daily quota.
- `GET /api/chats` — Lists only the signed-in user's chat summaries.
- `GET /api/chats/export/all` — Downloads all chats belonging to the signed-in user as JSON.
- `GET /api/chats/:id` — Returns one chat (owner only).
- `POST /api/chats` — Creates an empty chat owned by the user.
- `PATCH /api/chats/:id` — Renames a chat (owner only).
- `DELETE /api/chats/:id` — Deletes a chat (owner only).
- `POST /api/chats/:id/messages/:msgId/feedback` — Stores `up`, `down`, or `null` feedback.

### Owner / Admin Routes (`requireAuth` + `requireAdmin`)
- `GET /api/admin/overview` — Real KPI counts, 7-day message chart data, monthly budget usage, model breakdown.
- `GET /api/admin/settings` — Returns gateway settings with masked API key metadata (never raw key).
- `PATCH /api/admin/settings` — Updates gateway Base URL, encrypted API key (`newApiKey`, or `"__CLEAR__"`), routing models, `maxTokens`, `systemPrompt`, daily limits, monthly cap, maintenance mode, notice banners, and UI feature flags.
- `POST /api/admin/test-gateway` — Tests live connectivity against the configured gateway URL and key.
- `GET /api/admin/users` — Lists all registered Google users with UID, role, status, and daily/total counts.
- `PATCH /api/admin/users/:uid` — Updates `role` (`user` | `admin`), `banned`, or `dailyLimitOverride`.
- `GET /api/admin/skills` — Lists all skills (enabled and disabled).
- `POST /api/admin/skills` — Creates a new skill.
- `PATCH /api/admin/skills/:id` — Edits or toggles a skill.
- `DELETE /api/admin/skills/:id` — Deletes a skill.

---

## 6. Frontend Views & Features

### Normal User Interface (`/`)
- **Easy Mode (default)** hides model labels and routing jargon; **Pro Mode** reveals `Auto / Fast / Deep` selector and responding model label.
- **Real SSE Streaming** with AbortController **Stop** button, **Copy**, **Regenerate**, and **Like/Dislike** feedback.
- **Voice Typing** using the browser Web Speech API (`bn-BD` / `en-US`) with graceful fallback notices.
- **E-Commerce Hub**: Streaming **Product Kit Generator** (captions, ad copy, description, hashtags, FAQ replies) + exact unit-economics **Profit Calculator** (accounts for buy cost, selling price, delivery charge, ad cost, packaging, and return rate).
- **Dynamic Skills Library**: Category-filtered preset workflows loaded directly from `/api/bootstrap`.
- **Theme & Language**: Bilingual **Bangla / English** toggle, **Light / Dark** class-based mode (`@custom-variant dark`), and 4 customizable accent colors (Emerald, Indigo, Amber, Rose).

### Owner Admin Panel (`/admin`)
- Accessible only when signed in with an `admin` account (`role === 'admin'`).
- **Overview** · **AI Gateway & API** · **Users** · **Skills** · **Interface & Flags** (toggles E-Commerce Hub, Skills, Voice Typing, Pro Mode, Easy Mode default, Guest Chat, Maintenance Mode, and Notice Banners).

---

## 7. Running Locally (After Download)

```bash
npm install
cp .env.example .env
# Fill in UNIFIED_API_KEY, UNIFIED_BASE_URL, OWNER_EMAIL, KEY_ENCRYPTION_SECRET (and optional GEMINI_API_KEY)
npm run dev      # Starts Express + Vite middleware on http://localhost:3000
npm run build    # Compiles React frontend into /dist
NODE_ENV=production npm start
```

Before and after a release: `npm test` and `./scripts/smoke.sh <address>`. Settings: `docs/15-agent-credentials-and-patches.md`.
