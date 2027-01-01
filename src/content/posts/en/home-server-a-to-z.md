---
author: "Kimin Ryu"
pubDatetime: 2025-01-05T09:00:00.000Z
modDatetime: 2025-01-05T13:01:02.000Z
title: "Building a Home Server from A to Z"
featured: false
draft: false
tags:
  - "Development"
  - "Home Server"
ogImage: "@/assets/images/posts/2024/12/IMG_8160.jpeg"
description: "Why I started running a home server, and what I learned consolidating a two-mini-PC setup into a single Proxmox + Portainer box."
---
![Building a Home Server from A to Z](@/assets/images/posts/2024/12/IMG_8160.jpeg)

## Motivation: Self-Hosting My Blog on a Mini PC

My interest in home servers started with wanting to self-host my blog. Even though I wasn't publishing on a strict schedule, I wanted writing to bring both tangible and intangible value. Along the way, I kept seeing reminders that writing on third-party platforms mainly enriches the platform—and after watching incidents like the [Tistory AdSense controversy (Korean announcement)](https://notice.tistory.com/2646), I decided I wanted an environment free from external platform lock-in.

What if a platform changes its policy and I want to leave? What if it shuts down altogether? Asking myself those questions led to a bit of research, and I realized that with a modest upfront investment of money and time, I could self-host with very low ongoing maintenance costs.

Looking into self-hosting options, many people start with an inexpensive AWS EC2 instance for convenience. I tried setting one up using the free tier—it was convenient, sure, but the monthly cost once the free tier ends felt hard to justify.

On top of that, I wanted to run multiple blogs: a personal blog, a monetized blog, maybe even an AI-written blog(?). When I tested how many I could run on a basic instance, even two pushed it to its limits. Spinning up a separate cloud instance for every new blog clearly didn't make economic sense.

Right around that time, a wave of AliExpress mini PCs swept through Korean hardware communities:

-   Intel N100 — low-power yet surprisingly capable
-   16GB of RAM (almost felt too good to be true at this price)
-   512GB SSD — more than enough for all my container volumes
-   A modest 10W–15W power draw
-   Compact enough to tuck into a media console or network enclosure
-   Around 100,000 KRW (~$75–$80) with points and card discounts

> **[Firebat T8 Plus Mini PC Review & Setup Tips (Korean)](https://kmpedia.dev/firebat-t8-plus-mini-pc/)**
>
> A walkthrough of buying and configuring the Firebat T8 Plus, one of the most popular ~$80 mini PCs.

I couldn't imagine a better machine for a starter home server, so I ordered one immediately.

> *Honestly, more than any rational justification, I probably just enjoy DIY.*

## First Milestone: Running a Blog on a Mini PC in My Room

The first step was installing [Ubuntu Server 24.04](https://ubuntu.com/download/server). Having worked with Linux at my day job, I was comfortable enough in the terminal not to be intimidated. Rather than building everything from scratch, my plan was to pick well-maintained Docker images and manage them cleanly through `docker-compose` files.

For domain registration and DNS management, I went with [Cloudflare](https://cloudflare.com/) for its popularity and competitive renewal pricing. For a domain TLD that Cloudflare didn't sell directly, I bought it on [GoDaddy](https://godaddy.com/) and pointed its nameservers to Cloudflare so everything could be managed in one place.

Next was connecting my home server's public IP address to my domain. I could have updated it manually in the dashboard, but residential ISP IPs can change unexpectedly, so I looked for an automated solution. Plenty of people have the same need, which led me to the [cloudflare-ddns](https://github.com/favonia/cloudflare-ddns) Docker image. It checks the public IP every 5 minutes and updates the DNS record via the Cloudflare API whenever it changes.

With the domain pointing to my home public IP, forwarding ports 80 (HTTP) and 443 (HTTPS) on my router to the mini PC's local IP got it ready to accept external traffic.

Because I wanted to host multiple blogs on the same box, I couldn't dedicate ports 80/443 to a single app—a [reverse proxy](https://en.wikipedia.org/wiki/Reverse_proxy) solved that. Searching around, I found [nginx-proxy-automation](https://github.com/evertramos/nginx-proxy-automation), which matched my exact use case and let me route traffic cleanly to multiple local services as illustrated below.

![nginx-proxy-automation architecture diagram](@/assets/images/posts/2025/01/image-1.png)

*[https://github.com/evertramos/nginx-proxy-automation](https://github.com/evertramos/nginx-proxy-automation)*

> This diagram reminded me of a previous job where we exposed multiple local dev servers from a workstation to an internal network using [frp](https://github.com/fatedier/frp) (Fast Reverse Proxy).

Finally, for the blogging platform itself, I chose [Ghost](https://ghost.org/).

Above all, I wanted **a familiar, approachable writing experience**. Since I was also considering running a shared family blog, I ruled out tools that require non-developers to learn Markdown from scratch. Ghost's editor felt right on par with Medium or Notion, which sealed the decision.

![Ghost editor supporting Markdown writing alongside attachments and rich embeds](@/assets/images/posts/2025/01/image-4.png)

*Ghost's editor combines Markdown convenience with rich embeds and attachments so you can stay focused on writing.*

> **[Why I Chose Ghost as a Tech Blog CMS (Korean)](https://seongjin.me/reasons-to-choose-ghost-cms/)**
>
> One of the toughest early decisions for a tech blog is picking a platform. This post walks through five criteria that led to choosing Ghost and how it pairs with Ulysses.

While Ghost offers paid managed hosting, it also maintains an [official Docker image](https://hub.docker.com/_/ghost), so spinning up a self-hosted instance only took a straightforward `docker-compose` file and a handful of environment variables:

```yml
services:
  ghost:
    image: ghost:5
    depends_on:
      - db
    restart: unless-stopped
    ports:
      - "${EXTERNAL_PORT}:2368"
    environment:
      database__client: ${GHOST_DB_CLIENT}
      database__connection__host: ${GHOST_DB_HOST}
      database__connection__port: ${GHOST_DB_PORT}
      database__connection__user: ${MYSQL_USER}
      database__connection__password: ${MYSQL_PASSWORD}
      database__connection__database: ${MYSQL_DATABASE}
      url: ${GHOST_URL}
    volumes:
      - ghost-content:/content:/var/lib/ghost/content

  db:
    image: mysql:8
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
      MYSQL_DATABASE: ${MYSQL_DATABASE}
    volumes:
      - db-data:/var/lib/mysql

volumes:
  ghost-content:
  db-data:
```

*Docker Compose configuration for self-hosting Ghost*

Once initial setup was done, everything—writing posts, tweaking themes, integrating Search Console and analytics—could be managed directly from Ghost's admin panel, rivaling or even beating hosted platforms.

Adding another blog was as simple as reusing the same Compose template with a different URL and port. Even without knowing how traffic would scale yet, I had achieved my initial self-hosting goal.

Still, if I asked myself, "Is this truly comfortable to manage?" the honest answer was "not quite." Beyond blogs, I wanted to experiment with other self-hosted services, and doing everything manually over SSH started to feel clunky. That search for a smoother workflow introduced me to **Proxmox** and **Portainer**.

## Upgrade: Managing a Home Server Flexibly via Web UI

> **[Proxmox Server Solutions](https://www.proxmox.com/)**
>
> Proxmox develops powerful and efficient open-source server solutions like the Proxmox VE platform, Proxmox Backup Server, and Proxmox Mail Gateway.

Proxmox is an open-source virtualization platform—specifically a Type 1 hypervisor. Looking into what that means, **a Type 1 hypervisor runs directly on bare metal without a general-purpose host OS in between**, giving better efficiency and performance.

![Proxmox architecture overview from jaycroos.com](@/assets/images/posts/2025/01/image-5.png)

*@[https://jaycroos.com/installing-and-configuring-proxmox/](https://jaycroos.com/installing-and-configuring-proxmox/)*

Even more appealing than raw performance was its **intuitive web management UI**. Just like a router admin page, I could check system utilization at a glance and spin up isolated VMs or LXC containers in a few clicks.

![Monitoring resource usage in the Proxmox web UI](@/assets/images/posts/2025/01/image-6.png)

*Monitoring system resource usage in the Proxmox web UI*

![Creating an LXC container in Proxmox](@/assets/images/posts/2025/01/image-7.png)

*Creating an LXC container via the Proxmox dashboard*

![Adjusting LXC container resource allocation in Proxmox](@/assets/images/posts/2025/01/image-8.png)

*Adjusting CPU, memory, and disk resources for an LXC container*

When creating a container, you allocate its CPU cores, RAM, and disk space—and if usage spikes later, you can scale those limits right from the UI. With LXC containers this easy to manage, I separated the services that deserved to live independently into dedicated containers.

First, I ran a WireGuard VPN server using the [wg-easy](https://github.com/wg-easy/wg-easy) Docker image. I could have run it inside Portainer later, but keeping it in its own container meant I'd still have remote access to my home network even if the app stack had issues.

`wg-easy` provides a clean Web UI for managing VPN profiles. At previous companies, generating a VPN profile meant SSH-ing into the server and running shell scripts manually—having a point-and-click dashboard was a breath of fresh air.

![Managing VPN client profiles through the wg-easy Web UI](@/assets/images/posts/2025/01/image-9.png)

*wg-easy makes creating and managing VPN profiles effortless from a Web UI.*

Having only used OpenVPN before, I asked ChatGPT how WireGuard compares and got this handy summary:

| Aspect | OpenVPN | WireGuard |
| --- | --- | --- |
| **Design** | Older technology, large codebase | Lightweight design, modern architecture |
| **Performance** | Relatively slower | Very fast with low CPU overhead |
| **Security** | Many cipher options, depends on config | Modern cryptography secure by default |
| **Configuration** | Complex | Simple |
| **Compatibility** | Broad compatibility across platforms | Newer, with rapidly expanding client support |

Client support turned out great—official apps on Android, iOS, Windows, and macOS all worked seamlessly.

Second was [NPM (Nginx Proxy Manager)](https://github.com/NginxProxyManager/nginx-proxy-manager). It plays the same reverse-proxy role as `nginx-proxy-automation`, except everything is managed through a Web UI instead of environment variables. You just enter a domain name along with the target IP and port.

![Adding a proxy host in Nginx Proxy Manager (example IP and port)](@/assets/images/posts/2025/01/image-10.png)

*Adding a proxy host in NPM — IP address and port shown are examples.*

For HTTPS, you can either bring your own SSL certificate or issue one from Let's Encrypt in a single click.

![One-click Let's Encrypt SSL certificate setup in NPM](@/assets/images/posts/2025/01/image-11.png)

*One-click HTTPS certificate provisioning via Let's Encrypt*

Forwarding ports 80 and 443 on the router directly to this container's IP lets NPM handle all incoming HTTP/HTTPS traffic.

Finally, I created a dedicated container for [Portainer](https://www.portainer.io/). Portainer provides a Web UI for managing Docker containers, Compose stacks, volumes, and networks.

![Migrating cloudflare-ddns to Portainer using its official Docker Compose definition](@/assets/images/posts/2025/01/image-12.png)

*Example migration of cloudflare-ddns — pasting the official Docker Compose snippet and environment variables was all it took.*

Going down the self-hosting rabbit hole inevitably led me to [Awesome-Selfhosted](https://awesome-selfhosted.net/), where most projects ship with ready-to-use Docker setups. Previously, trying out a new tool felt like too much friction. Now I can deploy a stack in Portainer's UI, add a proxy host in NPM pointing to Portainer's IP and port, and have a live HTTPS service accessible from anywhere in minutes.

As the number of containers grew, memory and disk usage climbed temporarily, and Proxmox made it trivial to scale up the container (RAM from 4GB → 8GB, storage from 20GB → 100GB).

At the time of writing, 3 LXC containers run on Proxmox, hosting 8 Docker containers through Portainer (including this very blog). What began as a simple goal to self-host a blog evolved into a personal playground where I can spin up and explore all kinds of software.

## Wrapping Up

I came across a Korean indie developer's blog (creator of *Coffee Hanjan*) sharing how he ran a production service on a home server for 6 years for roughly 5,000 KRW (~$4) a month in electricity. Compared to cloud hosting, you get plenty of compute for next to nothing. And as his second post illustrates, once household risks like power outages or flooding start outweighing cost concerns, that's a great problem to have—it means your service is making enough money to migrate happily to the cloud.

> **[Can You Really Run a Server at Home? (Korean)](https://jeho.page/essay/2024/04/29/home-server.html)**
>
> Plenty of people wonder whether they could host a server at home, though few actually try it.

> **[My Home Server Outage Stories (Korean)](https://jeho.page/essay/2024/05/03/coffee-server.html)**
>
> Running a production server at home for six years always surprised people—even former engineering colleagues.

Today, deploying to the cloud is almost treated as the default reflex. Yet for personal or low-traffic projects, starting on a home server with almost zero recurring cost is a surprisingly practical alternative.

At an earlier startup, I used to build and touch every piece of our internal infrastructure—something I missed in a larger company where those layers are abstracted away. Building my own mini-infrastructure at home scratched that itch in the best way.

It started with self-hosting a blog, and quickly turned into the pure joy of crafting and experimenting on my own server. Every setup has trade-offs compared to the cloud, of course, but having total freedom without worrying about a monthly cloud bill is hard to beat. If this sparked your curiosity even a little, I encourage you to start with a small experiment of your own.
