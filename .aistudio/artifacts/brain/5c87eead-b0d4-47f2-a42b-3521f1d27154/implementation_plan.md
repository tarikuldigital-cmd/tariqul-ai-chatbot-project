# Implementation Plan - Tariq AI Admin Panel & Google Drive Integration

## Overview
Build a comprehensive Admin Panel focused on model and routing settings, and integrate Google Drive authentication & chat history backup/syncing, alongside the existing Bunon Fabrics API gateway chat functionality.

## Proposed Changes

### 1. Admin Panel
- Add an Admin Panel tab/screen in the frontend (`src/App.tsx`).
- Configure Model & Routing settings:
  - Default model / Gateway model selector (`auto`, `auto:fast`, etc.)
  - Provider cost and budget limit settings
  - System prompt customization
  - API status monitoring

### 2. Google Drive Integration
- Add Google OAuth setup / connection for Google Drive (`https://www.googleapis.com/auth/drive`, etc.) using `set_up_oauth`.
- Implement Google Drive backup & sync for chat history (saving and loading chats from user's Google Drive).

### 3. UI/UX Refinement
- Polish the navigation between Chat, E-Commerce Kit, Skills, Admin Panel, and Google Drive Backup.
- Ensure responsive mobile-first design with Bangla and English support.

## Verification Plan
- Verify compilation with `compile_applet`.
- Verify dev server startup and runtime functionality.
