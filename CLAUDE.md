# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WebScrcpy is a browser-first Android real-time screen mirroring and control tool targeting QtScrcpy feature parity. Architecture: Browser-first Scrcpy Client (WebUSB/WebADB + Tango @yume-chan/* ecosystem) with an optional Node.js Companion Service for WiFi ADB, background tasks, and LAN access.

## Current Status

Project is in early implementation phase. Design documentation is complete in `docs/`. The scaffold plan (`docs/plans/2026-06-04-project-scaffold.md`) defines the initial implementation tasks.

## Commands

```bash
# Development
npm run dev              # Start Vite dev server (frontend)
npm run companion:dev    # Start Companion Service (Node.js)

# Build
npm run build            # TypeScript check + Vite production build

# Testing
npm test                 # Run all tests (Vitest)
npm run test:watch       # Watch mode
npx vitest run src/path/to/file.test.ts  # Single test file

# Preview
npm run preview          # Preview production build
```

## Architecture

```
Browser Frontend (React + TypeScript + Vite)
├── WebUSB/WebADB → device connection (USB direct)
├── Tango @yume-chan/* → Scrcpy client protocol
├── WebCodecs → H.264 video decoding
├── Canvas/WebGL → rendering
├── Zustand → state management
└── IndexedDB → device config, key mapping, task history

Companion Service (Node.js + TypeScript, optional)
├── WiFi ADB raw TCP connections
├── Multi-device scheduling
├── LAN remote access with auth
├── Background file transfer & recording
└── HTTP API with /healthz endpoint
```

Key design patterns:
- **DeviceSession**: Independent session per connected device (video, audio, control, file tasks)
- **GroupController**: Broadcasts safe control events to multiple devices; explicit enable, no auto-broadcast of risky operations
- **Control priority**: Scrcpy control protocol first, ADB shell input as fallback only
- **Codec default**: H.264 + WebCodecs + Canvas/WebGL at 30-60 FPS

## Tech Stack

- Frontend: React, TypeScript, Vite, Zustand, lucide-react
- Backend: Node.js, TypeScript
- Testing: Vitest, Testing Library, Playwright
- Storage: IndexedDB (structured data), localStorage (UI preferences)
- License: AGPLv3 + Commercial dual license

## Repository Constraints

- All documentation, commit messages, and agent output must be in **Chinese**
- Each agent response ends with `喵~`
- `docs/private/` is gitignored — never commit it
- Git remote is not configured in `.git/config` (Windows ACL issue). Push using full URL:
  ```bash
  git push https://github.com/kirafishy/WebScrcpy.git main
  ```
- Browser support: Chrome, Edge, Chromium only. Requires localhost or HTTPS.
- TDD workflow: write failing test first, then minimal implementation, then verify pass

## Key Documentation

- `docs/architecture.md` — system architecture design
- `docs/requirements.md` — full product requirements
- `docs/security.md` — security model (local-first, explicit auth, high-risk confirmation)
- `docs/licensing.md` — AGPLv3 + Commercial license strategy
- `docs/decisions/` — Architecture Decision Records
- `docs/plans/` — implementation plans
- `docs/HANDOFF.md` — agent handoff state and next tasks
