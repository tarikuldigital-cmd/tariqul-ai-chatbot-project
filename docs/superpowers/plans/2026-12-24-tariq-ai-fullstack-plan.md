# Tariq AI Full-Stack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Tariq AI (`ai.tariqul.digital`) as a Node.js + React + Vite web application integrated directly with the FreeLLM API gateway (`ai.bunonfabrics.com`), featuring Firebase Authentication & Firestore persistence, an Admin Panel for gateway routing settings, and Google Drive chat history backup/syncing.

**Architecture:** A lightweight Node.js Express/Fastify backend acting as a secure proxy and session manager, coupled with a React + Vite frontend styled with Tailwind CSS. Authentication is handled via Firebase Auth (supporting Google/Email login), chat history and user preferences are synced to Firestore and optionally backed up to Google Drive via OAuth. AI routing is completely offloaded to the FreeLLM gateway (`ai.bunonfabrics.com/v1/chat/completions`) using unified API keys.

**Tech Stack:** Node.js, React, Vite, Tailwind CSS, Firebase (Auth & Firestore), FreeLLM Gateway API (`ai.bunonfabrics.com`), Google Drive API (OAuth 2.0).

**Spec:** Integrated design based on user requirements for Tariq AI v1.

## Global Constraints
- Domain: `ai.tariqul.digital` (Hostinger Node.js 22 environment, `server.js` entry point).
- Public Name: **Tariq AI** (without a dot; never link to `tariq.ai`).
- Gateway: `ai.bunonfabrics.com` (`/v1/chat/completions`, supporting `auto` and `auto:fast` models).
- Secrets: Stored securely in environment variables; never hardcoded in the client bundle.
- Language: Bangla first, English available; mobile-first and optimized for slow connections.

## Review Focus
1. **API Gateway Failover & 429 Errors:** Ensure graceful error handling when FreeLLM gateway returns rate-limits or 502 errors.
2. **Firebase Token Security:** Verify that Firebase ID tokens are validated on backend API routes.
3. **Google Drive Sync Conflicts:** Handle local vs cloud chat history merging cleanly without data loss.
4. **Environment Isolation:** Prevent exposure of Firebase and FreeLLM API keys in client bundles.
5. **Responsive UI & Bangla Copy:** Verify mobile-first usability and correct terminology in Easy and Pro modes.

---

### Task 1: Project Scaffolding & Vite/Node Monorepo Setup

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `server.js`

- [ ] **Step 1: Initialize root `package.json` with workspace configuration**
- [ ] **Step 2: Setup Vite configuration for React frontend in `apps/web/`**
- [ ] **Step 3: Create Express/Node backend entry point in `server.js` for Hostinger**
- [ ] **Step 4: Verify build succeeds via `npm run build`**

### Task 2: Firebase Integration & Authentication

**Files:**
- Create: `apps/web/src/services/firebase.ts`
- Create: `apps/web/src/components/AuthModal.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Configure Firebase SDK with Auth & Firestore providers**
- [ ] **Step 2: Implement Google & Email login UI components**
- [ ] **Step 3: Secure user session state in React context**

### Task 3: FreeLLM Gateway Chat Integration (`ai.bunonfabrics.com`)

**Files:**
- Create: `apps/web/src/services/llmGateway.ts`
- Create: `apps/web/src/components/ChatBox.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Implement `llmGateway.ts` client connecting to `https://ai.bunonfabrics.com/v1/chat/completions`**
- [ ] **Step 2: Build chat interface with streaming support (`stream: true`)**
- [ ] **Step 3: Add model selector (`auto`, `auto:fast`) and Easy/Pro mode toggles**

### Task 4: Admin Panel & Gateway Settings

**Files:**
- Create: `apps/web/src/components/AdminPanel.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Build Admin Panel UI for managing API Key and Gateway URL (`ai.bunonfabrics.com`)**
- [ ] **Step 2: Add system prompt customization and usage metrics monitoring**

### Task 5: Google Drive Chat History Backup & Sync

**Files:**
- Create: `apps/web/src/services/googleDrive.ts`
- Create: `apps/web/src/components/DriveSync.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Implement Google OAuth flow for Drive API access (`https://www.googleapis.com/auth/drive.file`)**
- [ ] **Step 2: Build export/import chat history JSON backup to Google Drive**

### Task 6: Final Polish, Documentation & Deployment Prep

**Files:**
- Modify: `README.md`
- Create: `.env.example`

- [ ] **Step 1: Update `README.md` with complete setup, build, and deployment instructions for Hostinger (`ai.tariqul.digital`)**
- [ ] **Step 2: Run full build test and verify static/node serving setup**
