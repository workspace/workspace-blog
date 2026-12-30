---
author: "Kimin Ryu"
pubDatetime: 2023-04-14T10:20:31.000Z
modDatetime: 2025-05-02T14:36:49.000Z
title: "JetBrains Toolbox로 Android Studio 버전 관리하기"
featured: false
draft: false
tags:
  - "Android"
  - "Development"
ogImage: "../../assets/images/posts/2025/05/0-tquifn-wqfwgoetm.png"
description: "여러 Android Studio버전을 가장 편하게 사용할 수 있는 방법"
---
![JetBrains Toolbox로 Android Studio 버전 관리하기](../../assets/images/posts/2025/05/0-tquifn-wqfwgoetm.png)

안드로이드 개발을 하다보면 여러 Android Studio버전을 써야 하거나, 쓰고 싶은 순간이 발생합니다.

-   개발 환경을 제한하는 오픈소스 프로젝트
-   개인 프로젝트에서는 canary 버전의 스튜디오를 사용
-   회사에서는 release버전의 스튜디오를 사용을 지향
-   새로운 버전에 대한 호기심

위와 같은 상황을 예시로 들 수 있습니다.

> 저는 팀원들이 Android Studio 버전을 통일하여 사용하도록 하는데, 그냥 환경 차이에서 오는 변수를 줄이고 싶은 제 주관이 들어간 결정입니다.😃

이번 글에서는 이런 상황에서 사용할 수 있는 JetBrains Toolbox에 대한 소개를 해보고자 합니다.

### Toolbox란?

Android Studio는 JetBrains의 [Intellij 플랫폼](https://www.jetbrains.com/ko-kr/opensource/idea/)을 기반으로 합니다. Intellij는 IDE 및 개발자 도구를 빌드하기 위한 오픈 소스 플랫폼으로 Android Studio 말고도 Intellij IDEA, Pycharm, WebStorm, AppCode등 다양한 개발을 위한 프로그램들이 Intellij로 만들어져있습니다.

![JetBrains Toolbox로 Android Studio 버전 관리하기 - 홈페이지](../../assets/images/posts/2025/05/1-grr70ils1bko2pqocldn2q.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - 홈페이지*

Toolbox는 Intellij 플랫폼의 업데이트가 각 IDE, 도구들에 반영이 되어 최종 사용자들에게 편하게 전달이 되고 관리될 수 있도록 합니다. (비슷한 경험으로는 Adobe Creative Cloud가 떠오르네요.)

그럼 차례차례 Toolbox의 유용한 기능들을 살펴보겠습니다.

#### 원클릭 설치

![JetBrains Toolbox로 Android Studio 버전 관리하기 - 원클릭 설치](../../assets/images/posts/2025/05/1-s2avnxsqlpqmaxshqb2gla.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - 원클릭 설치*

Toolbox 앱을 실행시키면 위 캡쳐와 같이 설치 가능한 IDE들이 나열됩니다. 여기서 install 버전을 누르면 release channel의 가장 최신 버전이 설치됩니다.

#### release, beta, canary channel별 스튜디오 설치

![2023년 4월 14일 기준 순서대로 canary, release, beta channel의 최신 버전](../../assets/images/posts/2025/05/1-tvxtwpsj2mxp6a4t5cfura.png)

*2023년 4월 14일 기준 순서대로 canary, release, beta channel의 최신 버전*

다른 버전이 필요할 땐 더보기 버튼을 눌러 beta, canary channel을 깔아볼 수 있습니다. 마찬가지로 install 버튼을 누르면 한번에 설치가 됩니다.

> 원래 안드로이드 release 배포를 할 땐 새로운 canary 배포가 나오고 canary는 beta로 승격되는데 이번엔 release 배포만 있었네요.

#### 특정 버전의 Android Studio를 여러 개 설치

![JetBrains Toolbox로 Android Studio 버전 관리하기 - Install one more instance](../../assets/images/posts/2025/05/1-5n05_1okskvgsi8deklpda.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - Install one more instance*

아직 이런 케이스를 보지 못해 어떤 경우에 쓰일지는 모르겠습니다. 동일 버전의 Android Studio를 n개 설치할 수 있습니다.

#### 원클릭 업데이트/규칙/롤백 제공

![JetBrains Toolbox로 Android Studio 버전 관리하기 - 원클릭 업데이트/규칙/롤백 제공](../../assets/images/posts/2025/05/1-1yyz7ej94ldb1uf_6-iyla.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - 원클릭 업데이트/규칙/롤백 제공*

클릭 한번으로 channel의 Android Studio 버전을 업데이트, 무시, 기존 버전 롤백 등이 가능합니다. 저는 롤백이 기존 방법 대비 차별되는 점이라고 생각합니다. 새로운 Android Studio가 프로젝트와 문제가 없는지 찍먹하는 용도로 유용할 것 같습니다. 상황에 따라 잘 동작하지 않는 경우도 있었습니다.

#### 기존에 Manual하게 설치된 스튜디오도 감지

![JetBrains Toolbox로 Android Studio 버전 관리하기 - 수동 설치된 Android Studio도 관리](../../assets/images/posts/2025/05/1-uigcwep_gh6hlssrlposqa.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - 수동 설치된 Android Studio도 관리*

Toolbox에서 관리하지 않는 Android Studio도 보여줍니다. 이 경우 IDE 관리 기능은 제공되지 않고 실행과 프로그램 위치를 알려주기만 합니다.

#### Share IDE settings

![JetBrains Toolbox로 Android Studio 버전 관리하기 - Share IDE settings](../../assets/images/posts/2025/05/0-vqr4jl4ek-lwoupg.png)

*JetBrains Toolbox로 Android Studio 버전 관리하기 - Share IDE settings*

제가 직접 사용해본 기능은 아니지만, 자신의 IDE 설정값들을 JetBrains 계정을 통해 클라우드에 관리하도록 해주는 기능이 출시되었습니다. 2022.3부터 지원한다니 Android Studio는 Giraffe부터 지원을 합니다. 즉, 앞으로 개발 환경을 세팅할 때

1.  Toolbox 설치
2.  JetBrains 로그인
3.  Android Studio 설치
4.  설정 동기화

이 과정만 거쳐도 어느 정도 마무리 되는 것이죠. 저는 Giraffe가 beta로 올라오면 사용하기 시작할건데, 매번 잃어버렸던 설정들을 이젠 클라우드에 보관을 해볼까합니다.

> 이전엔 이렇게 [git으로 공유하는 방법](https://umanking.github.io/2021/07/07/intellij-ide-setting-repository/)도 있었다고 합니다. 팀 내에서 공유를 할 거면 이 방법이 더 나아보이는?

### 마치며

사실 Android Studio 버전은 크게 중요한 요소는 아닙니다. 최신의 버전을 쓸 수록 새 도구가 제공하는 다양한 기능을 사용할 수 있을 뿐이고, 버그를 만날 수 있겠죠. 새 도구에서 제공하는 기능이 우리 프로젝트에 필요하면 검토해서 올리는 것이고… 안정적인 환경을 더 중시할 수 있고…

역시 결국은 ‘케바케 사바사 팀바팀 회바회’라고 생각합니다.

그런 의사 결정 과정을 거쳐 ‘버전을 여러 개 사용해야하는 상황’에 직면했을 때 저는 Toolbox가 도움이 될 거라 생각합니다. 이런 이야기가 나올 때마다 평소 Toolbox의 유용함에 대해 많이 말씀 드렸는데, 자세하게 설명해볼 기회가 없던 것 같아 효용을 느끼던 부분을 정리해봤습니다.

도움이 되셨길 바랍니다.

그리고 Android Studio Flamingo 공식 릴리즈를 환영합니다!🦩🎉

> **[JetBrains Toolbox App: 도구를 간편하게 관리](https://www.jetbrains.com/ko-kr/toolbox-app/)**
>
> 어떤 IDE에서든 원하는 프로젝트를 클릭 한 번으로 여세요.
