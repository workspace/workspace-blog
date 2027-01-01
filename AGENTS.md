# AGENTS.md — 류기민의 작업공간 / Kimin Ryu's Workspace (`https://workspace.ryukim.in`)

This document is the single source of truth for writing, enriching, verifying, and deploying posts to **`https://workspace.ryukim.in`** (류기민의 작업공간 / Kimin Ryu's Workspace).

---

## 1. Blog Role & Scope

- **Purpose**: Bilingual (Korean + English) technical and developer-focused blog for **Kimin Ryu**.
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
  - Astro config: `astro.config.ts` (`i18n.locales: ["ko", "en"]`, `defaultLocale: "ko"`, `prefixDefaultLocale: false`)
  - UI translations & locale metadata: `src/i18n/lang/ko.ts`, `src/i18n/lang/en.ts`
  - Shared views & symmetric routes: `src/views/` + `src/pages/` (`ko`, `/`) + `src/pages/en/` (`en`, `/en/`)
  - Content schema: `src/content.config.ts`
- **Search, Sitemap, RSS, SEO**:
  - Per-language full-text search via **Pagefind** (`pagefind --site dist && node copy-pagefind.mjs` in `npm run build`, automatically split by `<html lang="ko|en">`)
  - Auto-generated `/sitemap-index.xml` (`@astrojs/sitemap` with `i18n` mapping)
  - Separate locale RSS feeds: `/rss.xml` (Korean only) and `/en/rss.xml` (English only)
  - Dynamic `hreflang` (`ko`, `en`, `x-default`), `og:locale`, and JSON-LD `inLanguage` emitted only when a published counterpart exists
- **Analytics & Daily Rebuild**:
  - Self-hosted **Umami** analytics at `analytics.ryukim.in` (publicly exposing only `/script.js` and `/api/send`; admin dashboard is internal-only)
  - Content language tagging via `data-tag` + `data-before-send` (`tag: "ko" | "en"`) and `language-switch` click event tracking in `src/custom/Head.astro` and `src/components/Header.astro`
  - Search Console + Umami Top 5 popular posts integration (`src/utils/getPopularPosts.ts`), strictly isolated per locale and refreshed via a daily **04:00 KST** rebuild
- **Deployment**:
  - **Dokploy GitHub App Autodeploy** triggers automatically on push to `origin main` (Docker/Nginx static build via `Dockerfile` and `nginx.conf`, preserving Ghost 301 redirects and serving `/en/404/index.html` under `/en/`).

---

## 3. Mandatory Bilingual Post Authoring & Frontmatter Schema

> **CRITICAL RULE FOR AI AGENTS**: Whenever writing a new blog post, you **MUST** write **BOTH** the Korean version and the English version in the same commit/PR. Do **not** publish a new post in only one language unless the owner explicitly instructs otherwise.

- **Symmetric Post Directories** (strictly isolated per locale — Korean and English posts never mix in listings, tags, archives, RSS, popular posts, or search):
  - **Korean (default)**: `src/content/posts/ko/<slug>.md` → `/posts/<slug>/`
  - **English**: `src/content/posts/en/<slug>.md` → `/en/posts/<slug>/`
  - Files prefixed with `_` are ignored by the loader (`**/[^_]*.{md,mdx}`).
- **Symmetric Static Pages**:
  - `src/content/pages/ko/about.md` → `/about/`
  - `src/content/pages/en/about.md` → `/en/about/`
- **Slug & Parity Rules**:
  - Use the **exact same ASCII kebab-case filename (`<slug>.md`)** in both `ko/` and `en/` so automatic translation pairing, language switching, and `hreflang` links connect 1:1.
  - Keep `author`, `pubDatetime`, `modDatetime`, `featured`, `draft`, and shared `ogImage` identical across both files.
  - Write natural, idiomatic prose—not stiff literal translations—for `title`, `description`, body text, and image `alt` descriptions in each language.
  - Use Korean/standard technical tags in `ko/` posts and consistent English tags in `en/` posts (e.g., `Home Server`, `Development`, `Android`, `Incus`, `Dokploy`, `AI`, `Retrospective`).
- **Frontmatter schema** (defined in `src/content.config.ts`):

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Post title in the file's language |
| `description` | `string` | Yes | Concise summary for cards, meta description, and RSS |
| `pubDatetime` | `Date` (ISO 8601) | Yes | e.g. `2026-12-30T06:10:00.000Z` (must match across `ko`/`en`) |
| `author` | `string` | No | Defaults to `"Kimin Ryu"` (`config.site.author`) |
| `modDatetime` | `Date \| null` | No | Last updated timestamp when revising a published post |
| `tags` | `string[]` | No | Defaults to `["others"]`; match the post's language |
| `draft` | `boolean` | No | Set `true` to keep unpublished during review |
| `featured` | `boolean` | No | Highlight on homepage when `true` |
| `ogImage` | `image \| string` | No | Shared local asset via `@/assets/images/posts/YYYY/MM/...` |
| `metaTitle` | `string` | No | Optional SEO `<title>` override |
| `canonicalURL` | `string` | No | Canonical URL if cross-posted |
| `hideEditPost` | `boolean` | No | Hide edit link |
| `hideToc` | `boolean` | No | Hide table of contents |
| `timezone` | `string` | No | Optional override; defaults to `Asia/Seoul` |

- **Example frontmatter pair**:

  Korean (`src/content/posts/ko/<slug>.md`):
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
  ogImage: "@/assets/images/posts/2026/12/cover.png"
  description: "포스트 핵심 내용을 한두 문장으로 요약한다."
  ---
  ```

  English (`src/content/posts/en/<slug>.md`):
  ```yaml
  ---
  author: "Kimin Ryu"
  pubDatetime: 2026-12-30T06:10:00.000Z
  title: "Post Title"
  featured: false
  draft: false
  tags:
    - "Development"
    - "Home Server"
  ogImage: "@/assets/images/posts/2026/12/cover.png"
  description: "Concise one- or two-sentence summary of the post."
  ---
  ```

- **Internal related-post links**:
  - Always use root-relative paths with trailing slash matching the current post's locale (never hardcode `https://workspace.ryukim.in/...`):
    - Inside `ko/` posts: `[관련 글 제목](/posts/<slug>/)`
    - Inside `en/` posts: `[Related Post Title](/en/posts/<slug>/)` (verify `src/content/posts/en/<slug>.md` exists; if linking an untranslated Korean-only post, link `/posts/<slug>/` and mark `(Korean)`).

---

## 4. Shared Local Visual Assets & Security/Blur Rules

- **Shared local storage with `@/assets/...` alias**:
  - Store all post images **once** under `src/assets/images/posts/YYYY/MM/` (e.g., `src/assets/images/posts/2026/12/dokploy-dashboard.png`). Do **not** duplicate identical images per language; both `ko/` and `en/` posts share the same image file and only localize the Markdown `alt` text.
  - Reference images using the `@/assets/...` path alias so Astro optimizes and bundles them regardless of folder depth:
    ```markdown
    ![설명 텍스트](@/assets/images/posts/YYYY/MM/image-name.png)
    ```
    ```markdown
    ![Descriptive English alt text](@/assets/images/posts/YYYY/MM/image-name.png)
    ```
  - **Never** rely on external image URLs that can break or hotlink-fail.
- **Diagrams**:
  - Convert Mermaid or ASCII architecture diagrams into crisp, high-resolution local PNGs under `src/assets/images/posts/YYYY/MM/` where helpful for readability. If a diagram contains heavy localized text and needs a separate English version, save it alongside as `<name>-en.png`.
- **CRITICAL SECURITY & PRIVACY RULES**:
  - **Never** include real private IPs (LAN/Tailscale/WireGuard), Cloudflare Tunnel IDs, webhook/deploy endpoints, internal admin subdomains, API tokens, or passwords in post text, code blocks, or images (in either Korean or English). Use placeholders like `<admin-domain>`, `<internal-domain>`, or `<deploy-webhook-domain>`.
  - **Dashboard screenshots** (e.g., Dokploy, Umami, Incus, Cloudflare): apply **strong double-pass Gaussian blur** over **ALL** non-public elements — including **ALL** project names, service names, emails, user profiles, internal URLs, and admin labels — and **visually verify** the resulting PNG before committing.
  - **Security-sensitive posts** (e.g., home-server architecture, network topology, auth/proxy setups) **must start as `draft: true`** in both `ko/` and `en/` until owner/security review explicitly approves publication.

---

## 5. Pre-Push Verification & Workflow

Before committing and pushing to `origin main`, always run:

```bash
npx astro check && npm run build && npm run lint
```

1. Confirm every new post has **both** `src/content/posts/ko/<slug>.md` and `src/content/posts/en/<slug>.md` with matching `<slug>` and `pubDatetime`.
2. Confirm **`npx astro check`** reports **0 errors** (schema/type validation).
3. Confirm **`npm run build`** completes with **0 errors** (Astro static build + Pagefind ko/en indexing + `copy-pagefind.mjs`).
4. Confirm **`npm run lint`** completes cleanly.
5. Verify `git status` and `git diff` to ensure no unintended files, secrets, or unblurred screenshots are staged.
6. Commit to `main` and push to `origin main` — Dokploy GitHub App Autodeploy will build and publish automatically.
