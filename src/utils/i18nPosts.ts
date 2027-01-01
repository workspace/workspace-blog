import type { CollectionEntry } from "astro:content";
import { getRelativeLocaleUrl } from "astro:i18n";
import { BLOG_PATH } from "@/content.config";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isSupportedLocale,
  type Locale,
} from "@/i18n";
import { getPostSlug, getPostUrl } from "./getPostPaths";
import { postFilter } from "./postFilter";

type PostIdent = Pick<CollectionEntry<"posts">, "id" | "filePath">;

/**
 * Determine a post's locale from its directory under `src/content/posts/<locale>/`.
 */
export function getPostLocale(post: PostIdent): Locale {
  const idSegment = post.id.split("/")[0];
  if (isSupportedLocale(idSegment)) {
    return idSegment;
  }

  const fileSegment = post.filePath
    ?.replace(BLOG_PATH, "")
    .split("/")
    .filter(Boolean)[0];
  if (isSupportedLocale(fileSegment)) {
    return fileSegment;
  }

  return DEFAULT_LOCALE;
}

/**
 * Return a normalized bare slug without leading or trailing slashes (e.g. `dokploy-home-server`).
 */
export function getPostBareSlug(post: PostIdent): string {
  return getPostSlug(post.id, post.filePath).replace(/^\/+|\/+$/g, "");
}

/**
 * Filter a posts collection to entries belonging strictly to the given locale.
 */
export function getPostsByLocale(
  posts: CollectionEntry<"posts">[],
  locale: Locale
): CollectionEntry<"posts">[] {
  return posts.filter(post => getPostLocale(post) === locale);
}

/**
 * Find the published counterpart of a post slug in the target locale, if it exists.
 */
export function getTranslatedPost(
  posts: CollectionEntry<"posts">[],
  slug: string,
  targetLocale: Locale
): CollectionEntry<"posts"> | undefined {
  const normalizedSlug = slug.replace(/^\/+|\/+$/g, "");
  return posts.find(
    post =>
      getPostLocale(post) === targetLocale &&
      postFilter(post) &&
      getPostBareSlug(post) === normalizedSlug
  );
}

/**
 * Build alternate URL map (`{ ko?, en? }`) for a post slug, including only locales
 * where a published version actually exists (preventing broken hreflang links).
 */
export function getPostAlternateUrls(
  posts: CollectionEntry<"posts">[],
  slug: string
): Partial<Record<Locale, string>> {
  const normalizedSlug = slug.replace(/^\/+|\/+$/g, "");
  const alternates: Partial<Record<Locale, string>> = {};

  for (const locale of SUPPORTED_LOCALES) {
    const match = getTranslatedPost(posts, normalizedSlug, locale);
    if (match) {
      alternates[locale] = getPostUrl(match.id, match.filePath, locale);
    }
  }

  return alternates;
}

/**
 * Build alternate URL map (`{ ko, en }`) for static pages that exist in all locales.
 */
export function getStaticAlternateUrls(
  logicalPath: string = ""
): Record<Locale, string> {
  return {
    ko: getRelativeLocaleUrl("ko", logicalPath),
    en: getRelativeLocaleUrl("en", logicalPath),
  };
}
