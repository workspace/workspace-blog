import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { getSortedPosts } from "@/utils/getSortedPosts";
import { getPostUrl } from "@/utils/getPostPaths";
import { getPostsByLocale } from "@/utils/i18nPosts";
import { LOCALE_BCP47_MAP, useTranslations, type Locale } from "@/i18n";
import config from "@/config";

export async function buildRssResponse(locale: Locale) {
  const allPosts = await getCollection("posts");
  const sortedPosts = getSortedPosts(getPostsByLocale(allPosts, locale));
  const t = useTranslations(locale);

  return rss({
    title: t.site.title,
    description: t.site.description,
    site: config.site.url,
    customData: `<language>${LOCALE_BCP47_MAP[locale]}</language>`,
    items: sortedPosts.map(({ data, id, filePath }) => ({
      link: getPostUrl(id, filePath, locale),
      title: data.title,
      description: data.description,
      pubDate: new Date(data.modDatetime ?? data.pubDatetime),
    })),
  });
}
