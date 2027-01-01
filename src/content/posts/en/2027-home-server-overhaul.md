---
author: "Kimin Ryu"
pubDatetime: 2026-12-30T06:20:00.000Z
title: "2027 Home Server Overhaul: Somehow I Rebuild My Server Every New Year"
featured: false
draft: false
tags:
  - "Development"
  - "Home Server"
  - "Incus"
  - "Dokploy"
  - "Retrospective"
description: "Like clockwork, the holidays bring another home-server rebuild. Here is how I consolidated a two-node Proxmox + Portainer setup into a single-node Incus three-tier + Dokploy architecture."
---

## Introduction: My Annual Year-End Home Server Overhaul

Looking back, it has turned into a funny tradition: whenever the year-end holidays roll around, I get the itch to tear down and rebuild my home server.

At the start of last year, I wrote [2026 Home Server Spring Cleaning](/en/posts/2026-home-server/) after upgrading five core services—WireGuard, Nginx Proxy Manager, Portainer, Ghost, and Proxmox—in a single marathon. Back then I thought, "That should hold me over for a while." Yet less than a year later, right on the eve of 2027, I ended up **re-architecting the entire setup from scratch**.

This wasn't just a version bump; I redesigned node count, virtualization, deployment tooling, and operational workflows from the ground up. Here is the full record.

---

## Why Tear It Down Again?

My previous home server had grown into a two-mini-PC setup:

- **Old Node 1**: Proxmox VE + LXC + Portainer + Nginx Proxy Manager hosting my blog and personal apps
- **Old Node 2**: An Ubuntu host mixing Docker, Dokploy, internal DNS, and tunnels all together

Over time, three pain points piled up:

1. **Infrastructure and apps tangled on one host**: Running DNS, tunnels, and Docker apps side by side made it hard to judge the blast radius of any config tweak.
2. **Unnecessary two-node sprawl & good hardware timing**: All my workloads easily fit on a single mini PC, yet inertia kept the older Proxmox node spinning for a handful of leftover services. With AI-driven demand pushing resale prices for my bargain mini PC into the 200,000+ KRW range, selling it and simplifying made total sense.
3. **Operations living only in my head**: A few months later I'd inevitably forget *"Where is this domain routed?"* or *"Why did I create this volume?"*

So I set three concrete goals for the overhaul:

- **Consolidate to a single node**: Migrate every leftover service off Proxmox and simplify down to one mini PC.
- **Strict separation of concerns**: Keep the host purely for virtualization, isolating network infrastructure and the app platform into dedicated instances.
- **Make AI the primary control plane**: The guiding principle behind the whole rebuild—structuring every layer from virtualization (Incus CLI) and deployment (Dokploy MCP) to documentation (ADRs) so **AI agents operate and document the server as first-class operators**.

---

## The New 2027 Home Server Architecture

At its core, the rebuild pairs a **three-tier Incus architecture** with **Dokploy as a unified app platform**.

![Before vs. After architecture comparison of the 2027 home-server overhaul](@/assets/images/posts/2026/12/2027-home-server-before-after.png)

### 1. Virtualization Layer: Proxmox → Incus Three-Tier Split

The Ubuntu LTS host keeps only the wired network bridge (`br0`) and the Incus daemon, dividing workloads across three instances:

- **`tailscale` (LXC)**: Subnet router for secure remote access into the home LAN
- **`home-infra` (LXC)**: Dedicated to internal DNS (AdGuard Home) and Cloudflare Tunnel (`cloudflared`)
- **`dokploy` (KVM VM)**: Hosts Dokploy, Traefik, and all Docker apps / Compose stacks

Lightweight networking (`home-infra`, `tailscale`) lives in LXCs, while the Docker app platform (`dokploy`) runs inside a full KVM VM for complete kernel isolation. For the full breakdown of why I moved from Proxmox to Incus, see [Switching My Home Server to Incus: Why I Chose Incus Over Proxmox](/en/posts/incus-home-server/).

### 2. Deployment Platform: Portainer + NPM → Unified Dokploy

App deployment and reverse proxying—formerly split between Portainer and Nginx Proxy Manager—now live together in **Dokploy**. Unlike Portainer Community Edition, where GitHub push auto-deploy sits behind a paid Business tier, Dokploy includes it for free out of the box.

- **Public services**: Routed via wildcard Cloudflare Tunnel rules straight to Traefik inside the `dokploy` VM, requiring zero open router ports.
- **Internal-only services**: Excluded from Cloudflare Tunnel to block external access completely, while internal DNS + Traefik's **Cloudflare DNS-01 challenge** still provision valid Let's Encrypt HTTPS certificates automatically.
- **AI agent integration**: Dokploy's built-in MCP server (`<admin-domain>/api/mcp`) stays internal-only, letting AI agents inspect projects, deploy apps, and wire up domains directly.

I covered Dokploy's trade-offs against Portainer and my MCP workflow in detail in [Adopting Dokploy: Leaving Portainer for an AI-Assisted Home Server PaaS](/en/posts/dokploy-home-server/).

### 3. Moving 24/7 External Apps to the Cloud

I also adopted one firm rule during cleanup: **"Never host friend-facing services that must stay up 24/7 on a home server whose power might be cycled."**

Those external web apps moved completely to **Cloudflare Pages + Pages Functions + D1 (free tier)**. Now I can maintain or reboot my home server without disrupting anyone outside, with clean push-to-deploy GitHub workflows.

### 4. Blog Refresh: Ghost → AstroPaper + Self-Hosted Umami

Alongside the infrastructure overhaul, I migrated this blog (`workspace.ryukim.in`) from **Ghost + MySQL to an Astro static site** tailored for AI-assisted writing:

- **Content migration & theme choice**: Exported 19 posts, 12 tags, and 121 images from Ghost. After previewing Starlight Blog and AstroPaper side by side on the home server, I chose **AstroPaper** for its crisp typography and clean blogging layout.
- **Preserving SEO**: Added Nginx **301 permanent redirects** for legacy Ghost URLs and resubmitted `sitemap-index.xml` so existing search rankings stay intact.
- **Self-hosted Umami & automated Top 5 popular posts**: Replaced GA4 with **Umami (PostgreSQL)** on Dokploy, exposing only `/script.js` and `/api/send` publicly via Traefik while locking the dashboard and admin API to the internal network. Combining 12-month Search Console clicks with Umami views powers an automated **Popular Posts Top 5** section rebuilt daily at 04:00 KST via a `systemd` timer.

![Personal blog (workspace.ryukim.in) migrated from Ghost to AstroPaper with automated Popular Posts Top 5](@/assets/images/posts/2026/12/astropaper-blog-screenshot.png)

![Self-hosted Umami analytics dashboard running on Dokploy (account details blurred)](@/assets/images/posts/2026/12/umami-dashboard.png)

### 5. Retiring the Old Proxmox Box

Once every remaining service moved into the new Dokploy VM and legacy tunnel rules and containers were cleaned up, I retired and sold the old Proxmox mini PC. Just one quiet mini PC hums away at home now.

---

## Operational Shift: Starlight Docs & AI-First Management

Even more important than the tech stack itself was **shifting the server's management center of gravity to AI**.

Previously, manual tweaks lived only in my memory until even my own server felt unfamiliar months later. Now a private **Astro Starlight documentation site** serves as the single source of truth (SSOT) covering architecture, networking, service inventories, and ADRs (Architecture Decision Records). Because Incus's unified CLI, Dokploy's built-in MCP server, and the Starlight docs repo are all AI-friendly, every infrastructure change can be executed and documented—ADRs included—in one continuous AI-assisted loop.

---

## Wrapping Up

Rebuilding my home server every winter may have become an accidental ritual, yet this 2027 overhaul feels especially satisfying for wiping out years of accumulated structural debt in one clean sweep:

- Two mini PCs → **Single-node consolidation**
- Tangled Docker host → **Three-tier Incus architecture**
- Manual Portainer + NPM → **Dokploy + built-in MCP for AI-assisted deployments**
- Memory-driven tinkering → **AI-centered operations backed by ADR documentation**

Will next December finally pass quietly without another tear-down? Knowing myself, some shiny new tool will probably tempt me again—but for now, this clean architecture should be a joy to run.

---

## Related Posts

- [Switching My Home Server to Incus: Why I Chose Incus Over Proxmox](/en/posts/incus-home-server/)
- [Adopting Dokploy: Leaving Portainer for an AI-Assisted Home Server PaaS](/en/posts/dokploy-home-server/)
- [2026 Home Server Spring Cleaning: Major Upgrades Across 5 Core Services in One Go](/en/posts/2026-home-server/)
