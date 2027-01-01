---
author: "Kimin Ryu"
pubDatetime: 2026-12-30T06:10:00.000Z
title: "Adopting Dokploy: Leaving Portainer for an AI-Assisted Home Server PaaS"
featured: false
draft: false
tags:
  - "Development"
  - "Home Server"
  - "Dokploy"
  - "MCP"
  - "AI"
description: "Why I migrated my home-server app deployment stack from Portainer + NPM to Dokploy—covering its open-source no-paywall model and built-in MCP server for AI-agent deployments."
---

## Introduction

For years, **Portainer** was the go-to tool for running Docker workloads on a home server. My own setup followed the classic recipe: Portainer for containers and Compose stacks, paired with Nginx Proxy Manager (NPM) as a separate reverse proxy.

As my service list grew—and as I committed to **making AI agents the primary control plane for managing my home server**—that combination started showing its limits. Instead of manually clicking through dashboards to tweak stacks and proxy hosts, I wanted a platform where AI agents could safely deploy and operate services directly. In this home-server rebuild, **Dokploy** turned out to be the answer.

---

## What Is Dokploy?

[Dokploy](https://dokploy.com/) is an open-source deployment platform that brings a **Vercel, Netlify, or Heroku-like PaaS experience** to your own self-hosted server.

Built on Docker and Traefik, it handles the full lifecycle from a single dashboard:

- **Git-driven builds & deploys**: Connect a GitHub App to build and deploy even private repositories automatically.
- **Native Docker Compose support**: Manage both single apps and multi-container Compose stacks with databases cleanly by project.
- **Integrated Traefik reverse proxy & HTTPS**: Domain routing and Let's Encrypt certificate provisioning live inside the platform—no separate Nginx Proxy Manager needed.
- **Monitoring, logs & backups**: Container logs, resource charts, and scheduled database backups are built right in.

---

## Two Key Reasons I Chose Dokploy Over Portainer

### 1. Built-in MCP Server: Let AI Agents Deploy and Operate Directly

My top priority for this migration was **putting AI agents at the center of home-server operations**. The fact that **Dokploy ships with an official built-in MCP (Model Context Protocol) server** was the decisive factor.

Previously, letting an AI agent check status or deploy an app meant either SSH-ing in to assemble raw Docker commands or standing up a third-party MCP container and juggling API keys manually.

With modern Dokploy, the platform exposes an **OAuth-protected native MCP endpoint** (`<admin-domain>/api/mcp`) out of the box. Once connected to an AI agent, natural-language instructions can safely handle:

- Inspecting projects and live application status
- Creating new services and deploying Docker Compose stacks
- Configuring domains and HTTPS routing rules
- Reading deployment logs and triggering redeploys

During this very home-server migration, I used an AI agent over Dokploy MCP to move web apps and my blog stack, wire up environment variables and domains, and trigger redeploys purely through conversation. Moving from *clicking around dashboards by hand* to *having an AI agent operate infrastructure through a structured platform API* completely changed the workflow.

### 2. Truly Free Self-Hosted Open Source—No CE vs. Business Edition Split

If you use Portainer long enough, one friction point keeps coming up: the **split between Community Edition (CE) and Business Edition (BE)**.

Portainer CE covers basic container management for free, but as soon as you want **GitHub push-based auto-deploy (webhooks / GitOps automation)**, RBAC, or richer audit tooling, you hit the Business Edition paywall. Getting automatic deploys on `git push` in CE meant stitching together workarounds like GitHub Actions pushing images to GHCR plus external webhook triggers.

**Dokploy is open source without paywalling core self-hosting features.** GitHub App integration, push-triggered auto-deploys, Docker Compose stacks, Traefik domain/SSL management, backups, and the built-in MCP server all work out of the box for free.

| Dimension | Portainer (CE) | Dokploy |
| --- | --- | --- |
| **Licensing / Feature Gating** | Split between CE and paid Business Edition | Core self-hosting features free & open source |
| **Scope** | Container & stack management (separate reverse proxy) | Unified PaaS: builds + deploys + Traefik proxy + SSL |
| **GitHub Push Auto-Deploy** | Paid (Business Edition)—requires workarounds in CE | Free & built-in (GitHub App / native webhooks) |
| **AI Agent Integration** | No official built-in MCP server | Native built-in MCP server (`/api/mcp`, OAuth) |

---

## How I Deployed It on My Home Server

In this rebuild, I spun up a dedicated **KVM VM** on Incus and installed Dokploy inside it to consolidate all web apps and Compose stacks.

![AI-agent deployment workflow via Dokploy's built-in MCP server and Traefik routing](@/assets/images/posts/2026/12/dokploy-mcp-flow.png)

Four security and operational choices guided the setup:

1. **Keep the admin panel and MCP endpoint internal-only**
   Neither the Dokploy dashboard (`<admin-domain>`) nor `/api/mcp` is exposed to the public internet (Cloudflare Tunnel); both are reachable only on the home LAN or over VPN (Tailscale).
2. **Real HTTPS certificates for internal-only domains**
   I wanted browser-trusted HTTPS even on internal-only services (`<internal-domain>`) without opening port 80 externally. Configuring Dokploy's Traefik with the **Cloudflare DNS-01 challenge** automatically issues valid Let's Encrypt certificates for private services too.
3. **Minimal, isolated auto-deploy webhook path**
   Because the admin panel isn't publicly reachable, GitHub cannot post push webhooks directly to it. Manual and AI-driven deployments go through the GitHub App, while only repositories needing push-triggered autodeploy route through a narrowly scoped webhook endpoint (`<deploy-webhook-domain>`).
4. **Minimize public surface area with Traefik routing (Self-Hosted Umami)**
   When self-hosting **Umami (PostgreSQL)** on Dokploy as a GA4 replacement, Traefik's path-level routing shined: only `/script.js` and `/api/send` are exposed publicly for tracking, while the admin dashboard and management API stay strictly internal.

---

## Impressions After Switching

Consolidating Portainer + Nginx Proxy Manager into Dokploy dramatically reduced the friction of shipping new services.

![Dokploy project dashboard running on my home server (sensitive details blurred)](@/assets/images/posts/2026/12/dokploy-dashboard.png)

- What used to be a three-step chore (`set up GHCR build pipeline → register Portainer stack → add NPM proxy host`) is now a **single repo connection covering builds, domains, and HTTPS**.
- Above all, the built-in MCP server turned **AI agents into the central deployment interface**—being able to say "check this service's deploy logs and attach its domain" fundamentally elevates day-to-day operations.

If Portainer's CE limitations or maintaining a separate reverse proxy have started wearing on you—and you want to operate your server alongside AI agents—Dokploy is the first open-source PaaS worth trying.
