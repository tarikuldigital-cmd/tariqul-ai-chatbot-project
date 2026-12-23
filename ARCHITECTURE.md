# Tariq AI Architecture

> Live full-stack architecture specification for Tariq AI (`ai.tariqul.digital`).

## 1. System Overview
Tariq AI is a bilingual (Bangla-first, English-supported) multi-provider AI chatbot platform. It uses a centralized standalone Node.js server to serve the API and frontend, proxying requests securely to the FreeLLM API Gateway (`ai.bunonfabrics.com`) while persisting user sessions and chat history via Firebase Auth and Firestore.

## 2. Directory Layout
- `apps/web/`: React + Vite + Tailwind CSS frontend interface.
- `apps/api/`: Node.js backend handlers, authentication middleware, and gateway proxy.
- `packages/shared/`: Shared types, API contracts, and helper utilities.
- `server.ts` / `server.js`: Main production entry point for Hostinger Node.js deployment.

## 3. Security Boundaries
- **API Keys**: Stored exclusively in server-side environment variables or encrypted admin storage. Never exposed to the client bundle.
- **Data Isolation**: Firestore security rules and backend middleware enforce strict user ownership (`userId === request.auth.uid`), guaranteeing User A cannot access User B's data.
- **Brand Identity**: Strictly branded as **Tariq AI**. Zero third-party builder attributions.
