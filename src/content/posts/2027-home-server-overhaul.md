---
author: "Kimin Ryu"
pubDatetime: 2026-12-30T06:20:00.000Z
title: "2027 홈서버 개편 작업: 어쩌다 보니 매년 연말마다 서버를 갈아엎는 사람"
featured: false
draft: false
tags:
  - "개발"
  - "홈서버"
  - "Incus"
  - "Dokploy"
  - "회고"
description: "매년 연말연시만 되면 어김없이 찾아오는 홈서버 대공사. Proxmox + Portainer 2대 체제에서 Incus 3분리 + Dokploy 단일 노드 아키텍처로 개편한 기록을 정리한다."
---

## 들어가며: 매년 연말마다 찾아오는 홈서버 대공사

돌이켜보면 참 신기한 습관이다. 연말연시 휴가만 다가오면 이상하게 홈서버를 건드리고 싶어진다.

작년 초에는 [26년 홈서버 대청소](/posts/2026-home-server/)라며 WireGuard, Nginx Proxy Manager, Portainer, Ghost, Proxmox까지 주요 서비스 5개를 한꺼번에 메이저 업데이트했었다. 그때만 해도 "이제 당분간은 손댈 일 없겠지"라고 생각했는데, 1년이 채 지나지 않아 2027년을 코앞에 두고 이번에는 아예 **아키텍처 전체를 갈아엎는 대공사**를 벌이고 말았다.

단순한 버전 업그레이드가 아니라, 서버 대수부터 가상화 계층, 배포 플랫폼, 운영 방식까지 전부 새로 설계한 기록을 남겨본다.

---

## 왜 또 갈아엎었나?

기존 홈서버는 미니PC 2대 체제로 굴러가고 있었다.

- **기존 서버 1**: Proxmox VE + LXC + Portainer + Nginx Proxy Manager 조합으로 블로그와 개인 서비스 운영
- **기존 서버 2**: Ubuntu 호스트 위에 Docker, Dokploy, 내부 DNS, 터널 등이 한데 섞여 돌아가는 상태

시간이 지나면서 세 가지 불편함이 쌓였다.

1. **호스트에 인프라와 앱이 뒤섞인 구조**: 한 호스트에 DNS, 터널, Docker 앱이 같이 있다 보니 설정 하나를 건드릴 때 영향 범위를 가늠하기 어려웠다.
2. **2대 운영의 관리·전력 부담**: 사실 전체 워크로드를 합쳐도 미니PC 1대로 충분한데, 구형 Proxmox 노드를 잔여 서비스 몇 개 때문에 계속 켜두고 있었다.
3. **기억에 의존하는 운영**: 몇 달만 지나도 "이 도메인은 어디로 라우팅했더라?", "이 볼륨은 왜 만들었더라?"를 스스로 까먹는 일이 반복되었다.

그래서 이번 개편의 목표를 명확하게 잡았다.

- **단일 노드 통합**: 기존 Proxmox 서버의 서비스를 모두 이관하고, 미니PC 1대 체제로 단순화한다.
- **역할별 완전 분리**: 호스트는 가상화만 담당하고, 네트워크 인프라와 앱 플랫폼을 인스턴스 단위로 격리한다.
- **AI를 핵심 관리 지점으로 전환**: 이번 개편에서 가장 중점적으로 생각한 원칙이다. 사람이 수동으로 Web UI를 클릭하며 관리하는 대신, 가상화(Incus CLI)부터 배포(Dokploy MCP), 문서화(ADR)까지 **AI 에이전트가 홈서버의 중심 관리 지점**이 되어 운영과 기록을 함께 수행할 수 있는 구조로 설계했다.

---

## 새로 설계한 2027 홈서버 아키텍처

개편의 핵심은 **Incus 기반 3분리 아키텍처**와 **Dokploy 기반 앱 플랫폼 통합**이다.

```text
[ 외부 인터넷 ] ──▶ Cloudflare Tunnel (<tunnel-name>) ──┐
                                                        ▼
[ 외부 기기 (VPN) ] ──▶ [ LXC: tailscale ] ──▶ [ LXC: home-infra ]
                         (서브넷 라우터)        (AdGuard Home + cloudflared)
                                                        │
                                                        ▼
                                               [ KVM VM: dokploy ]
                                               (Dokploy + Traefik + Docker)
                                                        │
                                      ┌─────────────────┴─────────────────┐
                                      ▼                                   ▼
                              [ 외부 공개 서비스 ]                [ 내부 전용 서비스 ]
                              (블로그, 개인 웹 앱)                (관리 패널, 내부 대시보드)
```

### 1. 가상화 계층: Proxmox → Incus 3분리

호스트(Ubuntu LTS)는 유선 브리지(`br0`)와 Incus 데몬만 유지하고, 워크로드를 역할별로 3개 인스턴스로 나눴다.

- **`tailscale` (LXC)**: 외부에서 내부망에 안전하게 접속하기 위한 서브넷 라우터
- **`home-infra` (LXC)**: 내부 DNS(AdGuard Home)와 Cloudflare Tunnel(`cloudflared`) 전담
- **`dokploy` (KVM VM)**: Dokploy와 Traefik, 모든 Docker 앱·Compose 스택 호스팅

네트워크 인프라(`home-infra`, `tailscale`)는 가벼운 LXC로, Docker 데몬이 돌아가는 앱 플랫폼(`dokploy`)은 완전한 격리를 위해 KVM VM으로 구성했다. Proxmox 대신 Incus를 선택한 자세한 배경과 장점은 [Incus로 홈서버 갈아타기: Proxmox 대신 Incus를 선택한 이유](/posts/incus-home-server/)에 별도로 정리해 두었다.

### 2. 배포 플랫폼: Portainer + NPM → Dokploy 통합

기존에 Portainer와 Nginx Proxy Manager로 나뉘어 있던 앱 배포와 리버스 프록시를 **Dokploy** 하나로 통합했다. 특히 Portainer Community Edition에서는 GitHub push 기반 자동 배포가 유료 기능이라 배포 환경을 따로 우회 세팅해야 하는 번거로움이 컸는데, Dokploy는 이를 무료로 기본 제공해 훨씬 단순해졌다.

- **외부 공개 서비스**: Cloudflare Tunnel의 와일드카드 규칙으로 `dokploy` VM의 Traefik에 연결해, 포트 포워딩 없이 안전하게 서비스한다.
- **내부 전용 서비스**: Cloudflare Tunnel에 등록하지 않아 외부 접근을 원천 차단하고, 내부 DNS와 Traefik의 **Cloudflare DNS-01 챌린지**를 조합해 내부망에서도 정식 Let's Encrypt HTTPS 인증서를 자동으로 발급받도록 했다.
- **AI 에이전트 연동**: Dokploy의 내장 MCP 서버(`<admin-domain>/api/mcp`)를 내부 전용으로 연결해, AI 에이전트가 프로젝트 조회·배포·도메인 설정을 직접 수행할 수 있게 했다.

Dokploy의 장점과 Portainer와의 비교, MCP 활용 경험은 [Dokploy 도입기: Portainer를 떠나 AI 에이전트와 함께 배포하는 홈서버로](/posts/dokploy-home-server/)에서 더 자세히 다뤘다.

### 3. 24시간 무중단 외부 서비스의 클라우드 분리

이번 정리 과정에서 한 가지 기준을 더 세웠다. **"집 홈서버 전원이 내려가도 멈추면 안 되는 외부 지인용 서비스는 홈서버에 두지 않는다"**는 원칙이다.

기존에 홈서버에서 돌리던 지인용 웹 서비스는 **Cloudflare Pages + Pages Functions + D1 무료 티어**로 완전히 이관했다. 덕분에 홈서버를 정비하거나 재부팅할 때 외부 사용자에게 피해를 줄 걱정이 사라졌고, GitHub 푸시만으로 자동 배포되는 깔끔한 구조가 되었다.

### 4. 개인 블로그 개편: Ghost → AstroPaper + Umami 셀프호스팅

인프라 정리와 맞물려 개인 블로그(`workspace.ryukim.in`)도 AI 협업 글쓰기 워크플로우에 맞게 **Ghost + MySQL에서 Astro 정적 사이트로 전환**했다.

- **콘텐츠 이관과 테마 선정**: 기존 Ghost에서 포스트 19편, 태그 12개, 이미지 121개를 추출했다. 홈서버에 Starlight Blog와 AstroPaper 데모를 나란히 띄워 비교한 끝에, 블로그 본연의 가독성과 구조가 깔끔한 **AstroPaper**를 선택했다.
- **SEO 보존**: 기존 Ghost URL 구조로 들어오는 검색 트래픽이 깨지지 않도록 Nginx에서 **301 리다이렉트**를 설정하고, `sitemap-index.xml`을 다시 제출해 검색 색인을 유지했다.
- **Umami 셀프호스팅 & 인기글 자동화**: GA4 대신 Dokploy 위에 **Umami(PostgreSQL)**를 직접 띄웠다. Traefik 라우팅으로 외부에는 `/script.js`와 `/api/send`만 허용하고 대시보드와 관리자 API는 내부 전용으로 격리했다. 여기에 Search Console 최근 12개월 클릭 수와 Umami 조회수를 합산해 기존 Featured 영역을 **인기글 Top 5**로 교체했고, `systemd` 타이머로 매일 새벽 4시(KST)마다 자동 재빌드되도록 구성했다.

### 5. 기존 Proxmox 서버 퇴역 및 단일 노드화

남아 있던 서비스들을 모두 새 Dokploy VM으로 이관하고, 사용하지 않던 옛 터널 규칙과 컨테이너를 정리한 뒤 기존 Proxmox 미니PC는 깔끔하게 퇴역·매각했다. 이제 집에는 미니PC 딱 1대만 조용히 돌아간다.

---

## 운영 방식의 변화: Starlight 문서화와 AI 관리

이번 개편에서 기술 스택만큼이나, 아니 그보다 더 중점적으로 생각한 것은 **홈서버의 관리 지점을 AI로 옮기는 것**이었다.

예전에는 사람이 직접 설정을 바꾸고 머릿속에만 남겨두다 보니 몇 달 뒤에는 내가 만든 서버인데도 낯설어지곤 했다. 이제는 **Astro Starlight 기반 프라이빗 문서 사이트**를 단일 기준 문서(SSOT)로 구축해 아키텍처·네트워크·서비스 목록·ADR(의사결정 기록)을 한곳에 모아두고 있다. Incus의 통합 CLI, Dokploy의 내장 MCP, 그리고 Starlight 문서 저장소까지 모든 계층을 AI가 다루기 좋은 구조로 맞춘 덕분에, 홈서버 변경 작업을 할 때마다 AI 에이전트가 실제 인프라 작업과 함께 문서와 ADR까지 자동으로 최신화하는 워크플로우가 완성되었다.

---

## 마무리

어쩌다 보니 매년 연말마다 홈서버를 갈아엎는 전통이 생겨버렸지만, 이번 2027년 개편은 그동안 쌓여 있던 구조적 부채를 한 번에 털어낸 느낌이라 유독 후련하다.

- 미니PC 2대 → **단일 노드 통합**
- 혼재된 Docker 호스트 → **Incus 3분리 아키텍처**
- Portainer + NPM 수동 관리 → **Dokploy + 내장 MCP 기반 AI 협업 배포**
- 기억에 의존하던 수동 운영 → **AI를 중심 관리 지점으로 둔 ADR 기반 운영·문서화**

내년 연말에는 정말로 서버를 갈아엎지 않고 조용히 지나갈 수 있을까? 아마 또 새로운 재미있는 도구가 눈에 띄면 슬슬 손이 근질거리겠지만, 적어도 당분간은 이 깔끔한 구조 위에서 편하게 운영할 수 있을 것 같다.

---

## 관련글

- [Incus로 홈서버 갈아타기: Proxmox 대신 Incus를 선택한 이유](/posts/incus-home-server/)
- [Dokploy 도입기: Portainer를 떠나 AI 에이전트와 함께 배포하는 홈서버로](/posts/dokploy-home-server/)
- [26년 홈서버 대청소: 주요 서비스 5개 한꺼번에 메이저 업데이트한 후기](/posts/2026-home-server/)
