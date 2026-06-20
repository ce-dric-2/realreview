import { describe, test, expect } from 'vitest';
import { optimizeSearchQuery, validateKeyword } from '@/lib/queryOptimizer';
import { generateMockPosts } from '@/lib/mockDataGenerator';
import { analyzePostsWithCopilot } from '@/lib/aiAnalyzer';
import { searchCommunities } from '@/lib/communityFetcher';

describe('RealReview PoC E2E Flow', () => {
  describe('Query Optimization', () => {
    test('should convert single keyword to optimized queries', () => {
      const keyword = 'iPhone 15 Pro';
      const optimized = optimizeSearchQuery(keyword);

      expect(optimized.base).toBe('iPhone 15 Pro');
      expect(optimized.dcinside.length).toBeGreaterThan(0);
      expect(optimized.alternative.length).toBeGreaterThan(0);
      expect(optimized.dcinside[0]).toContain('내돈내산');
    });

    test('should validate keywords correctly', () => {
      expect(validateKeyword('iPhone 15')).toBe(true);
      expect(validateKeyword('a')).toBe(false);
      expect(validateKeyword('javascript:alert(1)')).toBe(false);
      expect(validateKeyword('<img src=x>')).toBe(false);
    });
  });

  describe('Mock Data Generation', () => {
    test('should generate realistic mock posts', () => {
      const posts = generateMockPosts({
        keyword: 'wireless headphone',
        count: 3,
        communities: ['dcinside'],
      });

      expect(posts.length).toBe(3);
      posts.forEach(post => {
        expect(post.id).toBeDefined();
        expect(post.title).toContain('wireless headphone');
        expect(post.content).toBeTruthy();
        expect(post.author).toBeDefined();
        expect(post.community).toBe('dcinside');
        expect(post.comments).toBeDefined();
        expect(post.comments!.length).toBeGreaterThan(0);
      });
    });
  });

  describe('AI Analysis', () => {
    test('should analyze posts and generate summary', async () => {
      const posts = generateMockPosts({
        keyword: 'test product',
        count: 5,
      });

      const summary = await analyzePostsWithCopilot(posts);

      expect(summary.keyPros).toBeDefined();
      expect(summary.keyNegatives).toBeDefined();
      expect(summary.sentimentScore).toBeGreaterThanOrEqual(-1);
      expect(summary.sentimentScore).toBeLessThanOrEqual(1);
      expect(summary.viralityScore).toBeGreaterThanOrEqual(0);
      expect(summary.viralityScore).toBeLessThanOrEqual(100);
      expect(summary.confidence).toBeGreaterThan(0);
      expect(summary.summary).toBeTruthy();
    });
  });

  describe('Search and Fetch', () => {
    test('should search communities and return posts', async () => {
      const keyword = 'test product';
      const communities = ['dcinside'];

      const posts = await searchCommunities(
        optimizeSearchQuery(keyword),
        communities
      );

      expect(posts).toBeDefined();
      expect(Array.isArray(posts)).toBe(true);
      if (posts.length > 0) {
        expect(posts[0].title).toBeDefined();
        expect(posts[0].content).toBeDefined();
      }
    });
  });

  describe('End-to-End Flow', () => {
    test('should complete full search-analyze-summarize flow', async () => {
      const keyword = 'wireless headphone';
      const communities = ['dcinside'];

      // Step 1: Validate
      expect(validateKeyword(keyword)).toBe(true);

      // Step 2: Optimize query
      const optimized = optimizeSearchQuery(keyword);
      expect(optimized.base).toBe(keyword);

      // Step 3: Search communities
      const posts = await searchCommunities(optimized, communities);
      expect(posts.length).toBeGreaterThan(0);

      // Step 4: Analyze with Copilot
      const summary = await analyzePostsWithCopilot(posts);
      expect(summary.summary).toBeTruthy();
      expect(summary.confidence).toBeGreaterThan(0);

      // Step 5: Verify completeness
      expect(posts.some(p => p.comments && p.comments.length > 0)).toBe(true);
    });
  });

  describe('Performance Requirements', () => {
    test('should complete analysis within 3 seconds', async () => {
      const startTime = performance.now();

      const posts = generateMockPosts({
        keyword: 'performance test',
        count: 5,
      });
      const summary = await analyzePostsWithCopilot(posts);

      const endTime = performance.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(3000);
      expect(summary).toBeDefined();
    });
  });
});
