import { validateKeyword } from '@/lib/queryOptimizer';
import { answerQuestion, ChatContext } from '@/lib/chatAdvisor';
import { Post, AISummary, ChatMessage } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ChatRequestBody {
  keyword?: string;
  question?: string;
  summary?: AISummary;
  posts?: Post[];
  history?: ChatMessage[];
}

export async function POST(request: Request): Promise<Response> {
  let body: ChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const keyword = (body.keyword ?? '').trim();
  const question = (body.question ?? '').trim();

  if (!validateKeyword(keyword)) {
    return Response.json(
      { error: '유효한 검색어 컨텍스트가 필요합니다.' },
      { status: 400 }
    );
  }
  if (question.length < 2) {
    return Response.json(
      { error: '질문은 2자 이상이어야 합니다.' },
      { status: 400 }
    );
  }
  if (!body.summary || !Array.isArray(body.posts) || body.posts.length === 0) {
    return Response.json(
      { error: '먼저 검색을 실행한 뒤 질문해 주세요.' },
      { status: 400 }
    );
  }

  const context: ChatContext = {
    keyword,
    summary: body.summary,
    posts: body.posts,
  };

  try {
    const answer = await answerQuestion(context, question, body.history ?? []);
    return Response.json({ answer });
  } catch (error) {
    console.error('Chat answer failed:', error);
    return Response.json(
      { error: 'AI 응답 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 502 }
    );
  }
}
