import { optimizeSearchQuery, validateKeyword } from '@/lib/queryOptimizer';
import { collectFromCommunities } from '@/lib/communitySources';
import { analyzePostsWithCopilotSDK } from '@/lib/copilotAnalyzer';
import { SearchResult } from '@/lib/types';
import { makeCacheKey, getCached, setCached } from '@/lib/cache';
import { apiLimiter } from '@/lib/rateLimiter';
import { trackEvent, trackMetric, trackException } from '@/lib/monitoring';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SearchResponse = SearchResult & { cached: boolean };

interface SearchRequestBody {
  keyword?: string;
  communities?: string[];
}

/**
 * Extract client IP from request
 * Respects X-Forwarded-For (reverse proxy), falls back to connection IP
 */
function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  // Fallback: try socket address
  const xRealIp = request.headers.get('x-real-ip');
  if (xRealIp) {
    return xRealIp;
  }
  return 'unknown';
}

export async function POST(request: Request): Promise<Response> {
  // Rate limiting by client IP
  const clientIp = getClientIp(request);
  const rateLimitResult = apiLimiter.check(clientIp);

  const headers = {
    'X-RateLimit-Limit': String(30),
    'X-RateLimit-Remaining': String(rateLimitResult.remaining),
    'X-RateLimit-Reset': String(Math.ceil(rateLimitResult.resetAt / 1000)),
  };

  if (!rateLimitResult.allowed) {
    return Response.json(
      {
        error: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        retryAfter: Math.ceil((rateLimitResult.resetAt - Date.now()) / 1000),
      },
      {
        status: 429,
        headers: {
          ...headers,
          'Retry-After': String(Math.ceil((rateLimitResult.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }
  let body: SearchRequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const keyword = (body.keyword ?? '').trim();
  const communities = body.communities ?? ['dcinside'];

  if (!validateKeyword(keyword)) {
    return Response.json(
      { error: '검색어는 2자 이상이어야 하며 특수 패턴을 포함할 수 없습니다.' },
      { status: 400 }
    );
  }

  // Repeated searches reuse the cached result to skip scraping + LLM.
  const cacheKey = makeCacheKey('search', keyword, communities);
  const cachedResult = await getCached<SearchResponse>(cacheKey);
  if (cachedResult) {
   trackEvent('search_cache_hit', { keyword, communities: communities.join(',') });
   trackMetric('search_cache_hit', 1);
   return Response.json({ ...cachedResult, cached: true }, { headers });
  }

  trackEvent('search_started', { keyword, communities: communities.join(',') });
  const startTime = Date.now();

  const optimized = optimizeSearchQuery(keyword);

  // Collect from every selected community in parallel (each degrades alone).
  const { posts, sources } = await collectFromCommunities(
    optimized.base,
    communities
  );

  // Every source failed or returned nothing (blocked/CAPTCHA/no results).
  // Surface a clear failure so the client can prompt a retry — no mock data.
  if (posts.length === 0) {
    trackEvent('search_collection_failed', { keyword, communities: communities.join(',') });
    trackMetric('search_collection_failed', 1);
    return Response.json(
      {
        error: '후기를 수집하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        collectFailed: true,
        sources,
      },
      { status: 502, headers }
    );
  }

  const summary = await analyzePostsWithCopilotSDK(posts);

  const result: SearchResponse = {
    posts,
    summary,
    timestamp: new Date(),
    sources,
    cached: false,
  };

  await setCached(cacheKey, result);

  const duration = Date.now() - startTime;
  trackEvent('search_completed', {
    keyword,
    communities: communities.join(','),
    postCount: String(posts.length),
    duration: String(duration),
  });
  trackMetric('search_duration_ms', duration);
  trackMetric('search_post_count', posts.length);

  return Response.json(result, { headers });
}
