import axios from 'axios';
import { Post, Comment } from './types';
import { stripHtml } from './htmlUtils';
import { CommunityFetchResult } from './communitySources';

// Server-only: real Clien (클리앙) collection.
//
// Clien's pages contain unquoted attributes that break full-document DOM
// parsing, so we isolate the relevant blocks (search rows, article body,
// comment rows) and extract fields with targeted regexes — robust against the
// malformed surrounding markup. Endpoints/selectors may change; every step
// degrades gracefully.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const BASE = 'https://www.clien.net';
const SEARCH_URL = `${BASE}/service/search`;

// Marketplace/sale boards carry listings, not reviews — skip them.
const SKIP_BOARDS = new Set(['sold', 'jirum']);

const BOARD_NAMES: Record<string, string> = {
  use: '사용기',
  park: '자유게시판',
  cm_iphonien: '아이폰',
  cm_mac: 'Mac',
  cm_andro: '안드로이드',
  cm_car: '자동차',
  kin: '아무거나질문',
  lecture: '강좌',
  news: '뉴스',
  image: '이미지',
};

const http = axios.create({
  timeout: 12000,
  maxRedirects: 5,
  headers: { 'User-Agent': UA },
  validateStatus: () => true,
});

function parseDateTime(raw: string | undefined): Date {
  if (!raw) return new Date();
  // "2026-06-20 11:32:37"
  const m = raw.trim().match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (!m) return new Date();
  const [, y, mo, d, h, mi] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
}

interface ClienHit {
  board: string;
  id: string;
  title: string;
  snippet: string;
  author: string;
  date: Date;
  url: string;
}

function parseSearchResults(html: string, limit: number): ClienHit[] {
  const blocks = html.split(/data-role="list-row"/).slice(1);
  const hits: ClienHit[] = [];

  for (const block of blocks) {
    const linkMatch = block.match(
      /href="\/service\/board\/([a-z_]+)\/(\d+)[^"]*"\s+class="subject_fixed"[^>]*?title="([^"]*)"/
    );
    if (!linkMatch) continue;

    const [, board, id, rawTitle] = linkMatch;
    if (SKIP_BOARDS.has(board)) continue;

    const title = stripHtml(rawTitle) || '(제목 없음)';

    const snippetMatch = block.match(
      /class="preview"[\s\S]*?<span>([\s\S]*?)<\/span>/
    );
    const nickMatch = block.match(
      /class="nickname">\s*<span[^>]*title="([^"]+)"/
    );
    const timeMatch = block.match(/class="timestamp">\s*([\d-]+\s[\d:]+)/);

    hits.push({
      board,
      id,
      title,
      snippet: snippetMatch ? stripHtml(snippetMatch[1]) : '',
      author: nickMatch ? stripHtml(nickMatch[1]) : '익명',
      date: parseDateTime(timeMatch?.[1]),
      url: `${BASE}/service/board/${board}/${id}`,
    });

    if (hits.length >= limit) break;
  }

  return hits;
}

function extractBody(html: string): string {
  const start = html.indexOf('post_article');
  if (start === -1) return '';
  const end = html.indexOf('post_comment', start);
  const region = html.slice(start, end > start ? end : start + 12000);
  // Drop the leading `post_article" ...>` attribute tail before the content.
  const afterTag = region.replace(/^[^>]*>/, '');
  return stripHtml(afterTag).slice(0, 1400);
}

function extractComments(html: string, limit: number): Comment[] {
  const chunks = html.split(/data-role="comment-row"/).slice(1);
  const comments: Comment[] = [];

  for (const chunk of chunks) {
    const viewMatch = chunk.match(
      /class="comment_view"[^>]*>([\s\S]*?)<\/div>/
    );
    if (!viewMatch) continue;
    const content = stripHtml(viewMatch[1]).slice(0, 500);
    if (!content || content === '삭제 되었습니다.') continue;

    const nickMatch = chunk.match(
      /class="nickname">\s*<span[^>]*title="([^"]+)"/
    );
    const timeMatch = chunk.match(/class="timestamp">\s*([\d-]+\s[\d:]+)/);

    comments.push({
      id: `clien-c${comments.length}`,
      author: nickMatch ? stripHtml(nickMatch[1]) : '익명',
      content,
      date: parseDateTime(timeMatch?.[1]),
    });

    if (comments.length >= limit) break;
  }

  return comments;
}

async function fetchView(
  hit: ClienHit,
  maxComments: number
): Promise<{ body: string; comments: Comment[] }> {
  try {
    const res = await http.get(hit.url, { headers: { Referer: SEARCH_URL } });
    if (res.status !== 200 || typeof res.data !== 'string') {
      return { body: hit.snippet, comments: [] };
    }
    const body = extractBody(res.data) || hit.snippet;
    const comments = extractComments(res.data, maxComments);
    return { body, comments };
  } catch {
    return { body: hit.snippet, comments: [] };
  }
}

export interface ClienFetchOptions {
  maxPosts?: number;
  maxCommentsPerPost?: number;
}

/**
 * Collect real Clien posts (with body + comments) for a keyword.
 * Returns ok:false with a note if Clien is unreachable.
 */
export async function fetchClienReal(
  keyword: string,
  options: ClienFetchOptions = {}
): Promise<CommunityFetchResult> {
  const { maxPosts = 5, maxCommentsPerPost = 10 } = options;

  let searchRes;
  try {
    searchRes = await http.get(SEARCH_URL, {
      headers: { Referer: BASE },
      params: { q: keyword, sort: 'recency', p: 0 },
    });
  } catch {
    return { posts: [], ok: false, note: '클리앙 접속 실패' };
  }

  if (searchRes.status !== 200 || typeof searchRes.data !== 'string') {
    return { posts: [], ok: false, note: '클리앙 응답 오류' };
  }

  const hits = parseSearchResults(searchRes.data, maxPosts);
  if (hits.length === 0) {
    return { posts: [], ok: true, note: '검색 결과 없음' };
  }

  const posts = await Promise.all(
    hits.map(async (hit): Promise<Post> => {
      const { body, comments } = await fetchView(hit, maxCommentsPerPost);
      return {
        id: `clien-${hit.board}-${hit.id}`,
        title: hit.title,
        content: body,
        author: hit.author,
        date: hit.date,
        url: hit.url,
        community: 'clien',
        boardName: `클리앙 · ${BOARD_NAMES[hit.board] ?? hit.board}`,
        comments,
      };
    })
  );

  return { posts, ok: true };
}
