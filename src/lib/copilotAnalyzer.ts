import { Post, AISummary } from './types';
import { analyzePostsWithCopilot } from './aiAnalyzer';
import { runCopilotPrompt, extractJson } from './copilotClient';

// Server-only: real LLM analysis via the GitHub Copilot SDK.
// Falls back to the deterministic pattern-based analyzer on any failure.

const ANALYSIS_TIMEOUT_MS = 60_000;

function buildPrompt(posts: Post[]): string {
  const postsText = posts
    .map((p, i) => {
      const comments =
        p.comments && p.comments.length > 0
          ? p.comments.map(c => `  - ${c.author}: ${c.content}`).join('\n')
          : '  (댓글 없음)';
      return `[게시글 ${i + 1}] (${p.boardName ?? p.community})
제목: ${p.title}
본문: ${p.content}
댓글:
${comments}`;
    })
    .join('\n\n');

  return `당신은 한국/해외 커뮤니티(디시인사이드·클리앙·Naver·Reddit) 후기 분석 전문가입니다.
아래 게시글과 댓글을 분석해 광고/바이럴을 걸러내고 실제 여론을 요약하세요.

${postsText}

다음 JSON 형식으로만 응답하세요. 코드블록이나 설명 없이 순수 JSON만 출력하세요:
{
  "keyPros": ["핵심 장점 (최대 3개, 한국어)"],
  "keyNegatives": ["핵심 단점 (최대 3개, 한국어)"],
  "sentimentScore": 0.0,
  "viralityScore": 0,
  "confidence": 0.0,
  "summary": "한 문장 요약 (한국어)"
}

- sentimentScore: -1(매우 부정) ~ 1(매우 긍정)
- viralityScore: 0 ~ 100 (높을수록 마케팅/바이럴 의심)
- confidence: 0 ~ 1 (분석 신뢰도)`;
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const v = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function toStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(x => String(x)).filter(Boolean).slice(0, 3);
}

function normalize(raw: unknown): AISummary {
  const o = (raw ?? {}) as Record<string, unknown>;
  const keyPros = toStringArray(o.keyPros);
  const keyNegatives = toStringArray(o.keyNegatives);
  return {
    keyPros: keyPros.length > 0 ? keyPros : ['특이사항 없음'],
    keyNegatives: keyNegatives.length > 0 ? keyNegatives : ['특이사항 없음'],
    sentimentScore: clamp(o.sentimentScore, -1, 1, 0),
    viralityScore: clamp(o.viralityScore, 0, 100, 0),
    confidence: clamp(o.confidence, 0, 1, 0.5),
    summary: typeof o.summary === 'string' && o.summary.trim()
      ? o.summary.trim()
      : 'LLM 요약을 생성하지 못했습니다.',
  };
}

/**
 * Analyze posts with the Copilot SDK (real LLM). Falls back to the
 * pattern-based analyzer if the SDK/CLI is unavailable or errors.
 */
export async function analyzePostsWithCopilotSDK(
  posts: Post[]
): Promise<AISummary> {
  if (posts.length === 0) return analyzePostsWithCopilot(posts);

  try {
    const content = await runCopilotPrompt(buildPrompt(posts), ANALYSIS_TIMEOUT_MS);
    return normalize(extractJson(content));
  } catch (error) {
    console.error('Copilot SDK analysis failed, using pattern fallback:', error);
    return analyzePostsWithCopilot(posts);
  }
}
