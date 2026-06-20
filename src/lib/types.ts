// Community data types
export interface Post {
  id: string;
  title: string;
  content: string;
  author: string;
  date: Date;
  url: string;
  community: 'dcinside' | 'clien';
  boardName?: string;
  comments?: Comment[];
}

export interface Comment {
  id: string;
  author: string;
  content: string;
  date: Date;
}

// Search result types
export interface SearchQuery {
  keyword: string;
  communities: string[];
}

export interface SearchResult {
  posts: Post[];
  summary: AISummary;
  timestamp: Date;
  // Per-community collection status (how many posts each source contributed).
  sources?: SourceStatus[];
}

export interface SourceStatus {
  community: string;
  label: string;
  count: number;
  ok: boolean;
  note?: string;
}

// AI Analysis types
export interface AISummary {
  keyPros: string[];
  keyNegatives: string[];
  sentimentScore: number; // -1 to 1
  viralityScore: number; // 0 to 100
  confidence: number; // 0 to 1
  summary: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Entity identification / disambiguation.
// Covers any review target: products, companies/brands, restaurants/shops,
// places, services, people, works, etc. — not just products.
export interface ProductIdentification {
  // Whether the input maps to a recognizable, real-world entity.
  isRecognized: boolean;
  // What kind of thing it is: 제품 / 회사 / 식당 / 장소 / 서비스 / 인물 / 작품 / 기타.
  entityType: string;
  canonicalName: string;
  category: string;
  // Candidate refinements worth distinguishing when searching reviews.
  variants: string[];
  note: string;
}
