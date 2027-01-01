import type { UIStrings } from "../types";

export default {
  site: {
    title: "류기민의 작업공간",
    description: "안녕하세요. 일상과 생각을 기록합니다.",
  },
  nav: {
    home: "홈",
    posts: "글",
    tags: "태그",
    about: "소개",
    archives: "아카이브",
    search: "검색",
  },
  post: {
    publishedAt: "작성일",
    updatedAt: "수정일",
    sharePostIntro: "이 글 공유하기:",
    sharePostOn: "{{platform}}에 이 글 공유하기",
    sharePostViaEmail: "이메일로 이 글 공유하기",
    tagLabel: "태그",
    backToTop: "맨 위로",
    tableOfContents: "목차",
    goBack: "뒤로 가기",
    editPage: "페이지 수정",
    previousPost: "이전 글",
    nextPost: "다음 글",
    copyCode: "복사",
    copiedCode: "복사됨",
    zoomImage: "이미지 확대",
    imagePreview: "이미지 미리보기",
    closeImagePreview: "이미지 미리보기 닫기",
  },
  pagination: {
    prev: "이전",
    next: "다음",
    page: "페이지",
  },
  home: {
    heroBio:
      "안녕하세요. 일상과 생각을 기록합니다. Android, Jetpack Compose, 홈서버, 그리고 AI와 함께 만드는 개발기를 공유합니다.",
    mainCategories: "주요 카테고리",
    socialLinks: "소셜 링크",
    featured: "추천 글",
    popularPosts: "인기글",
    recentPosts: "최신 글",
    allPosts: "모든 글 보기",
  },
  footer: {
    copyright: "Copyright",
    allRightsReserved: "All rights reserved.",
  },
  pages: {
    tagTitle: "태그",
    tagDesc: "해당 태그가 포함된 모든 글입니다:",

    tagsTitle: "태그",
    tagsDesc: "블로그에서 사용된 모든 태그 목록입니다.",

    postsTitle: "글",
    postsDesc: "지금까지 작성한 모든 글입니다.",

    archivesTitle: "아카이브",
    archivesDesc: "연도별로 정리된 모든 글입니다.",

    searchTitle: "검색",
    searchDesc: "키워드로 글을 검색해 보세요 ...",
  },
  a11y: {
    skipToContent: "본문으로 건너뛰기",
    skipTableOfContents: "목차 건너뛰기",
    openMenu: "메뉴 열기",
    closeMenu: "메뉴 닫기",
    toggleTheme: "테마 전환",
    switchLanguage: "English 버전으로 전환",
    switchLanguageLabel: "EN",
    searchPlaceholder: "글 검색...",
    noResults: "검색 결과가 없습니다",
    goToPreviousPage: "이전 페이지로 이동",
    goToNextPage: "다음 페이지로 이동",
  },
  notFound: {
    title: "404 페이지를 찾을 수 없습니다",
    message: "요청하신 페이지를 찾을 수 없습니다",
    goHome: "홈으로 돌아가기",
  },
} satisfies UIStrings;
