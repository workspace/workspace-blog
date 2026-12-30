# workspace-blog

Production blog for https://workspace.ryukim.in built with AstroPaper (Astro + Tailwind CSS + Pagefind) and Umami analytics.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Runs `astro check`, `astro build`, and Pagefind search indexing, outputting static files to `dist/`.

## Deployment

Multi-stage `Dockerfile` (`node:22-slim` -> `nginx:alpine`) builds the site and serves `dist/` on port 80 with `nginx.conf` (including 301 redirects from legacy Ghost post/tag/RSS URLs).
