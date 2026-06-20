import { ProductIdentification } from './types';
import { runCopilotPrompt, extractJson } from './copilotClient';

// Server-only: identify what the user typed (a product, company, restaurant,
// place, service, person, work, ...) and, when it helps, enumerate candidate
// refinements so the user can confirm the exact target before searching reviews.

const IDENTIFY_TIMEOUT_MS = 45_000;

// Model used for disambiguation. Overridable via env. A versatile mid-tier
// model balances speed/cost against opus while keeping variant accuracy high.
const IDENTIFY_MODEL = process.env.IDENTIFY_MODEL || 'claude-sonnet-4.6';

function buildPrompt(keyword: string): string {
  return `당신은 검색 대상 식별 전문가입니다.
사용자가 입력한 값이 무엇인지 판단하세요. 후기/리뷰 검색의 대상은
제품, 회사/브랜드, 식당/가게, 장소, 서비스, 인물, 작품 등 무엇이든 될 수 있습니다.
그리고 후기를 검색할 때 구분이 필요한 세부 후보(variants)를 나열하세요.

입력값: "${keyword}"

규칙:
- entityType: "제품", "회사", "식당", "장소", "서비스", "인물", "작품", "기타" 중 가장 알맞은 것.
- variants(후보): 같은 이름으로 혼동되거나 세부 구분이 의미 있는 "실제로 존재하는" 대상만 (최대 6개).
  - 제품: 세부 모델. 예) "아이폰 16" -> ["아이폰 16","아이폰 16 플러스","아이폰 16 프로","아이폰 16 프로 맥스"]
  - 동음이의어/모호한 이름: 후보들을 나열. 예) "쏘나타"(자동차) vs 동명 식당 등.
  - 식당/가게/장소: 지점 정보(지역)가 없으면 "추정 지점을 지어내지 말고" variants=[입력값]으로 두고, note에 "지역명을 함께 입력하면 정확합니다"처럼 안내.
  - 회사/인물/작품: 대개 입력값 그 자체. 진짜 혼동되는 동명이 있을 때만 후보 추가.
- 구분이 필요 없으면 variants=[입력값] 한 개만.
- 존재하지 않거나 식별 불가하면 isRecognized=false, variants=[입력값].
- canonicalName: 가장 표준적인 명칭.
- 사실이 아닌 후보를 절대 지어내지 마세요.

다음 JSON 형식으로만 응답하세요. 코드블록/설명 없이 순수 JSON만:
{
  "isRecognized": true,
  "entityType": "제품",
  "canonicalName": "아이폰 16",
  "category": "스마트폰",
  "variants": ["아이폰 16", "아이폰 16 프로"],
  "note": "변형이 여러 개이니 정확한 모델을 선택하세요"
}`;
}

function toStringArray(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return [
    ...new Set(
      v.map(x => String(x).trim()).filter(Boolean)
    ),
  ].slice(0, max);
}

function normalize(raw: unknown, keyword: string): ProductIdentification {
  const o = (raw ?? {}) as Record<string, unknown>;
  let variants = toStringArray(o.variants, 6);
  if (variants.length === 0) variants = [keyword];

  const canonicalName =
    typeof o.canonicalName === 'string' && o.canonicalName.trim()
      ? o.canonicalName.trim()
      : keyword;

  return {
    isRecognized: o.isRecognized !== false,
    entityType: typeof o.entityType === 'string' ? o.entityType.trim() : '',
    canonicalName,
    category: typeof o.category === 'string' ? o.category.trim() : '',
    variants,
    note: typeof o.note === 'string' ? o.note.trim() : '',
  };
}

// Used when the LLM/CLI is unavailable: skip disambiguation, search as typed.
function fallback(keyword: string): ProductIdentification {
  return {
    isRecognized: true,
    entityType: '',
    canonicalName: keyword,
    category: '',
    variants: [keyword],
    note: '',
  };
}

export async function identifyProduct(
  keyword: string
): Promise<ProductIdentification> {
  const trimmed = keyword.trim();
  if (!trimmed) return fallback(keyword);

  try {
    const content = await runCopilotPrompt(buildPrompt(trimmed), IDENTIFY_TIMEOUT_MS, IDENTIFY_MODEL);
    return normalize(extractJson(content), trimmed);
  } catch (error) {
    console.error('Entity identification failed, skipping disambiguation:', error);
    return fallback(trimmed);
  }
}
