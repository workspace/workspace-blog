import type { CollectionEntry } from "astro:content";
import baselineData from "@/data/popular-baseline.json";
import { DEFAULT_LOCALE, type Locale } from "@/i18n";
import { getPostBareSlug, getPostsByLocale } from "./i18nPosts";
import { getSortedPosts } from "./getSortedPosts";

const DEFAULT_UMAMI_WEBSITE_ID = "4ca34c58-ca13-4291-8094-356b899b0102";
const REQUEST_TIMEOUT_MS = 10_000;

interface UmamiMetricItem {
  x?: unknown;
  y?: unknown;
}

interface UmamiViewsByLocale {
  byLocale: Record<Locale, Map<string, number>>;
  total: Map<string, number>;
}

let cachedUmamiViewsPromise: Promise<UmamiViewsByLocale> | null = null;

function logWarn(message: string): void {
  // eslint-disable-next-line no-console
  console.warn(`[popular-posts] ${message}`);
}

function extractLocalizedPostSlug(
  rawPath: string
): { locale: Locale; slug: string } | null {
  let pathname = rawPath.trim();
  if (!pathname) return null;

  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return null;
    }
  }

  pathname = pathname.split(/[?#]/)[0] ?? "";
  const match = /^\/(en\/)?posts\/([^/]+)\/?$/.exec(pathname);
  if (!match?.[2]) return null;

  const locale: Locale = match[1] ? "en" : "ko";
  try {
    return { locale, slug: decodeURIComponent(match[2]) };
  } catch {
    return { locale, slug: match[2] };
  }
}

async function fetchUmamiMetrics(
  umamiUrl: string,
  websiteId: string,
  token: string,
  metricType: "url" | "path"
): Promise<UmamiMetricItem[] | null> {
  const params = new URLSearchParams({
    startAt: "0",
    endAt: String(Date.now()),
    type: metricType,
    limit: "500",
  });

  const res = await fetch(
    `${umamiUrl}/api/websites/${encodeURIComponent(websiteId)}/metrics?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }
  );

  if (!res.ok) {
    return null;
  }

  const data: unknown = await res.json();
  return Array.isArray(data) ? (data as UmamiMetricItem[]) : null;
}

async function loadUmamiPostViews(): Promise<UmamiViewsByLocale> {
  const result: UmamiViewsByLocale = {
    byLocale: {
      ko: new Map<string, number>(),
      en: new Map<string, number>(),
    },
    total: new Map<string, number>(),
  };

  const rawUmamiUrl = process.env.UMAMI_URL?.trim();
  const websiteId =
    process.env.UMAMI_WEBSITE_ID?.trim() || DEFAULT_UMAMI_WEBSITE_ID;
  const username = process.env.UMAMI_USERNAME?.trim();
  const password = process.env.UMAMI_PASSWORD?.trim();

  if (!rawUmamiUrl || !username || !password) {
    logWarn(
      "UMAMI_URL, UMAMI_USERNAME, or UMAMI_PASSWORD not set; using Search Console baseline only."
    );
    return result;
  }

  const umamiUrl = rawUmamiUrl.replace(/\/+$/, "");

  try {
    const loginRes = await fetch(`${umamiUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!loginRes.ok) {
      logWarn(
        `Umami login failed (${loginRes.status}); falling back to Search Console baseline.`
      );
      return result;
    }

    const loginJson = (await loginRes.json()) as { token?: unknown };
    if (typeof loginJson.token !== "string" || !loginJson.token) {
      logWarn(
        "Umami login response missing token; falling back to Search Console baseline."
      );
      return result;
    }

    let metrics = await fetchUmamiMetrics(
      umamiUrl,
      websiteId,
      loginJson.token,
      "url"
    );

    if (!metrics || metrics.length === 0) {
      const pathMetrics = await fetchUmamiMetrics(
        umamiUrl,
        websiteId,
        loginJson.token,
        "path"
      );
      if (pathMetrics) {
        metrics = pathMetrics;
      }
    }

    if (!metrics) {
      logWarn(
        "Umami metrics fetch failed; falling back to Search Console baseline."
      );
      return result;
    }

    for (const item of metrics) {
      if (typeof item.x !== "string") continue;
      const parsed = extractLocalizedPostSlug(item.x);
      if (!parsed) continue;
      const count = Number(item.y);
      if (!Number.isFinite(count) || count <= 0) continue;

      const localeMap = result.byLocale[parsed.locale];
      localeMap.set(parsed.slug, (localeMap.get(parsed.slug) ?? 0) + count);
      result.total.set(
        parsed.slug,
        (result.total.get(parsed.slug) ?? 0) + count
      );
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    logWarn(
      `Umami request error (${reason}); falling back to Search Console baseline.`
    );
  }

  return result;
}

function fetchUmamiPostViews(): Promise<UmamiViewsByLocale> {
  if (!cachedUmamiViewsPromise) {
    cachedUmamiViewsPromise = loadUmamiPostViews();
  }
  return cachedUmamiViewsPromise;
}

export async function getPopularPosts(
  posts: CollectionEntry<"posts">[],
  limit = 5,
  locale: Locale = DEFAULT_LOCALE
): Promise<CollectionEntry<"posts">[]> {
  const localePosts = getPostsByLocale(posts, locale);
  const sortedPosts = getSortedPosts(localePosts);
  const umamiViews = await fetchUmamiPostViews();

  const baseline: Record<string, number> = baselineData;
  const primaryScores = new Map<string, number>();
  const fallbackScores = new Map<string, number>();

  for (const [slug, clicks] of Object.entries(baseline)) {
    const count = Number(clicks) || 0;
    fallbackScores.set(slug, count);
    if (locale === "ko") {
      primaryScores.set(slug, count);
    }
  }

  for (const [slug, count] of umamiViews.byLocale[locale].entries()) {
    primaryScores.set(slug, (primaryScores.get(slug) ?? 0) + count);
  }

  for (const [slug, count] of umamiViews.total.entries()) {
    fallbackScores.set(slug, (fallbackScores.get(slug) ?? 0) + count);
  }

  return [...sortedPosts]
    .sort((a, b) => {
      const slugA = getPostBareSlug(a);
      const slugB = getPostBareSlug(b);
      const primaryDiff =
        (primaryScores.get(slugB) ?? 0) - (primaryScores.get(slugA) ?? 0);
      if (primaryDiff !== 0) return primaryDiff;
      return (
        (fallbackScores.get(slugB) ?? 0) - (fallbackScores.get(slugA) ?? 0)
      );
    })
    .slice(0, limit);
}
