# Tariq AI Production Readiness & Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure production readiness for **Tariq AI** (`ai.tariqul.digital`), unifying the documentation, hardening security/brand hygiene, establishing robust GitHub workflows, and establishing the unified full-stack architecture (Node.js + Express/Fastify + React + Vite + Firebase + FreeLLM Gateway).

**Architecture:** Standalone Node.js server serving API routes and static frontend bundle, communicating with the FreeLLM API Gateway (`ai.bunonfabrics.com`) and Firebase Auth/Firestore.

**Tech Stack:** Node.js 22, Express, React, Vite, Tailwind CSS, Firebase, FreeLLM Gateway API.

## Global Constraints
- Brand name strictly **Tariq AI** (no dot; never reference unrelated domains).
- Zero third-party builder or tool attribution anywhere in code, UI, or documentation.
- Strict data isolation: User A cannot read, edit, or delete User B's chats.

---

### Task 1: Repository Documentation & Brand Hygiene Audit

**Files:**
- Create/Modify: `README.md`, `AGENTS.md`, `ARCHITECTURE.md` (new)
- Check & Clean: All files in repository for unauthorized builder attributions.

- [ ] **Step 1: Create `ARCHITECTURE.md` detailing the full-stack architecture, API routes, and data models.**
- [ ] **Step 2: Update `README.md` to present Tariq AI as a standalone professional platform.**
- [ ] **Step 3: Audit codebase and documentation for any external builder/tool attributions and purge them.**

### Task 2: GitHub Workflows & CI Hardening

**Files:**
- Create/Modify: `.github/workflows/check.yml`, `.github/workflows/publish.yml`, `.gitignore`

- [ ] **Step 1: Enhance `.github/workflows/check.yml` to run typecheck, build, and secret scan.**
- [ ] **Step 2: Harden `.gitignore` to ensure `.env`, `.data/`, `dist/`, and logs are excluded.**

### Task 3: Core Security & Access Control Hardening

**Files:**
- Create/Modify: Security tests in `test/` or backend handlers.

- [ ] **Step 1: Enforce strict backend ownership validation on chat history and user data.**
- [ ] **Step 2: Verify zero raw API keys return in responses or client bundles.**

### Task 4: Final Verification & Branch Wrap-up

- [ ] **Step 1: Run full build and test suite.**
- [ ] **Step 2: Update `team/agent-a.md` and open pull request (`feat/a-prod-readiness`).**
