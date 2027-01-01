import type { PaginateFunction } from "astro";
import { getCollection } from "astro:content";
import config from "@/config";
import type { Locale } from "@/i18n";
import { getPostSlug } from "./getPostPaths";
import { getSortedPosts } from "./getSortedPosts";
import { getUniqueTags } from "./getUniqueTags";
import {
  getPostAlternateUrls,
  getPostBareSlug,
  getPostsByLocale,
} from "./i18nPosts";
import { slugifyAll } from "./slugify";

export async function getPaginatedPostsPaths(
  locale: Locale,
  paginate: PaginateFunction
) {
  const allPosts = await getCollection("posts", ({ data }) => !data.draft);
  const localePosts = getPostsByLocale(allPosts, locale);
  return paginate(getSortedPosts(localePosts), {
    pageSize: config.posts.perPage,
  });
}

export async function getPostDetailPaths(locale: Locale) {
  const allPosts = await getCollection("posts");
  const localePosts = getPostsByLocale(allPosts, locale);
  const sortedPosts = getSortedPosts(localePosts);

  return sortedPosts.map((post, index) => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: {
      post,
      // sortedPosts is newest-first, so "older" (prev) is a higher index
      // and "newer" (next) is a lower index.
      prevPost:
        index < sortedPosts.length - 1
          ? {
              id: sortedPosts[index + 1].id,
              title: sortedPosts[index + 1].data.title,
              filePath: sortedPosts[index + 1].filePath,
            }
          : null,
      nextPost:
        index > 0
          ? {
              id: sortedPosts[index - 1].id,
              title: sortedPosts[index - 1].data.title,
              filePath: sortedPosts[index - 1].filePath,
            }
          : null,
      alternateUrls: getPostAlternateUrls(allPosts, getPostBareSlug(post)),
    },
  }));
}

export async function getTagPostsPaths(
  locale: Locale,
  paginate: PaginateFunction
) {
  const allPosts = await getCollection("posts", ({ data }) => !data.draft);
  const localePosts = getPostsByLocale(allPosts, locale);
  const tags = getUniqueTags(localePosts);

  return tags.flatMap(({ tag, tagName }) => {
    const tagPosts = getSortedPosts(
      localePosts.filter(({ data }) => slugifyAll(data.tags).includes(tag))
    );

    return paginate(tagPosts, {
      params: { tag },
      props: { tagName },
      pageSize: config.posts.perPage,
    });
  });
}
