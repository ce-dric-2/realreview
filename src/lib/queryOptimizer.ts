// Query optimization - convert single keyword to multiple targeted queries
export interface OptimizedQuery {
  base: string;
  dcinside: string[];
  alternative: string[];
}

export function optimizeSearchQuery(keyword: string): OptimizedQuery {
  const base = keyword.trim();
  const dcinside = [
    `"${base}" 내돈내산 site:dcinside.com`,
    `"${base}" 후기 site:dcinside.com`,
    `"${base}" 디시 평가`,
    `"${base}" 사용기 -광고`,
  ];

  const alternative = [
    `"${base}" 실사용자 후기`,
    `"${base}" 장단점 커뮤니티`,
    `"${base}" 리뷰 -광고 -바이럴`,
  ];

  return { base, dcinside, alternative };
}

export function validateKeyword(keyword: string): boolean {
  if (!keyword || keyword.trim().length < 2) {
    return false;
  }
  // Filter out potentially harmful queries
  const blockedPatterns = [
    /^(?:javascript|sql|script):/i,
    /[<>]/,
  ];
  return !blockedPatterns.some(pattern => pattern.test(keyword));
}
