import { Post } from './types';

// Shared pattern-based analysis helpers.
// These power the placeholder (non-LLM) analysis until the Copilot SDK
// integration described in LLM_INTEGRATION_GUIDE.md is wired in.

export function collectText(posts: Post[]): string {
  return posts
    .map(
      p =>
        `${p.title} ${p.content} ${p.comments?.map(c => c.content).join(' ') ?? ''}`
    )
    .join(' ');
}

export function extractKeywords(
  text: string,
  sentiment: 'positive' | 'negative'
): string[] {
  const positiveKeywords = [
    '좋음', '최고', '추천', '만족', '우수',
    '완벽', '훌륭', '멋짐', '탁월',
    'good', 'excellent', 'great', 'amazing', 'love', 'best',
  ];

  const negativeKeywords = [
    '나쁨', '문제', '불량', '실망', '최악',
    '거르기', '별로', '손해', '후회',
    'bad', 'issue', 'poor', 'disappointing', 'hate', 'worst',
  ];

  const keywords = sentiment === 'positive' ? positiveKeywords : negativeKeywords;
  const lowered = text.toLowerCase();
  const found = keywords.filter(kw => lowered.includes(kw.toLowerCase()));

  return [...new Set(found)].slice(0, 3);
}

export function calculateSentiment(text: string): number {
  const normalizedText = text.toLowerCase();

  const positivePatterns = [
    /좋|우수|추천|만족|완벽|훌륭|멋|탁월/g,
    /good|excellent|great|amazing|love|best/gi,
  ];

  const negativePatterns = [
    /나쁨|문제|불량|실망|최악|거르기|별로|손해|후회/g,
    /bad|issue|poor|disappointing|hate|worst/gi,
  ];

  const positiveCount = positivePatterns.reduce(
    (count, pattern) => count + (normalizedText.match(pattern)?.length || 0),
    0
  );

  const negativeCount = negativePatterns.reduce(
    (count, pattern) => count + (normalizedText.match(pattern)?.length || 0),
    0
  );

  const total = positiveCount + negativeCount;
  if (total === 0) return 0.1; // Neutral with slight positive bias

  return (positiveCount - negativeCount) / total;
}

export function calculateVirality(posts: Post[]): number {
  // 바이럴의 특징:
  // 1. 높은 감정적 반응 (마케팅 언어)
  // 2. 극단적 표현 (긍정/부정 모두)
  // 3. 시간대 분산 (빠른 확산)
  // 4. 사용자 다양성 (많은 사람의 관심)
  let viralityScore = 0;

  viralityScore += detectMarketingBuzz(posts) * 30;
  viralityScore += detectExtremeEmotion(posts) * 25;
  viralityScore += analyzeTimeDispersion(posts) * 25;
  viralityScore += analyzeUserDiversity(posts) * 20;

  return Math.min(100, viralityScore);
}

function detectMarketingBuzz(posts: Post[]): number {
  const marketingPatterns = [
    /추천|구매하세요|지금 구매|한정|할인|이벤트|무료|특가|최저가|증정/gi,
    /꼭 사야|반드시 사|필수|필수 구매|필수 아이템/gi,
    /광고|프로모션|스폰서|제휴|협력/gi,
  ];

  const allText = collectText(posts);
  let marketingSignals = 0;
  marketingPatterns.forEach(pattern => {
    const matches = allText.match(pattern);
    if (matches) marketingSignals += matches.length;
  });

  const wordCount = allText.split(/\s+/).length;
  return Math.min(1, marketingSignals / (wordCount * 0.1));
}

function detectExtremeEmotion(posts: Post[]): number {
  const extremePatterns = [
    /최고|최악|미친|대박|개쩐다|ㅋㅋㅋ+|!!!+/gi,
    /절대|무조건|100배|평생|인생/gi,
    /후회|실망|화남|짜증|싸움/gi,
  ];

  const allText = collectText(posts);
  let extremeCount = 0;
  extremePatterns.forEach(pattern => {
    const matches = allText.match(pattern);
    if (matches) extremeCount += matches.length;
  });

  const wordCount = allText.split(/\s+/).length;
  return Math.min(1, extremeCount / (wordCount * 0.15));
}

function analyzeTimeDispersion(posts: Post[]): number {
  const now = new Date().getTime();
  const timeSlots = new Map<number, number>();

  posts.forEach(post => {
    post.comments?.forEach(comment => {
      const hourAgo = Math.floor(
        (now - new Date(comment.date).getTime()) / (60 * 60 * 1000)
      );
      const slot = Math.floor(hourAgo / 6); // 6시간 단위
      timeSlots.set(slot, (timeSlots.get(slot) || 0) + 1);
    });
  });

  if (timeSlots.size === 0) return 0;

  const maxSlot = Math.max(...Array.from(timeSlots.keys()));
  return Math.min(1, timeSlots.size / (maxSlot + 1));
}

function analyzeUserDiversity(posts: Post[]): number {
  const userSet = new Set<string>();
  let totalComments = 0;

  posts.forEach(post => {
    post.comments?.forEach(comment => {
      totalComments++;
      userSet.add(comment.author);
    });
  });

  if (totalComments === 0) return 0;

  // 높은 다양성(0.8~1.0): 진정한 관심 + 바이럴 가능성
  // 낮은 다양성(< 0.3): 같은 사용자 반복, 봇 의심
  return userSet.size / totalComments;
}
