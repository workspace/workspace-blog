# AGENTS.md — 류기민의 작업공간 (`https://workspace.ryukim.in`)

This document is the single source of truth for writing, enriching, verifying, and deploying posts to **`https://workspace.ryukim.in`** (류기민의 작업공간).

---

## 1. Blog Role & Scope

- **Purpose**: Technical and developer-focused blog for **Kimin Ryu**.
- **In-scope topics**:
  - Software development, Android/Kotlin/Compose, web/infra engineering
  - Home-server architecture, self-hosting, Docker/Incus/Dokploy/AI-agent ops logs
  - Technical retrospectives, conference/community reviews, and career posts
- **Out-of-scope topics**:
  - General lifestyle, government policy, economy, and daily-life posts belong on **Naver Blog**, not here.

---

## 2. Tech Stack & Deployment

- **Framework & Theme**: AstroPaper (`astro-paper-v6`, Astro static site, Tailwind CSS v4, MDX)
  - Site config: `astro-paper.config.ts` (`url: "https://workspace.ryukim.in/"`, `lang: "ko"`, `timezone: "Asia/Seoul"`)
  - Astro config: `astro.config.ts`
  - Content schema: `src/content.config.ts`
- **Search, Sitemap, RSS**:
  - Korean full-text search via **Pagefind** (`pagefind --site dist && node copy-pagefind.mjs` in `npm run build`)
  - Auto-generated `/sitemap-index.xml` (`@astrojs/sitemap`) and `/rss.xml` (`@astrojs/rss`)
- **Analytics & Daily Rebuild**:
  - Self-hosted **Umami** analytics at `analytics.ryukim.in` (publicly exposing only tracking endpoints; admin dashboard is internal-only)
  - Search Console + Umami Top 5 popular posts integration, refreshed via a daily **04:00 KST** rebuild
- **Deployment**:
  - **Dokploy GitHub App Autodeploy** triggers automatically on push to `origin main` (Docker/Nginx static build via `Dockerfile` and `nginx.conf`).

---

## 3. Post Authoring & Frontmatter Schema

- **Post directory**: `src/content/posts/` (matches glob `**/[^_]*.{md,mdx}`; files prefixed with `_` are ignored)
- **URL / Slug pattern**: `/posts/<slug>/` (derived from the filename without extension, e.g., `src/content/posts/dokploy-home-server.md` → `/posts/dokploy-home-server/`)
- **Frontmatter schema** (defined in `src/content.config.ts`):

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Post title |
| `description` | `string` | Yes | Concise summary for cards, meta description, and RSS |
| `pubDatetime` | `Date` (ISO 8601) | Yes | e.g. `2026-12-30T06:10:00.000Z` |
| `author` | `string` | No | Defaults to `"Kimin Ryu"` (`config.site.author`) |
| `modDatetime` | `Date \| null` | No | Last updated timestamp when revising a published post |
| `tags` | `string[]` | No | Defaults to `["others"]`; use concise Korean/English tags |
| `draft` | `boolean` | No | Set `true` to keep unpublished during review |
| `featured` | `boolean` | No | Highlight on homepage when `true` |
| `ogImage` | `image \| string` | No | Custom Open Graph image (local asset or path) |
| `metaTitle` | `string` | No | Optional SEO `<title>` override |
| `canonicalURL` | `string` | No | Canonical URL if cross-posted |
| `hideEditPost` | `boolean` | No | Hide edit link |
| `hideToc` | `boolean` | No | Hide table of contents |
| `timezone` | `string` | No | Optional override; defaults to `Asia/Seoul` |

- **Example frontmatter**:
  ```yaml
  ---
  author: "Kimin Ryu"
  pubDatetime: 2026-12-30T06:10:00.000Z
  title: "포스트 제목"
  featured: false
  draft: false
  tags:
    - "개발"
    - "홈서버"
  description: "포스트 핵심 내용을 한두 문장으로 요약한다."
  ---
  ```
- **Internal related-post links**:
  - Always use root-relative paths with trailing slash: `[관련 글 제목](/posts/<slug>/)` (never hardcode `https://workspace.ryukim.in/posts/...` for internal links).

---

## 4. Local Visual Assets & Security/Blur Rules

- **Local storage only**:
  - Store all post images locally under `src/assets/images/posts/YYYY/MM/` (e.g., `src/assets/images/posts/2026/12/dokploy-dashboard.png`).
  - Reference them from `src/content/posts/*.md` using relative paths so Astro optimizes and bundles them:
    ```markdown
    ![설명 텍스트](../../assets/images/posts/YYYY/MM/image-name.png)
    ```
  - **Never** rely on external image URLs that can break or hotlink-fail.
- **Diagrams**:
  - Convert Mermaid or ASCII architecture diagrams into crisp, high-resolution local PNGs under `src/assets/images/posts/YYYY/MM/` where helpful for readability.
- **CRITICAL SECURITY & PRIVACY RULES**:
  - **Never** include real private IPs (LAN/Tailscale/WireGuard), Cloudflare Tunnel IDs, webhook/deploy endpoints, internal admin subdomains, API tokens, or passwords in post text, code blocks, or images. Use placeholders like `<admin-domain>`, `<internal-domain>`, or `<deploy-webhook-domain>`.
  - **Dashboard screenshots** (e.g., Dokploy, Umami, Incus, Cloudflare): apply **strong double-pass Gaussian blur** over **ALL** non-public elements — including **ALL** project names, service names, emails, user profiles, internal URLs, and admin labels — and **visually verify** the resulting PNG before committing.
  - **Security-sensitive posts** (e.g., home-server architecture, network topology, auth/proxy setups) **must start as `draft: true`** until owner/security review explicitly approves publication.

---

## 5. Pre-Push Verification & Workflow

Before committing and pushing to `origin main`, always run:

```bash
npx astro check && npm run build
```

1. Confirm **`npx astro check`** reports **0 errors** (schema/type validation).
2. Confirm **`npm run build`** completes with **0 errors** (Astro static build + Pagefind indexing + `copy-pagefind.mjs`).
3. Verify `git status` and `git diff` to ensure no unintended files, secrets, or unblurred screenshots are staged.
4. Commit to `main` and push to `origin main` — Dokploy GitHub App Autodeploy will build and publish automatically.
