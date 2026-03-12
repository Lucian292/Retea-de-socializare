# Frontend (Next.js)

This folder contains the web client for the SocialNetwork experiment project.

For full project setup (backend, Docker, scripts, and architecture), see the repository root README.

## Tech

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- Zustand
- SignalR client

## Prerequisites

- Node.js 20+
- npm 10+

## Local Run

From this folder:

```bash
npm install
npm run dev
```

App URL: http://localhost:3000

Expected backend URL in dev: http://localhost:5000

The frontend reads runtime URLs from env variables exposed by the root `.env` file when run through Docker.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run test:e2e
npm run test:e2e:ui
npm run test:e2e:debug
```

## E2E Notes

- Playwright config: `playwright.config.ts`
- E2E tests: `e2e/`
- Install browsers once if needed: `npx playwright install`
