# Seikō | Field Management Prototype

React + Vite proof-of-concept for a structured cabling punch-list application.

## Run locally

1. Install Node.js 20.19+ or 22.12+.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm run dev` and open the displayed local address.
5. For a production build run `npm run build`.

## What works
- Responsive dark/light dashboard and punch lists
- Nested collapsible hierarchy: project → building → floor → room → group → punch item
- New punch creation, unique local IDs, duplicate warning, assignment, priorities, status filters and search
- Technician and supervisor workflow simulation, including supervisor-only approval in the UI
- Activity history, optional small attachments, undo last change
- Browser-local persistence, JSON backup import/export, demo identity switcher

## What is NOT yet implemented
- **No actual Microsoft login or backend authorization**. Switching user in Administration is only a demo. Do not use with real confidential project data.
- **No shared cloud database**. Browser localStorage is per-device and can be cleared; export backups frequently.
- **Not an offline-syncing production PWA**. The manifest is a starting point; service worker, offline cache, IndexedDB queue, conflict handling and remote sync are not implemented.
- No actual email/push notifications, daily summaries, voice input, live floor plan, location tracking, or QR scanning.
- Local attachments are limited to 1.2 MB each; they consume browser storage.
- Archive control is a UI preview only. Completion streaks are not yet implemented.

## Next development milestone
Connect Microsoft Entra ID authentication, server-side role checks, PostgreSQL storage and object storage, then implement reliable offline sync and notification delivery. Add map features after punch workflows are hardened.
