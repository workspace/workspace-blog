---
author: "Kimin Ryu"
pubDatetime: 2026-12-30T06:10:00.000Z
title: "Dokploy 도입기: Portainer를 떠나 AI 에이전트와 함께 배포하는 홈서버로"
featured: false
draft: false
tags:
  - "개발"
  - "홈서버"
  - "Dokploy"
  - "MCP"
  - "AI"
description: "홈서버 앱 배포 플랫폼을 Portainer에서 Dokploy로 전환한 경험을 공유한다. 오픈소스 무료 정책의 장점과 내장 MCP 서버를 통한 AI 에이전트 연동 경험을 정리한다."
---

## 들어가며

홈서버에서 Docker 기반 서비스를 운영할 때 오랫동안 표준처럼 쓰던 도구가 **Portainer**였다. 나 역시 기존 홈서버에서는 Portainer 위에 여러 컨테이너와 Compose 스택을 올려두고, 리버스 프록시는 별도로 Nginx Proxy Manager(NPM)를 조합해 사용해 왔다.

하지만 서비스가 하나둘 늘어나고, **홈서버의 주요 관리 지점을 AI 에이전트로 옮기겠다**는 방향을 세우면서 기존 조합의 한계가 분명해졌다. 사람이 매번 대시보드에 들어가 수동으로 스택과 프록시를 만지는 대신, AI가 안전하게 배포와 운영을 직접 수행할 수 있는 플랫폼이 필요했다. 이번 홈서버 개편에서 그 해답으로 선택한 것이 바로 **Dokploy**다.

---

## Dokploy란 무엇인가?

[Dokploy](https://dokploy.com/)는 셀프호스팅 환경에서 **Vercel, Netlify, Heroku 같은 PaaS 경험**을 제공하는 오픈소스 배포 플랫폼이다.

Docker와 Traefik을 기반으로 동작하며, 웹 대시보드에서 다음 작업을 한 번에 처리할 수 있다.

- **Git 기반 자동 빌드 & 배포**: GitHub App 연동으로 private 저장소까지 바로 빌드하고 배포할 수 있다.
- **Docker Compose 네이티브 지원**: 단일 앱뿐만 아니라 DB가 함께 묶인 멀티 컨테이너 Compose 스택도 프로젝트 단위로 깔끔하게 관리한다.
- **Traefik 리버스 프록시 & HTTPS 자동화**: 도메인 연결과 Let's Encrypt 인증서 발급을 플랫폼 내부에서 통합 처리한다. 별도의 Nginx Proxy Manager를 따로 띄워 수동으로 프록시 호스트를 맞출 필요가 없다.
- **모니터링·로그·백업**: 컨테이너 로그 확인, 리소스 모니터링, DB 백업 스케줄링까지 기본 UI에 포함되어 있다.

---

## Portainer 대신 Dokploy를 선택한 두 가지 핵심 이유

### 1. 내장 MCP 서버: AI 에이전트가 직접 배포하고 관리한다

이번 전환에서 가장 중점적으로 고려한 부분은 **홈서버의 관리 지점을 AI 에이전트로 두는 것**이었다. 그 관점에서 **Dokploy가 공식 MCP(Model Context Protocol) 서버를 내장하고 있다**는 점은 결정적인 선택 이유였다.

기존에는 AI 에이전트가 홈서버의 서비스를 배포하거나 상태를 확인하려면 SSH로 접속해 Docker 명령을 직접 조합하거나, 별도의 서드파티 MCP 컨테이너를 띄우고 API 키를 수동으로 관리해야 했다.

반면 최신 Dokploy는 별도 컨테이너를 추가할 필요 없이 플랫폼 자체에서 **OAuth 기반 내장 MCP 엔드포인트**(`<admin-domain>/api/mcp`)를 제공한다. 이를 AI 에이전트에 연결해 두면 다음과 같은 작업을 자연어 지시만으로 안전하게 수행할 수 있다.

- 프로젝트 및 애플리케이션 상태 조회
- 신규 서비스 생성 및 Docker Compose 스택 배포
- 도메인 및 HTTPS 라우팅 설정 관리
- 배포 로그 확인 및 재배포 트리거

실제로 이번 홈서버 이관 작업에서도 여러 웹 서비스와 블로그 스택을 옮기고, 환경 변수와 도메인을 연결하고, 필요할 때 재배포하는 과정까지 AI 에이전트가 Dokploy MCP를 통해 대화만으로 직접 처리했다. "사람이 대시보드를 클릭하며 반복 설정하는 시대"에서 **"AI 에이전트가 플랫폼 API를 통해 인프라를 관리하는 흐름"**으로 자연스럽게 넘어갈 수 있었다.

### 2. Business/Community 구분 없는 완전한 오픈소스 무료 사용

Portainer를 오래 쓰다 보면 은근히 신경 쓰이는 지점이 있다. 바로 **Community Edition(CE)과 Business Edition(BE)의 기능 분리**다.

Portainer는 기본적인 컨테이너 관리는 무료로 제공하지만, **GitHub push 기반 자동 배포(웹훅/GitOps 자동화)**를 비롯해 RBAC, 고급 감사 로그 등 운영이 조금만 본격화되면 유료 플랜(Business Edition)의 벽을 마주하게 된다. 홈서버에서 코드를 푸시할 때마다 자동으로 배포되게 만들려고 해도 Community Edition에서는 이 기능이 막혀 있어, 결국 GitHub Actions로 이미지를 빌드해 GHCR에 올리고 별도 트리거를 붙이는 등 배포 환경을 세팅하는 데 번거로움이 컸다.

반면 **Dokploy는 오픈소스 프로젝트로, 셀프호스팅 환경에서 핵심 기능을 유료 티어로 막아두지 않고 무료로 사용할 수 있다.** GitHub 연동과 push 기반 자동 배포, Docker Compose 배포, Traefik 기반 도메인·SSL 관리, 백업, 그리고 앞서 언급한 내장 MCP까지 홈서버 운영에 필요한 기능을 페이월 걱정 없이 그대로 쓸 수 있다는 점이 큰 매력이다.

| 비교 항목 | Portainer (CE) | Dokploy |
| --- | --- | --- |
| **라이선스 / 기능 제한** | CE / Business Edition 기능 분리 | 셀프호스팅 핵심 기능 무료 (오픈소스) |
| **역할 범위** | 컨테이너·스택 관리 중심 (프록시 별도 구성) | 빌드 + 배포 + Traefik 프록시 + SSL 통합 PaaS |
| **GitHub push 자동 배포** | 유료(Business Edition) 기능 — 별도 우회 세팅 번거로움 | 무료 기본 제공 (GitHub App / 웹훅 네이티브 지원) |
| **AI 에이전트 연동** | 공식 내장 MCP 없음 | 내장 MCP 서버(`/api/mcp`, OAuth) 기본 제공 |

---

## 실제 홈서버 도입 구성

이번 개편에서는 Incus 위에 독립된 **KVM VM**을 하나 만들고, 그 안에 Dokploy를 올려 모든 웹 앱과 Compose 서비스를 통합했다.

```text
[ 외부 트래픽 ] ──▶ Cloudflare Tunnel ──┐
                                        ├──▶ [ KVM VM: Dokploy + Traefik ] ──▶ 각 앱 / Compose 서비스
[ 내부망 / VPN ] ──▶ 내부 DNS ──────────┘
                                        ▲
[ AI 에이전트 ] ──── 내장 MCP (내부 전용) ┘
```

도입 과정에서 신경 쓴 보안·운영 포인트는 세 가지다.

1. **관리자 패널과 MCP는 내부 전용으로 격리**
   Dokploy 대시보드(`<admin-domain>`)와 내장 MCP 엔드포인트는 외부 인터넷(Cloudflare Tunnel)에 노출하지 않고, 집 내부망과 VPN(Tailscale)을 통해서만 접근하도록 구성했다.
2. **내부 전용 도메인도 정식 HTTPS 적용**
   외부 80 포트가 열려 있지 않은 내부 전용 도메인(`<internal-domain>`)도 브라우저 경고 없이 쓰고 싶었다. Dokploy에 내장된 Traefik에 **Cloudflare DNS-01 챌린지**를 설정해 두니, 내부 전용 서비스들도 자동으로 정식 Let's Encrypt 인증서를 발급받아 깔끔하게 HTTPS로 동작한다.
3. **자동 배포 웹훅 경로만 최소한으로 분리**
   관리자 패널을 내부 전용으로 막아두면 GitHub 서버가 push 웹훅을 직접 쏠 수 없다. 그래서 수동·AI 배포는 GitHub App으로 처리하고, `git push` 시 자동 배포가 꼭 필요한 저장소에 한해서만 별도의 웹훅 경로(`<deploy-webhook-domain>`)를 통해 연결했다.
4. **Traefik 라우팅으로 공개 엔드포인트 최소화 (Umami 셀프호스팅 사례)**
   GA4 대신 방문자 분석용 **Umami(PostgreSQL)**를 Dokploy에 셀프호스팅할 때도 Traefik의 세밀한 라우팅이 빛을 발했다. 외부 인터넷에는 트래킹에 꼭 필요한 `/script.js`와 `/api/send` 경로만 열어두고, 관리자 대시보드와 API는 내부 전용으로 격리해 공격 표면을 최소화했다.

---

## 도입 후기

Portainer + Nginx Proxy Manager 조합에서 Dokploy 하나로 통합하고 나니, 새 서비스를 올리는 마찰이 눈에 띄게 줄었다.

- 예전에는 `GHCR 빌드 파이프라인 구성 → Portainer 스택 등록 → NPM 프록시 호스트 추가`라는 3단계를 거쳐야 했던 정적 페이지나 개인 웹 앱이, 이제는 **저장소 연결 한 번으로 빌드부터 도메인·HTTPS까지** 끝난다.
- 무엇보다 내장 MCP 덕분에 **AI 에이전트를 홈서버 배포의 중심 관리 지점으로 삼고**, "이 서비스 배포 상태 확인하고 도메인 연결해 줘"라고 맡길 수 있게 된 것이 운영 경험을 완전히 바꿔놓았다.

홈서버에서 Portainer의 기능 제한이나 번거로운 프록시 분리 구성에 피로감을 느끼고 있다면, 그리고 AI 에이전트와 함께 서버를 관리해 보고 싶다면 Dokploy는 지금 가장 먼저 검토해 볼 만한 오픈소스 PaaS다.
