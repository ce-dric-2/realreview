import { Post, SourceStatus } from './types';
import { fetchDcinsideReal } from './dcinsideFetcher';
import { fetchClienReal } from './clienFetcher';

// Result shape every community fetcher returns. `ok` reflects whether the
// source was successfully reached/attempted (false → skipped or errored);
// `note` carries a short human-readable status for the UI.
export interface CommunityFetchResult {
  posts: Post[];
  ok: boolean;
  note?: string;
}

export const COMMUNITY_META: Record<
  string,
  { label: string; icon: string }
> = {
  dcinside: { label: 'DC Inside', icon: '💬' },
  clien: { label: '클리앙', icon: '🟩' },
};

type Fetcher = (keyword: string) => Promise<CommunityFetchResult>;

const FETCHERS: Record<string, Fetcher> = {
  dcinside: async keyword => {
    const posts = await fetchDcinsideReal(keyword);
    return { posts, ok: true, note: posts.length ? undefined : '검색 결과 없음' };
  },
  clien: keyword => fetchClienReal(keyword),
};

export interface CollectOutput {
  posts: Post[];
  sources: SourceStatus[];
}

/**
 * Collect reviews from every selected community in parallel.
 * Each source degrades independently — one failure never blocks the others.
 */
export async function collectFromCommunities(
  keyword: string,
  communities: string[]
): Promise<CollectOutput> {
  const selected = communities.filter(c => c in FETCHERS);
  if (selected.length === 0) selected.push('dcinside');

  const settled = await Promise.allSettled(
    selected.map(c => FETCHERS[c](keyword))
  );

  const posts: Post[] = [];
  const sources: SourceStatus[] = [];

  settled.forEach((res, i) => {
    const community = selected[i];
    const meta = COMMUNITY_META[community];
    const label = meta?.label ?? community;

    if (res.status === 'fulfilled') {
      posts.push(...res.value.posts);
      sources.push({
        community,
        label,
        count: res.value.posts.length,
        ok: res.value.ok,
        note: res.value.note,
      });
    } else {
      console.error(`${community} fetch rejected:`, res.reason);
      sources.push({ community, label, count: 0, ok: false, note: '수집 오류' });
    }
  });

  return { posts, sources };
}
