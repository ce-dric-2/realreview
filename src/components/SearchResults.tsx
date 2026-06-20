import React, { useMemo, useState } from 'react';
import { Post, AISummary } from '@/lib/types';

type SortKey = 'latest' | 'comments';

const COMMUNITY_BADGE: Record<string, { label: string; cls: string }> = {
  dcinside: { label: 'DC', cls: 'bg-neutral-900 text-white' },
  clien: { label: '클리앙', cls: 'bg-neutral-200 text-neutral-800' },
};

interface SearchResultsProps {
  posts: Post[];
  summary: AISummary;
  isLoading: boolean;
  error?: string;
}

export default function SearchResults({
  posts,
  summary,
  isLoading,
  error,
}: SearchResultsProps) {
  const [sortKey, setSortKey] = useState<SortKey>('latest');

  const sortedPosts = useMemo(() => {
    const copy = [...posts];
    if (sortKey === 'comments') {
      copy.sort((a, b) => (b.comments?.length ?? 0) - (a.comments?.length ?? 0));
    } else {
      copy.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    }
    return copy;
  }, [posts, sortKey]);

  if (error) {
    return (
      <div className="w-full bg-red-50 p-4 rounded-lg border border-red-200">
        <p className="text-red-800">
          <strong>Error:</strong> {error}
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="w-full text-center py-8">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900" />
        <p className="mt-2 text-neutral-600">Analyzing posts...</p>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="w-full text-center py-8 text-neutral-500">
        No results found. Try a different search term.
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* AI Summary Widget */}
      <div className="bg-neutral-50 p-6 rounded-xl border border-neutral-200">
        <h2 className="font-rounded text-xl font-semibold mb-4 text-neutral-900">
          Copilot AI Analysis
        </h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold text-neutral-900">👍 좋은 점</h3>
            <p className="text-sm text-neutral-700">
              {summary.keyPros.join(', ') || 'No positive aspects found'}
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900">👎 아쉬운 점</h3>
            <p className="text-sm text-neutral-700">
              {summary.keyNegatives.join(', ') || 'No negative aspects found'}
            </p>
          </div>
          <div className="flex gap-4">
            <div>
              <span className="text-xs text-neutral-500">Sentiment</span>
              <p className="text-lg font-bold text-neutral-900">
                {((summary.sentimentScore + 1) / 2 * 100).toFixed(0)}%
              </p>
            </div>
            <div>
              <span className="text-xs text-neutral-500">Virality Score</span>
              <p className="text-lg font-bold text-neutral-900">
                {summary.viralityScore.toFixed(0)}/100
              </p>
            </div>
          </div>
          <p className="text-sm italic text-neutral-600">{summary.summary}</p>
        </div>
      </div>

      {/* Posts List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-rounded text-xl font-semibold text-neutral-900">
            수집된 게시글 <span className="text-neutral-400 text-base">({posts.length})</span>
          </h2>
          <div className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 p-0.5 text-sm">
            <button
              onClick={() => setSortKey('latest')}
              className={`px-3 py-1.5 rounded-full font-medium transition-colors ${
                sortKey === 'latest'
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              최신순
            </button>
            <button
              onClick={() => setSortKey('comments')}
              className={`px-3 py-1.5 rounded-full font-medium transition-colors ${
                sortKey === 'comments'
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              댓글 많은순
            </button>
          </div>
        </div>
        {sortedPosts.map(post => (
          <div
            key={post.id}
            className="border border-neutral-200 rounded-xl p-4 hover:border-neutral-400 transition-colors"
          >
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-neutral-900">
                  {post.title}
                </h3>
                <p className="text-sm text-neutral-600 mt-1">
                  by <strong>{post.author}</strong> •{' '}
                  {new Date(post.date).toLocaleDateString()} •{' '}
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      COMMUNITY_BADGE[post.community]?.cls ??
                      'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {COMMUNITY_BADGE[post.community]?.label ?? post.community}
                  </span>{' '}
                  <span className="inline-block bg-neutral-100 px-2 py-1 rounded text-xs">
                    {post.boardName ?? post.community}
                  </span>
                </p>
              </div>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 text-sm font-medium text-neutral-700 border border-neutral-300 bg-white hover:border-neutral-900 hover:bg-neutral-900 hover:text-white px-3 py-1.5 rounded-full transition-colors"
              >
                원문 보기
                <span aria-hidden>↗</span>
              </a>
            </div>
            <p className="text-neutral-700 mt-2 line-clamp-3">{post.content}</p>
            {post.comments && post.comments.length > 0 && (
              <div className="mt-3 border-t border-neutral-100 pt-3">
                <p className="text-xs font-semibold text-neutral-500 mb-2">
                  💬 댓글 {post.comments.length}개
                </p>
                <ul className="space-y-2">
                  {post.comments.map(comment => (
                    <li
                      key={comment.id}
                      className="text-sm bg-neutral-50 rounded-md px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-neutral-700">
                          {comment.author}
                        </span>
                        <span className="text-xs text-neutral-400">
                          {new Date(comment.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-neutral-600 mt-0.5">{comment.content}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
