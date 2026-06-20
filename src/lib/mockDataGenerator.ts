import { Post } from './types';

// Mock data generator for development/PoC
export interface MockPostGeneratorOptions {
  keyword: string;
  count?: number;
  communities?: Post['community'][];
}

export function generateMockPosts(
  options: MockPostGeneratorOptions
): Post[] {
  const { keyword, count = 5, communities = ['dcinside'] } = options;

  const mockComments = [
    '저도 같은 의견입니다',
    '정말 도움이 되는 후기네요',
    '이 점은 저도 경험했어요',
    '추천합니다!',
    '다른 모델과 비교해 보니 정말 좋네요',
  ];

  const mockTitles = [
    `[후기] ${keyword} 사용 후기`,
    `${keyword} 이거 사봤는데 정말`,
    `${keyword} 장단점 정리`,
    `${keyword} 넘 비싼데 가치 있나?`,
    `${keyword} vs 다른 모델 비교`,
    `내돈내산) ${keyword} 3개월 사용기`,
    `${keyword} 구매 전 꼭 읽어보세요`,
    `${keyword} 고장난 거 아닌지 걱정이에요`,
  ];

  const mockContents = [
    `최근에 ${keyword}를 구매해서 사용 중입니다. 가격은 조금 비싼 편이지만 품질이 정말 좋습니다. 특히...`,
    `${keyword} 사용자입니다. 장점은 많지만 몇 가지 단점도 있어요. 구매를 고민하시는 분들께 정보가 되길 바랍니다.`,
    `실사용자로서 객관적인 평가를 해드리겠습니다. ${keyword}는 정말 좋지만 A/S가 좀...`,
    `가성비로 따지면 ${keyword} 정말 괜찮습니다. 처음 사용해보니 설정이 좀 복잡하긴 한데...`,
    `${keyword}를 한 달간 사용해봤는데 결론적으로 만족합니다. 특히 다음 기능이 정말 좋아요...`,
  ];

  const posts: Post[] = [];

  for (let i = 0; i < count; i++) {
    const community: Post['community'] =
      communities[Math.floor(Math.random() * communities.length)] ?? 'dcinside';
    const randomTitle = mockTitles[Math.floor(Math.random() * mockTitles.length)];
    const randomContent =
      mockContents[Math.floor(Math.random() * mockContents.length)];

    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    posts.push({
      id: `${community}-${keyword}-${i}`,
      title: randomTitle,
      content: randomContent,
      author: `User${Math.floor(Math.random() * 1000)}`,
      date,
      url: `https://example.com/${community}/${i}`,
      community,
      comments: Array.from(
        { length: Math.floor(Math.random() * 5) + 1 },
        (_, idx) => ({
          id: `${community}-${keyword}-${i}-c${idx}`,
          author: `Commenter${Math.floor(Math.random() * 500)}`,
          content:
            mockComments[
              Math.floor(Math.random() * mockComments.length)
            ],
          date: new Date(
            date.getTime() + Math.random() * 86400000
          ),
        })
      ),
    });
  }

  return posts;
}
