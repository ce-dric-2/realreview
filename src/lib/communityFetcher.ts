import axios from 'axios';
import { Post } from './types';
import { OptimizedQuery } from './queryOptimizer';
import { generateMockPosts } from './mockDataGenerator';

const API_CLIENT = axios.create({
  timeout: 10000,
});

export interface FetchOptions {
  retries?: number;
  timeout?: number;
}

// Simple retry logic for robustness
export async function fetchWithRetry<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const { retries = 3, timeout = 5000 } = options;
  let lastError: Error | null = null;

  for (let i = 0; i < retries; i++) {
    try {
      const response = await API_CLIENT.get<T>(url, { timeout });
      return response.data;
    } catch (error) {
      lastError =
        error instanceof Error ? error : new Error(String(error));
      // Exponential backoff
      const delay = Math.pow(2, i) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error('Failed to fetch after retries');
}

// DC Inside community fetcher
// Consumes the optimized/targeted query variations so each variation drives
// one collected post. In production each query would hit the search API/crawler.
export async function fetchDCInsidePosts(
  query: OptimizedQuery
): Promise<Post[]> {
  try {
    const targetedQueries =
      query.dcinside.length > 0 ? query.dcinside : [query.base];

    // For PoC, use mock data generator — one post per targeted query.
    // In production, integrate with actual DC Inside API or crawler.
    return generateMockPosts({
      keyword: query.base,
      count: targetedQueries.length,
      communities: ['dcinside'],
    });
  } catch (error) {
    console.error('Error fetching DC Inside posts:', error);
    return [];
  }
}

// Naver community fetcher (placeholder)
export async function fetchNaverCafePosts(): Promise<Post[]> {
  try {
    // Placeholder implementation
    return [];
  } catch (error) {
    console.error('Error fetching Naver Cafe posts:', error);
    return [];
  }
}

// Generic search function
export async function searchCommunities(
  query: OptimizedQuery,
  communities: string[]
): Promise<Post[]> {
  const results: Post[] = [];

  if (communities.includes('dcinside')) {
    const posts = await fetchDCInsidePosts(query);
    results.push(...posts);
  }

  if (communities.includes('naver')) {
    const posts = await fetchNaverCafePosts();
    results.push(...posts);
  }

  // Sort by date descending
  return results.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}
