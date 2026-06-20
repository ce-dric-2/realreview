import { Post, AISummary, ChatMessage } from './types';
import { runCopilotPrompt } from './copilotClient';

// Server-only: conversational follow-up Q&A grounded on the collected reviews.
// Lets users ask things like "배터리는 어때?" / "발열 불만 있어?" and get an
// answer based strictly on the scraped posts/comments — not the model's prior
// knowledge — so the assistant stays a "real review" advisor.

const CHAT_TIMEOUT_MS = 60_000;
const MAX_HISTORY = 6;

export interface ChatContext {
  keyword: string;
  summary: AISummary;
  posts: Post[];
}

function buildPostsBlock(posts: Post[]): string {
  return posts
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
}

function buildHistoryBlock(history: ChatMessage[]): string {
  if (!history || history.length === 0) return '(없음)';
  return history
    .slice(-MAX_HISTORY)
    .map(m => `${m.role === 'user' ? '사용자' : '어시스턴트'}: ${m.content}`)
    .join('\n');
}

function buildPrompt(
  context: ChatContext,
  question: string,
  history: ChatMessage[]
): string {
  const { keyword, summary, posts } = context;
  return `당신은 "${keyword}"에 대한 커뮤니티(디시인사이드) 실제 후기 분석 어시스턴트입니다.
아래 수집된 게시글/댓글과 요약만을 근거로 사용자의 질문에 답하세요.

규칙:
- 반드시 아래 제공된 후기 내용에 근거해서만 답하세요. 제공되지 않은 사실을 지어내지 마세요.
- 후기에서 근거를 찾을 수 없으면 "수집된 후기에는 관련 언급이 없습니다"라고 솔직히 말하세요.
- 광고/바이럴로 의심되는 내용은 신뢰하지 말고, 실제 사용자 여론 위주로 답하세요.
- 한국어로, 2~4문장으로 간결하게 답하세요. 가능하면 근거가 된 의견을 짧게 인용하세요.

[기존 분석 요약]
- 핵심 장점: ${summary.keyPros.join(', ')}
- 핵심 단점: ${summary.keyNegatives.join(', ')}
- 감성 점수(-1~1): ${summary.sentimentScore}
- 바이럴 의심도(0~100): ${summary.viralityScore}
- 한줄 요약: ${summary.summary}

[수집된 후기]
${buildPostsBlock(posts)}

[이전 대화]
${buildHistoryBlock(history)}

[사용자 질문]
${question}

위 후기를 근거로 한국어 답변만 출력하세요 (JSON/코드블록 없이 순수 텍스트):`;
}

/**
 * Answer a follow-up question grounded on the collected reviews.
 * Throws if the SDK/CLI is unavailable so the caller can surface an error.
 */
export async function answerQuestion(
  context: ChatContext,
  question: string,
  history: ChatMessage[] = []
): Promise<string> {
  const prompt = buildPrompt(context, question, history);
  const content = await runCopilotPrompt(prompt, CHAT_TIMEOUT_MS);
  return content.trim();
}
