# AERIA Site Intelligence

AERIA connects building drawings, site conditions, and engineering decisions in one workspace. This repository contains the interactive web experience and a companion product site.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm --prefix product-build-site install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000` for the product website. In a second terminal, start the workspace app:

```bash
npm run dev:app
```

With both servers running, the website's **Open app** link opens the workspace on port 3001. On Vercel, it opens at `/app` on the same domain.

## Build

```bash
npm run build
```

## Deployment

The app is configured for Vercel. Import the GitHub repository in Vercel and deploy from the project root. The root `vercel.json` defines the build command and routes.

## Project structure

- `src/` — the AERIA workspace
- `product-build-site/` — the public product site
- `public/` — shared static assets

The workspace currently includes a sample kitchen project with illustrative site data. Some views, including the Field AR preview, demonstrate the workflow using pre-authored content.
