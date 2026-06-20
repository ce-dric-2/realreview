'use client';

import { useState, useRef, useEffect } from 'react';
import SearchBar from '@/components/SearchBar';
import SearchResults from '@/components/SearchResults';
import CommunityFilter from '@/components/CommunityFilter';
import ProductConfirm from '@/components/ProductConfirm';
import ChatPanel from '@/components/ChatPanel';
import SearchProgress from '@/components/SearchProgress';
import AuroraHero from '@/components/AuroraHero';
import { SearchResult, ProductIdentification, SourceStatus } from '@/lib/types';

export default function Home() {
  const [results, setResults] = useState<SearchResult | null>(null);
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [error, setError] = useState('');
  const [collectFailed, setCollectFailed] = useState(false);
  const [wasCached, setWasCached] = useState(false);
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [identification, setIdentification] =
    useState<ProductIdentification | null>(null);
  const [pendingKeyword, setPendingKeyword] = useState('');
  const [selectedCommunities, setSelectedCommunities] = useState([
    'dcinside',
    'clien',
  ]);

  // Anchor below the search card. We scroll here whenever a new stage becomes
  // visible (product confirm, loading progress, or results) so the user doesn't
  // have to manually scroll down to follow what's happening.
  const resultsAnchorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isLoading || isIdentifying || identification || results || collectFailed) {
      resultsAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [isLoading, isIdentifying, identification, results, collectFailed]);

  // Step 1: identify the product (and its variants) before searching.
  const handleIdentify = async (keyword: string) => {
    setError('');
    setResults(null);
    setIdentification(null);
    setCollectFailed(false);
    setIsIdentifying(true);
    setPendingKeyword(keyword);

    try {
      const res = await fetch('/api/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || '제품 식별에 실패했습니다.');

      const ident = data as ProductIdentification;
      // Only one candidate and it's a recognized product → search directly.
      if (ident.variants.length <= 1) {
        await runSearch(ident.variants[0] ?? keyword);
      } else {
        setIdentification(ident);
      }
    } catch (err) {
      // If identification fails, don't block the user — search as typed.
      console.error(err);
      await runSearch(keyword);
    } finally {
      setIsIdentifying(false);
    }
  };

  // Step 2: search community reviews for the confirmed product name.
  const runSearch = async (keyword: string) => {
    setIdentification(null);
    setError('');
    setCollectFailed(false);
    setWasCached(false);
    setSources([]);
    setIsLoading(true);
    setResults(null);
    setSearchedKeyword(keyword);

    // Keep the progress animation visible for at least this long, so cache
    // hits (which return in ~20ms) don't make the loader flash invisibly.
    const MIN_LOADING_MS = 1200;
    const startedAt = Date.now();

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword,
          communities: selectedCommunities,
        }),
      });

      const data = await res.json();

      // Collection failed (502 + collectFailed): show a retry, not an error.
      if (res.status === 502 && data?.collectFailed) {
        setCollectFailed(true);
        setSources(Array.isArray(data?.sources) ? data.sources : []);
        setResults(null);
        return;
      }

      if (!res.ok) {
        throw new Error(data?.error || '검색에 실패했습니다.');
      }

      const elapsed = Date.now() - startedAt;
      if (elapsed < MIN_LOADING_MS) {
        await new Promise(r => setTimeout(r, MIN_LOADING_MS - elapsed));
      }

      setWasCached(Boolean(data?.cached));
      setSources(
        Array.isArray((data as SearchResult)?.sources)
          ? (data as SearchResult).sources!
          : []
      );
      setResults(data as SearchResult);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'An error occurred';
      setError(errorMsg);
      setResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleCommunity = (community: string) => {
    setSelectedCommunities(prev =>
      prev.includes(community)
        ? prev.filter(c => c !== community)
        : [...prev, community]
    );
  };

  // Per-community collection status (counts + skipped/error notes).
  const renderSources = () => {
    if (sources.length === 0) return null;
    return (
      <div className="mb-4 flex flex-wrap gap-2">
        {sources.map(s => (
          <span
            key={s.community}
            title={s.note ?? ''}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
              s.count > 0
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : s.ok
                  ? 'border-neutral-200 bg-neutral-50 text-neutral-500'
                  : 'border-neutral-300 bg-white text-neutral-600'
            }`}
          >
            <strong>{s.label}</strong>
            {s.count > 0 ? `${s.count}건` : s.note ?? '0건'}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <AuroraHero />

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Search Section */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 mb-8">
          <SearchBar
            onSearch={handleIdentify}
            isLoading={isIdentifying || isLoading}
          />
          <div className="mt-6 pt-6 border-t border-neutral-200">
            <CommunityFilter
              selectedCommunities={selectedCommunities}
              onToggle={handleToggleCommunity}
            />
          </div>
        </div>

        {/* Scroll target: search jumps the viewport here so results/progress
            are immediately in view. */}
        <div ref={resultsAnchorRef} className="scroll-mt-4" />

        {/* Identifying state */}
        {isIdentifying && !isLoading && (
          <div className="text-center py-8 text-neutral-600">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-neutral-900" />
            <p className="mt-2 text-sm">제품을 확인하는 중...</p>
          </div>
        )}

        {/* Product confirmation step */}
        {identification && !isLoading && (
          <ProductConfirm
            keyword={pendingKeyword}
            identification={identification}
            onConfirm={runSearch}
            onCancel={() => setIdentification(null)}
          />
        )}

        {/* Search in progress (collection + AI analysis, ~20-30s) */}
        {isLoading && <SearchProgress />}

        {/* Results Section */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-800">
              <strong>Error:</strong> {error}
            </p>
          </div>
        )}

        {/* Collection failed — show a retry instead of mock data */}
        {collectFailed && !isLoading && (
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-8 mb-8 text-center">
            <div className="text-4xl mb-3">😕</div>
            <p className="text-neutral-900 font-medium">
              “{searchedKeyword}” 후기를 수집하지 못했습니다.
            </p>
            <p className="text-neutral-500 text-sm mt-1">
              일시적인 접속 차단이나 검색 결과 없음일 수 있어요. 잠시 후 다시 시도해 주세요.
            </p>
            {sources.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {sources.map(s => (
                  <span
                    key={s.community}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs text-neutral-600"
                  >
                    <strong>{s.label}</strong>
                    {s.note ?? `${s.count}건`}
                  </span>
                ))}
              </div>
            )}
            <button
              onClick={() => runSearch(searchedKeyword)}
              disabled={isLoading}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-white bg-neutral-900 hover:bg-black disabled:opacity-50 px-5 py-2.5 rounded-full transition-colors"
            >
              <span aria-hidden>↻</span>
              다시 검색
            </button>
          </div>
        )}

        {results && (
          <>
            {renderSources()}
            {wasCached && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 border border-neutral-200 px-3 py-1 text-xs text-neutral-600">
                <span aria-hidden>⚡</span>
                캐시된 결과 (이전 검색을 재사용해 빠르게 표시했어요)
              </div>
            )}
            <SearchResults
              posts={results.posts}
              summary={results.summary}
              isLoading={isLoading}
            />
            <ChatPanel keyword={searchedKeyword} result={results} />
          </>
        )}

        {!results &&
          !error &&
          !collectFailed &&
          !isLoading &&
          !isIdentifying &&
          !identification && (
          <div className="text-center py-16 text-neutral-500">
            <p className="text-lg">
              검색어를 입력하여 실제 사용자 후기를 찾아보세요.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

