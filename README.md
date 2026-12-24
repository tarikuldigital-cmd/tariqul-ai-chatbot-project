# Tariq AI

> A free, Bangla-first AI chatbot at `ai.tariqul.digital` powered by our custom FreeLLM router gateway (`ai.bunonfabrics.com`), Firebase Auth/Firestore, and Google Drive backup.

## Stack & Architecture
- **Frontend**: React + Vite + Tailwind CSS (`apps/web`)
- **Backend / Server**: Node.js (`server.js`)
- **Database & Auth**: Firebase Firestore & Firebase Auth
- **AI Gateway**: FreeLLM Router (`ai.bunonfabrics.com/v1/chat/completions`)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (refer to `.env.example`).
3. Run development server:
   ```bash
   npm run dev
   ```
