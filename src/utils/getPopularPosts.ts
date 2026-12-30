import type { CollectionEntry } from "astro:content";
import baselineData from "@/data/popular-baseline.json";
import { getPostSlug } from "./getPostPaths";
import { getSortedPosts } from "./getSortedPosts";

const DEFAULT_UMAMI_URL = "https://analytics.home.ryukim.in";
const DEFAULT_UMAMI_WEBSITE_ID = "4ca34c58-ca13-4291-8094-356b899b0102";
const REQUEST_TIMEOUT_MS = 10_000;

interface UmamiMetricItem {
  x?: unknown;
  y?: unknown;
}

function logWarn(message: string): void {
  // eslint-disable-next-line no-console
  console.warn(`[popular-posts] ${message}`);
}

function extractPostSlug(rawPath: string): string | null {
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
  const match = /^\/posts\/([^/]+)\/?$/.exec(pathname);
  if (!match?.[1]) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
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

async function fetchUmamiPostViews(): Promise<Map<string, number>> {
  const views = new Map<string, number>();

  const umamiUrl = (
    process.env.UMAMI_URL?.trim() || DEFAULT_UMAMI_URL
  ).replace(/\/+$/, "");
  const websiteId =
    process.env.UMAMI_WEBSITE_ID?.trim() || DEFAULT_UMAMI_WEBSITE_ID;
  const username = process.env.UMAMI_USERNAME?.trim();
  const password = process.env.UMAMI_PASSWORD?.trim();

  if (!username || !password) {
    logWarn(
      "UMAMI_USERNAME or UMAMI_PASSWORD not set; using Search Console baseline only."
    );
    return views;
  }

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
      return views;
    }

    const loginJson = (await loginRes.json()) as { token?: unknown };
    if (typeof loginJson.token !== "string" || !loginJson.token) {
      logWarn(
        "Umami login response missing token; falling back to Search Console baseline."
      );
      return views;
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
      return views;
    }

    for (const item of metrics) {
      if (typeof item.x !== "string") continue;
      const slug = extractPostSlug(item.x);
      if (!slug) continue;
      const count = Number(item.y);
      if (!Number.isFinite(count) || count <= 0) continue;
      views.set(slug, (views.get(slug) ?? 0) + count);
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    logWarn(
      `Umami request error (${reason}); falling back to Search Console baseline.`
    );
  }

  return views;
}

export async function getPopularPosts(
  posts: CollectionEntry<"posts">[],
  limit = 5
): Promise<CollectionEntry<"posts">[]> {
  const sortedPosts = getSortedPosts(posts);
  const umamiViews = await fetchUmamiPostViews();

  const baseline: Record<string, number> = baselineData;
  const scores = new Map<string, number>();

  for (const [slug, clicks] of Object.entries(baseline)) {
    scores.set(slug, Number(clicks) || 0);
  }

  for (const [slug, count] of umamiViews.entries()) {
    scores.set(slug, (scores.get(slug) ?? 0) + count);
  }

  return [...sortedPosts]
    .sort((a, b) => {
      const slugA = getPostSlug(a.id, a.filePath).replace(/^\/+|\/+$/g, "");
      const slugB = getPostSlug(b.id, b.filePath).replace(/^\/+|\/+$/g, "");
      return (scores.get(slugB) ?? 0) - (scores.get(slugA) ?? 0);
    })
    .slice(0, limit);
}
