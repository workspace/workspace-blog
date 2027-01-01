---
author: "Kimin Ryu"
pubDatetime: 2026-12-30T06:00:00.000Z
title: "Switching My Home Server to Incus: Why I Chose Incus Over Proxmox"
featured: false
draft: false
tags:
  - "Development"
  - "Home Server"
  - "Incus"
  - "Virtualization"
description: "How I rebuilt a cluttered Docker-and-infra host into a clean three-tier Incus architecture, what makes Incus shine, and why I picked it over Proxmox."
---

## Introduction

Run a home server long enough and the host OS inevitably accumulates clutter. You start with a couple of Docker containers, bolt on internal DNS, layer a VPN and tunnel daemon on top, and install an app deployment platform—all on the same host—until it becomes hard to trace where any given setting broke.

For this year-end home-server overhaul, I decided to fix that at the root. The goal was to keep the host strictly as a thin virtualization layer while cleanly isolating network infrastructure from the application platform. Most importantly, I wanted **AI agents—not manual clicks in a Web UI—to become the primary control plane for my home server**, which led me to choose **Incus** over **Proxmox VE**.

---

## What Is Incus?

[Incus](https://linuxcontainers.org/incus/) is a **unified management platform for system containers (LXC) and virtual machines (KVM/QEMU)**, forked from LXD and maintained by the Linux Containers community.

In one sentence, Incus lets you **manage lightweight system containers and fully isolated KVM virtual machines consistently through a single CLI and Web UI**.

- **System Containers (LXC)**: Share the host kernel while isolating the userspace OS. They boot in 1–2 seconds with near-zero CPU and memory overhead—ideal for infrastructure workloads like DNS servers, VPN routers, and tunnel daemons.
- **Virtual Machines (KVM/QEMU)**: Run a dedicated kernel inside a full VM. Ideal when isolating workloads like a Docker daemon or PaaS platform that heavily manipulate kernel namespaces and firewall rules.
- **Unified CLI & Web UI**: Intuitive commands such as `incus launch`, `incus exec`, and `incus snapshot` control containers and VMs identically, with an optional Web UI alongside.

---

## Why Incus Instead of Proxmox?

I had already run Proxmox VE on my previous home server. Proxmox is a rock-solid hypervisor with a mature Web UI and strong community ecosystem. Even so, for this single-node rebuild, the case for Incus was clear.

| Dimension | Proxmox VE | Incus (on Ubuntu LTS Host) |
| --- | --- | --- |
| **Installation** | Dedicated ISO-based appliance OS | Installed as packages on standard Ubuntu LTS |
| **Management** | Web UI-first + separate CLIs (`qm`, `pct`) | Unified CLI-first (`incus`) + Web UI support |
| **Container / VM Consistency** | Split toolchains for VMs (`qm`) and LXCs (`pct`) | Single `incus` CLI manages both uniformly |
| **Automation / AI Friendliness** | Split APIs/CLIs make scripting more friction-heavy | Clean CLI & REST API ideal for automation and AI agents |
| **Upgrade Overhead** | Major version jumps feel like a full hypervisor migration | Standard Linux package upgrade workflow |

![Comparison between Proxmox VE and Incus on an Ubuntu LTS host](@/assets/images/posts/2026/12/proxmox-vs-incus.png)

Three reasons sealed the choice:

1. **Host OS Simplicity and Freedom**
   Because Proxmox behaves like a dedicated distribution, every major release upgrade carries the stress of migrating the entire hypervisor. Installing Incus as packages on familiar Ubuntu LTS keeps host maintenance far simpler.
2. **A CLI-First Design Built for AI-Driven Operations**
   The central principle of this rebuild was **making AI agents the main management interface for my home server**. Rather than a human clicking through a Web UI, having clear CLI commands and declarative config that an AI can inspect and operate reliably mattered far more. Managing snapshots, networking, storage, LXCs, and VMs through one consistent `incus` CLI and REST API fits AI-centered operations like a glove.
3. **Right-Sized for a Single-Node Home Server**
   On a single mini-PC home server that doesn't need enterprise clustering or HA, Incus's lean architecture avoids unnecessary complexity and over-engineering.

### Note: Why Ubuntu LTS + Incus Instead of Incus OS

The Incus ecosystem also offers **Incus OS**, an immutable appliance distribution. While the immutable model is appealing, I deliberately went with **standard Ubuntu LTS + Incus packages**:

- **Standard Linux flexibility & troubleshooting**: A mini-PC home server occasionally requires host-level checks—wired bridge (`br0`) tweaks, NIC drivers, or disk diagnostics. Having familiar Ubuntu tools on hand is far more practical than working around immutable OS constraints.
- **Minimal friction for AI agents**: Standard SSH combined with Ubuntu and the `incus` CLI lets AI agents check status, inspect logs, and run operational scripts with zero extra plumbing.
- **Three-tier isolation already keeps the host spotless**: Keeping all workloads inside LXC/VM instances leaves the host running nothing beyond `br0` and the Incus daemon anyway.

---

## Real-World Architecture: Three-Tier Separation

I split everything that previously lived together on one host into **three Incus instances**. The Ubuntu host runs only the bridged network interface (`br0`) and the Incus daemon, while every actual workload lives inside an instance.

![Three-tier single-node Incus home-server architecture: tailscale LXC, home-infra LXC, and dokploy KVM VM](@/assets/images/posts/2026/12/incus-3-tier-architecture.png)

Each instance has a clear boundary and runtime type:

- **`tailscale` (LXC)**: A subnet router providing secure remote access into the home LAN. Its tiny resource footprint makes LXC a perfect match.
- **`home-infra` (LXC)**: Hosts AdGuard Home for internal DNS resolution and `cloudflared` to expose public services without router port forwarding. Keeping it isolated from the app platform means rebooting or maintaining the app server never disrupts home DNS or connectivity.
- **`dokploy` (KVM VM)**: Runs all web apps and Docker Compose stacks. Using a full KVM VM avoids kernel/permission quirks from nesting Docker inside LXC and completely isolates the application layer from the host.

Every instance attaches directly to the host's `br0` bridge and receives its own static LAN address (`<internal-ip>`), keeping networking straightforward and making per-instance snapshots and backups effortless.

---

## What Improved After Migrating

Running this layout day to day brought immediate operational wins:

- **Smaller blast radius**: Even if I heavily reconfigure Docker networks or restart the Dokploy platform, `home-infra` and `tailscale` keep humming along untouched.
- **A spotless host**: Almost nothing runs directly on the host OS besides Incus. A single `incus list` gives an instant overview of the whole server.
- **Disposable sandboxes**: Trying out a new tool is as easy as launching a temporary LXC or VM and deleting it afterward without polluting the host.

```bash
# Check status of all instances
incus list

# Open a shell inside a specific LXC container
incus exec home-infra -- bash
```

Incus also includes an official Web UI, though first-time access requires generating a browser client certificate (trusting `.crt` + importing `.pfx` into the keychain). In practice, sticking to the `incus` CLI proved much faster and simpler than wrangling client certificates.

![Incus Web UI initial setup screen prompting for browser client certificate creation and keychain import](@/assets/images/posts/2026/12/incus-ui-cert-setup.jpg)

---

## Wrapping Up

The biggest win from moving off Proxmox onto Incus is simple: **my home server feels predictable and easy to reason about again**.

Placing lightweight infrastructure in LXCs and the Docker-based app platform inside a KVM VM established crisp boundaries—and even let me retire a second auxiliary box into a single node. If you want a clean Ubuntu virtualization layer built for **AI-agent-driven home-server management**, Incus is well worth a serious look.
