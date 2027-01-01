---
author: "Kimin Ryu"
pubDatetime: 2026-01-03T14:00:00.000Z
modDatetime: 2026-03-03T13:34:13.000Z
title: "2026 Home Server Spring Cleaning: Major Upgrades Across 5 Core Services in One Go"
featured: false
draft: false
tags:
  - "Development"
  - "Home Server"
ogImage: "@/assets/images/posts/2026/01/carbon.png"
description: "I finally tackled the home-server upgrades I had been putting off: WireGuard Easy, Nginx Proxy Manager, Portainer, Ghost, and Proxmox—all in one half-day marathon. Here is what changed in each service and what to watch out for."
---
![2026 Home Server Spring Cleaning: Major Upgrades Across 5 Core Services in One Go](@/assets/images/posts/2026/01/carbon.png)

> Note: This post was drafted with AI assistance based on notes taken during my home-server upgrade session.

## 1\. WireGuard Easy: v14 → v15 (A Ground-Up Rewrite)

This was the most hands-on upgrade of the bunch. Version 15 isn't a minor bump—it's a complete rewrite of the project from scratch. Because the old v14 codebase was replaced entirely, both the configuration layout and the environment variable structure changed.

### What Changed

The biggest shift is how configuration is managed. Previously, almost every WireGuard setting—DNS servers, allowed IP ranges, MTU, and more—lived inside the `environment` block of `docker-compose.yml`. Starting in v15, most of those settings moved into the Web UI's Admin Panel, making the Compose file dramatically cleaner.

You will still need to update your Docker Compose file. One important gotcha: if you access the Web UI over plain HTTP (which is true for most setups sitting behind a reverse proxy), you must explicitly set `INSECURE=true`. Don't skip that one.

Also worth noting: v15 drops support for `armv6`/`armv7`, so double-check if you're still running an older Raspberry Pi.

### Migration Steps

Following the [official migration guide](https://wg-easy.github.io/wg-easy/latest/advanced/migrate/from-14-to-15/), the core steps are:

1.  Click **Backup** in the existing v14 Web UI to download `wg0.json`.
2.  Jot down your existing environment variables separately (they are not migrated automatically).
3.  Stop the old container with `docker compose down`.
4.  Bring up the new v15 container and upload `wg0.json` in the Setup Wizard.
5.  Re-apply your previous environment settings inside the new Admin Panel.

### Localization

v15 introduces multi-language support, though Korean isn't included yet. According to the contributing guide, adding a language is just a translation PR, so I might contribute one when I have a spare moment.

* * *

## 2\. Nginx Proxy Manager: 2.12.2 → 2.13.5 (Easiest Upgrade)

By far the smoothest upgrade of the day. Updating the image tag and running `docker compose pull && docker compose up -d` was all it took. With no breaking DB schema changes, Nginx/OpenResty config changes, or template engine modifications, it upgraded almost seamlessly.

### Highlights

Under the hood, however, a lot changed. The headline feature of 2.13 is a complete frontend rewrite from Vue to React—the first major UI overhaul in five years. Built on Tabler UI, the new interface feels noticeably crisper and more responsive, especially on mobile.

The backend was refactored from CommonJS to ESM with modern `async/await` throughout. Certbot bumped to 5.1 with Hetzner Cloud DNS support, default MySQL TLS support arrived, and a security fix patched a remote code execution vulnerability via crafted email input.

There is also a new setup wizard replacing the old hardcoded default admin credentials (`admin@example.com` / `changeme`)—new installs now create their admin account on first visit (existing installations aren't affected).

The API tightened validation as well, changing boolean responses from `0`/`1` to proper `true`/`false`. If you have scripts automating against the NPM API, keep that in mind.

### Localization

Localization is moving quickly here too. By 2.13.5, Vietnamese, Italian, Dutch, and others were added, and 2.13.6 added Korean alongside TOTP-based 2FA—worth grabbing if you want stronger dashboard security.

* * *

## 3\. Portainer: 2.21.5 → 2.33.6 LTS (Fresh Coat of Paint)

Upgrading Portainer was similarly straightforward: switch the Docker Compose image tag to `lts` and run `docker compose pull && docker compose up -d`. Portainer handles its own database migrations automatically.

### Notable Changes

The first thing you notice is the rebrand. After nearly a decade, Portainer refreshed its logo, favicon, color palette, and overall UI layout to reflect its evolution from a Docker-only tool into a platform spanning Kubernetes and Edge environments. Opening it for the first time almost feels like logging into a brand-new product.

Feature-wise, the **Observability** module stands out—letting you configure alerts when an environment goes offline, a backup fails, or resource usage spikes without immediately standing up a separate Prometheus + Grafana stack.

**Helm support** got a major upgrade as well, adding detailed deployment views, revision history, upgrade/rollback controls, and release diffs while switching internally from the Helm binary to the Helm SDK for better security and speed.

The web Docker Compose editor gained **code completion and validation** to catch mistakes before deploying, and ongoing React migration work sped up general UI load times. On the security side, UI-based mTLS certificate management and Kerberos support for Active Directory landed—more enterprise-oriented, though nice to see.

* * *

## 4\. Ghost: 5.x → 6.0 (Halfway Upgrade)

Ghost 6.0 was the upgrade I was most excited about—and also the one that left the most mixed feelings.

### Headline Features in Ghost 6.0

Ghost 6.0 introduced two big capabilities:

**ActivityPub Integration (Social Web)** — A Ghost blog can now join the Fediverse natively with a handle like `@index@yourdomain.com`, letting people follow and interact from Mastodon, Threads, Bluesky (via Bridgy), Flipboard, and WordPress. Alongside long-form posts, you can publish short-form Notes directly—built right into Ghost core without third-party plugins.

**Native Analytics** — Previously, tracking pageviews, referrers, and audience trends required bolting on Google Analytics or Umami. Ghost 6.0 adds cookie-free native analytics powered by Tinybird (a ClickHouse-based analytics backend) directly in the admin dashboard.

### The Self-Hosting Reality

The catch is that neither flagship feature works out of the box on a traditional self-hosted install yet:

**Analytics:** Unavailable on Ghost-CLI installs. You need the newer Docker Compose setup (currently in preview) plus a separate Tinybird account. Tinybird has a free tier with usage limits—fortunately queries only count when loading admin charts, not per visitor pageview.

**ActivityPub:** Works out of the box via Ghost's hosted relay (`ap.ghost.org`), subject to limits like 100 interactions per day and 10,000 followers. Full self-hosting again requires the preview Docker Compose stack (cloned from Git rather than a standalone Docker image) plus custom Nginx proxy rules.

The Ghost team has stated that Docker Compose will become the official default installation method starting in Ghost 7.0.

### Other Changes

The runtime stack also moved forward: Node.js v22 is now required (dropping v18 and v20), MySQL 8 is the sole supported production database, and `?limit=all` was removed from the API (capping responses at 100 items, so custom integrations must paginate).

### Verdict

Following the [official upgrade guide](https://docs.ghost.org/update-major-version), upgrading from Ghost 5 to 6 itself went smoothly with no breakage to core blogging or themes. Switching to the new Docker Compose stack to unlock ActivityPub and native Analytics will have to wait for another day—everything works fine as-is, so I'm calling it good for now.

* * *

## 5\. Proxmox: 8.3.0 → 9.1 (The Final Boss)

Easily the most nerve-wracking upgrade of the day. If a hypervisor upgrade goes wrong, every VM and container on the box is at risk—and this jump also transitions the underlying Debian base from Bookworm to Trixie.

### Prep Work: Upgrade to 8.4.1 First

You can't jump straight from 8.3.0 to Proxmox 9; you must update to at least 8.4.1 first:

```bash
apt update
apt dist-upgrade
pveversion  # verify 8.4.1 or newer
```

That step went through to 8.4 without a hitch.

### Running the `pve8to9` Checklist Script

Proxmox ships a pre-upgrade checker called `pve8to9`. Always run `pve8to9 --full` at least once—remembering that it only reports potential issues without fixing them automatically.

On my Intel N100 mini PC, two notable items popped up:

**`systemd-boot` metapackage conflict:** In Debian Trixie, `systemd-boot` split into `systemd-boot-efi`, `systemd-boot-tools`, and the `systemd-boot` metapackage. Systems installed from PVE 8.1–8.4 ISOs often have an unneeded `systemd-boot` metapackage left behind that conflicts during boot package upgrades. If your box actually boots via GRUB, `apt remove systemd-boot` clears it safely—a widely reported issue among N100 mini PC users.

**Missing `intel-microcode`:** Intel CPUs like the N100 trigger a warning if microcode updates aren't installed. Enable the `non-free-firmware` component in your apt sources and run `apt install intel-microcode` ("non-free" here simply means proprietary firmware, not paid software).

### Executing the Upgrade

Following the [official Proxmox 8 to 9 guide](https://pve.proxmox.com/wiki/Upgrade_from_8_to_9):

1.  Replace `bookworm` with `trixie` in `/etc/apt/sources.list`.
2.  Add the Proxmox VE 9 package repository (deb822 format recommended).
3.  Run `apt update` to refresh package indices.
4.  Run `apt dist-upgrade`.

During `apt dist-upgrade`, you'll be prompted about several config file changes:

-   **`/etc/issue`** → Auto-generated on boot; keeping the default (`No`) is fine.
-   **`/etc/lvm/lvm.conf`** → If you never customized it, accepting the new version (`Yes`) is recommended.
-   **`/etc/ssh/sshd_config`** → Mostly replacing deprecated directives; accepting the new version is recommended.
-   **`/etc/default/grub`** → Be careful if you added custom kernel parameters; when unsure, stick with default (`No`).

I accepted defaults for most prompts and sailed through cleanly.

Duration varies heavily by storage: around 5 minutes on SSD vs. over an hour on HDD. On my SSD-equipped N100 mini PC, it took roughly 10 minutes.

### Things to Keep in Mind

-   Always run the upgrade from a physical console or SSH inside `tmux`/`screen`—never from the Proxmox Web UI shell, which will drop mid-upgrade.
-   After rebooting, the host boots into the new 6.14-based kernel.
-   Clear your browser cache or hard-refresh (`Ctrl+Shift+R`) before opening the updated Web UI.
-   Ensure at least 5GB (ideally 10GB+) of free space on the root filesystem.
-   Out-of-memory conditions are the most common failure cause, so verify RAM/swap beforehand.

* * *

## Wrapping Up

Half a day later, all five core services were up to date. Here's how the difficulty felt in practice:

| Service | Version Jump | Difficulty | One-Line Summary |
| --- | --- | --- | --- |
| NPM | 2.12.2 → 2.13.5 | ★☆☆☆☆ | `pull` & `up`, done |
| Portainer | 2.21.5 → 2.33.6 | ★☆☆☆☆ | Switch tag to `lts`, `pull` & `up` |
| Ghost | 5 → 6 | ★★☆☆☆ | Easy upgrade, unlocking new features is homework |
| WireGuard | v14 → v15 | ★★★☆☆ | Full rewrite requiring manual migration |
| Proxmox | 8.3.0 → 9.1 | ★★★★☆ | High-stakes hypervisor upgrade with N100 quirks |

One minor regret is that while both WireGuard Easy and Nginx Proxy Manager have active localization communities, `wg-easy` still lacks Korean (whereas NPM gained it in 2.13.6). Both make contributing translations straightforward, so I'd love to send a Korean translation PR when I get the chance.

Running a home server means occasionally setting aside a day for batch upgrades like this. It's a bit tedious while you're in the middle of it, yet oddly satisfying once everything comes back green. If you're planning a similar upgrade marathon, I hope these notes help!

⬇️ How this mini-PC home server started ⬇️

> **[Building a Home Server from A to Z](/en/posts/home-server-a-to-z/)**
>
> Why I started running a home server, and what I learned consolidating a two-mini-PC setup into a single Proxmox + Portainer box.
