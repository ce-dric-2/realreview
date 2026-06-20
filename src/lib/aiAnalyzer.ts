import { Post, AISummary } from './types';
import {
  collectText,
  extractKeywords,
  calculateSentiment,
  calculateVirality,
} from './analysisHelpers';

// Placeholder AI analysis (pattern-based) standing in for the Copilot SDK.
// Real LLM integration is documented in LLM_INTEGRATION_GUIDE.md.
export async function analyzePostsWithCopilot(
  posts: Post[]
): Promise<AISummary> {
  try {
    const allText = collectText(posts);

    const keyPros = extractKeywords(allText, 'positive');
    const keyNegatives = extractKeywords(allText, 'negative');
    const sentimentScore = calculateSentiment(allText);
    const viralityScore = calculateVirality(posts);

    const prosPercent = Math.round(((sentimentScore + 1) / 2) * 100);
    const negsPercent = 100 - prosPercent;
    const commentCount = posts.reduce(
      (sum, p) => sum + (p.comments?.length || 0),
      0
    );

    return {
      keyPros: keyPros.length > 0 ? keyPros : ['General satisfaction', 'Good value'],
      keyNegatives: keyNegatives.length > 0 ? keyNegatives : ['Minor concerns'],
      sentimentScore,
      viralityScore,
      confidence: 0.78,
      summary: `Based on ${posts.length} posts and ${commentCount} comments: Positive ${prosPercent}% / Negative ${negsPercent}%. Virality score: ${viralityScore.toFixed(0)}/100.`,
    };
  } catch (error) {
    console.error('Error analyzing posts:', error);
    return {
      keyPros: [],
      keyNegatives: [],
      sentimentScore: 0,
      viralityScore: 0,
      confidence: 0,
      summary: 'Analysis failed',
    };
  }
}
