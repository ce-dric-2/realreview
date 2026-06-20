# 🤖 Copilot SDK를 활용한 LLM 기반 분석

## 현재 상태

### ❌ 문제점
- 현재는 **패턴 매칭** 기반 분석
- 정규식으로 키워드 탐색
- 정확도 제한적

### ✅ 개선 방향
- **LLM 기반** 실제 자연어 이해
- Copilot SDK의 강력한 모델 활용
- 훨씬 정확한 감정 분석, 바이럴 감지

---

## 🔧 구현 계획

### 1단계: 환경 설정

```bash
# .env.local에 추가
NEXT_PUBLIC_COPILOT_API_KEY=your_api_key_here
COPILOT_MODEL=claude-opus  # Claude Opus (최고급 모델)
```

### 2단계: Copilot SDK 활용

#### 옵션 A: Copilot API 직접 호출
```typescript
import { CopilotClient } from '@github/copilot-sdk';

const client = new CopilotClient({
  token: process.env.NEXT_PUBLIC_COPILOT_API_KEY,
});

const response = await client.chat.completions.create({
  messages: [{
    role: 'user',
    content: buildAnalysisPrompt(posts)
  }],
  model: 'claude-opus'  // Claude Opus
});
```

#### 옵션 B: Azure OpenAI 연동
```typescript
import { OpenAIClient, AzureKeyCredential } from "@azure/openai";

const client = new OpenAIClient(
  process.env.AZURE_OPENAI_ENDPOINT,
  new AzureKeyCredential(process.env.AZURE_OPENAI_API_KEY)
);

const response = await client.getChatCompletions(
  process.env.AZURE_DEPLOYMENT_NAME,
  messages,
  { temperature: 0.7 }
);
```

---

## 📝 LLM 프롬프트 설계

### 분석 프롬프트 예시

```typescript
function buildAnalysisPrompt(posts: Post[]): string {
  const postsText = posts.map(p => 
    `Title: ${p.title}\nContent: ${p.content}\nComments: ${
      p.comments?.map(c => `${c.author}: ${c.content}`).join('\n')
    }`
  ).join('\n---\n');

  return `
당신은 제품 리뷰 분석 전문가입니다.

다음 게시글과 댓글들을 분석하고 JSON 형식으로 응답하세요:

${postsText}

분석 항목:
1. 긍정적 측면 (최대 3개)
2. 부정적 측면 (최대 3개)
3. 감정 점수 (-1 ~ 1, -1은 매우 부정적, 1은 매우 긍정적)
4. 바이럴 의심도 (0 ~ 100, 높을수록 마케팅 의심)
5. 신뢰도 (0 ~ 1)
6. 요약 (한 문장)

응답 형식:
{
  "pros": ["장점1", "장점2", "장점3"],
  "negatives": ["단점1", "단점2"],
  "sentimentScore": 0.5,
  "viralityScore": 35,
  "confidence": 0.85,
  "summary": "..."
}
`;
}
```

---

## 🎯 LLM 기반 분석의 장점

### 현재 (패턴 매칭)
```
입력: "꼭 사야 한다! 최고의 제품입니다!!"
처리: "꼭 사야", "최고" 키워드 감지
점수: 마케팅도 90점, 극단감정 95점 → 바이럴 85점

문제: 문맥 이해 부족
- "꼭 사야 할 이유를 모르겠어요" → 부정적인데 키워드 감지됨
```

### 개선 후 (LLM 기반)
```
입력: "꼭 사야 한다! 최고의 제품입니다!!"
처리: 
  1. 문맥 분석 → "강한 추천"
  2. 감정 인식 → "긍정적이지만 과장된 표현"
  3. 의도 파악 → "마케팅 가능성 높음"
  4. 신뢰도 평가 → "신뢰도 낮음"
점수: 바이럴 88점 (더 정확)

장점: 문맥 이해 가능
```

---

## 💡 구현 예시 (MVP 단계)

### 1. 간단한 프롬프트 기반 분석

```typescript
async function analyzeSentimentWithLLM(
  text: string,
  client: OpenAIClient
): Promise<number> {
  const response = await client.getChatCompletions(
    deploymentName,
    [
      {
        role: "system",
        content: "당신은 감정 분석 전문가입니다. -1(부정)~1(긍정) 범위의 점수만 반환하세요."
      },
      {
        role: "user",
        content: `다음 텍스트의 감정 점수를 분석하세요:\n\n${text}`
      }
    ],
    { temperature: 0.3 }
  );

  const score = parseFloat(response.choices[0].message.content);
  return Math.max(-1, Math.min(1, score));
}
```

### 2. 바이럴 감지 분석

```typescript
async function detectViralityWithLLM(
  posts: Post[],
  client: OpenAIClient
): Promise<number> {
  const response = await client.getChatCompletions(
    deploymentName,
    [
      {
        role: "system",
        content: `당신은 바이럴 콘텐츠 감지 전문가입니다.
        
마케팅 신호, 극단적 표현, 확산 패턴, 사용자 다양성을 종합해서
바이럴 의심도를 0~100 범위로 평가하세요.
숫자만 반환하세요.`
      },
      {
        role: "user",
        content: buildViralityAnalysisPrompt(posts)
      }
    ],
    { temperature: 0.5 }
  );

  const score = parseFloat(response.choices[0].message.content);
  return Math.max(0, Math.min(100, score));
}
```

---

## 🚀 단계별 마이그레이션

### Phase 2 (MVP)
```
Step 1: Copilot SDK 설정 및 API 키 구성
Step 2: aiAnalyzerLLM.ts 에서 실제 API 호출 구현
Step 3: 감정 분석에서 패턴 → LLM으로 전환
Step 4: 바이럴 감지에서 패턴 → LLM으로 전환
Step 5: 통합 테스트 및 성능 검증
```

### Phase 3 (고도화)
```
Step 1: 프롬프트 최적화 (더 정확한 분석)
Step 2: 캐싱 추가 (API 비용 절감)
Step 3: 다양한 언어 지원
Step 4: 모델 선택 옵션 추가
```

---

## 📊 비용 및 성능

### LLM 기반 분석 비용
| 모델 | 비용 (1000 tokens) | 속도 | 정확도 |
|------|------------------|------|--------|
| Claude Opus | $15/$45 | 매우 정확 | 최고 |
| Claude 3.5 Sonnet | $3/$15 | 빠름 | 매우 높음 |
| GPT-4o | $5/$15 | 매우 빠름 | 높음 |

### 최적화 전략
```
1. 캐싱: 같은 텍스트는 1회만 분석
2. 배치 처리: 여러 게시글을 한 번에 분석
3. 프롬프트 단축: 필요한 정보만 전달
4. 조건부 실행: 자신도 높은 경우만 LLM 호출
```

---

## 🎯 예상 개선 효과

### 분석 정확도
- 패턴 매칭: 65~75%
- LLM 기반: 85~95%

### 사용자 경험
- 더 정확한 필터링
- 신뢰성 높은 정보 제공
- 마케팅 콘텐츠 정확한 감지

### 개발 이점
- 복잡한 정규식 불필요
- 새로운 패턴 추가 용이
- 언어와 문화적 차이 자동 대응

---

**다음 단계:** MVP 단계에서 Copilot SDK 실제 연동 구현
