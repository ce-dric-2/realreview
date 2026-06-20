import { validateKeyword } from '@/lib/queryOptimizer';
import { identifyProduct } from '@/lib/productIdentifier';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface IdentifyRequestBody {
  keyword?: string;
}

export async function POST(request: Request): Promise<Response> {
  let body: IdentifyRequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const keyword = (body.keyword ?? '').trim();

  if (!validateKeyword(keyword)) {
    return Response.json(
      { error: '검색어는 2자 이상이어야 하며 특수 패턴을 포함할 수 없습니다.' },
      { status: 400 }
    );
  }

  const identification = await identifyProduct(keyword);
  return Response.json(identification);
}
