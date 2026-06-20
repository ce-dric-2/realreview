import axios from 'axios';
import { parse } from 'node-html-parser';
import { Post, Comment } from './types';

// Server-only: real DC Inside data collection (search + body + comments).
// DC Inside has no public API, so we use its integrated search and the
// comment AJAX endpoint. Selectors/endpoints may change — every step degrades
// gracefully (returns partial data) instead of throwing.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const SEARCH_BASE = 'https://search.dcinside.com/combine/q/';
const COMMENT_ENDPOINT = 'https://gall.dcinside.com/board/comment/';

const http = axios.create({
  timeout: 12000,
  headers: { 'User-Agent': UA },
  // We parse status ourselves; never throw on non-2xx so callers can degrade.
  validateStatus: () => true,
});

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// "2026.06.20 12:22" -> Date ; falls back to now on parse failure.
function parseListDate(raw: string): Date {
  const m = raw.trim().match(
    /(\d{4})\.(\d{2})\.(\d{2})(?:\s+(\d{2}):(\d{2}))?/
  );
  if (!m) return new Date();
  const [, y, mo, d, h = '0', mi = '0'] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
}

// Comment reg_date "06.20 12:23:34" (no year) -> assume current year.
function parseCommentDate(raw: string): Date {
  const m = raw.trim().match(/(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return new Date();
  const [, mo, d, h, mi, s = '0'] = m;
  return new Date(
    new Date().getFullYear(),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s)
  );
}

interface DcSearchHit {
  id: string;
  no: string;
  title: string;
  snippet: string;
  url: string;
  boardName: string;
  date: Date;
}

function parseSearchResults(html: string, limit: number): DcSearchHit[] {
  const root = parse(html);
  const items = root.querySelectorAll('.sch_result_list li');
  const hits: DcSearchHit[] = [];

  for (const li of items) {
    const titleEl = li.querySelector('a.tit_txt');
    const href = titleEl?.getAttribute('href') ?? '';
    if (!href.includes('/board/view/')) continue;

    let id = '';
    let no = '';
    try {
      const u = new URL(href);
      id = u.searchParams.get('id') ?? '';
      no = u.searchParams.get('no') ?? '';
    } catch {
      continue;
    }
    if (!id || !no) continue;

    const descEl = li.querySelector('p.link_dsc_txt');
    const boardEl = li.querySelector('a.sub_txt');
    const dateEl = li.querySelector('span.date_time');

    hits.push({
      id,
      no,
      title: stripHtml(titleEl?.innerHTML ?? '') || '(제목 없음)',
      snippet: stripHtml(descEl?.innerHTML ?? ''),
      url: href,
      boardName: boardEl?.text?.trim() ?? 'DC Inside',
      date: parseListDate(dateEl?.text ?? ''),
    });

    if (hits.length >= limit) break;
  }

  return hits;
}

function cookieHeader(setCookie: string[] | undefined): string {
  if (!setCookie) return '';
  return setCookie.map(c => c.split(';')[0]).join('; ');
}

interface ViewMeta {
  body: string;
  author: string;
  esno: string;
  cookies: string;
}

async function fetchViewMeta(hit: DcSearchHit): Promise<ViewMeta> {
  const meta: ViewMeta = { body: hit.snippet, author: '익명', esno: '', cookies: '' };
  try {
    const res = await http.get(hit.url, {
      headers: { Referer: 'https://gall.dcinside.com/' },
    });
    if (res.status !== 200 || typeof res.data !== 'string') return meta;

    meta.cookies = cookieHeader(res.headers['set-cookie'] as string[] | undefined);

    const esnoMatch = res.data.match(
      /name="e_s_n_o"[^>]*value="([^"]+)"/
    );
    if (esnoMatch) meta.esno = esnoMatch[1];

    const root = parse(res.data);
    const bodyEl = root.querySelector('.write_div');
    const body = stripHtml(bodyEl?.innerHTML ?? '');
    if (body) meta.body = body.slice(0, 1200);

    const writerEl = root.querySelector('.gall_writer');
    const nick = writerEl?.getAttribute('data-nick');
    if (nick) meta.author = nick.trim();
  } catch {
    // keep snippet-based fallback
  }
  return meta;
}

async function fetchComments(
  hit: DcSearchHit,
  meta: ViewMeta,
  limit: number
): Promise<Comment[]> {
  if (!meta.esno || !meta.cookies) return [];
  try {
    const form = new URLSearchParams({
      id: hit.id,
      no: hit.no,
      cmt_id: hit.id,
      cmt_no: hit.no,
      e_s_n_o: meta.esno,
      comment_page: '1',
      _GALLTYPE_: 'M',
    });

    const res = await http.post(COMMENT_ENDPOINT, form.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: hit.url,
        Cookie: meta.cookies,
      },
    });

    const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    const raw = Array.isArray(data?.comments) ? data.comments : [];

    return raw
      .filter((c: Record<string, unknown>) => c.memo && c.del_yn !== 'Y')
      .slice(0, limit)
      .map(
        (c: Record<string, unknown>, idx: number): Comment => ({
          id: `${hit.id}-${hit.no}-c${idx}`,
          author: stripHtml(String(c.name ?? '익명')),
          content: stripHtml(String(c.memo ?? '')),
          date: parseCommentDate(String(c.reg_date ?? '')),
        })
      );
  } catch {
    return [];
  }
}

export interface DcFetchOptions {
  maxPosts?: number;
  maxCommentsPerPost?: number;
}

/**
 * Collect real DC Inside posts (with body + comments) for a keyword.
 * Returns an empty array if the search yields nothing or is blocked.
 */
export async function fetchDcinsideReal(
  keyword: string,
  options: DcFetchOptions = {}
): Promise<Post[]> {
  const { maxPosts = 6, maxCommentsPerPost = 10 } = options;

  const searchRes = await http.get(
    `${SEARCH_BASE}${encodeURIComponent(keyword)}`,
    { headers: { Referer: 'https://www.dcinside.com/' } }
  );
  if (searchRes.status !== 200 || typeof searchRes.data !== 'string') {
    return [];
  }

  const hits = parseSearchResults(searchRes.data, maxPosts);

  const posts = await Promise.all(
    hits.map(async (hit): Promise<Post> => {
      const meta = await fetchViewMeta(hit);
      const comments = await fetchComments(hit, meta, maxCommentsPerPost);
      return {
        id: `dcinside-${hit.id}-${hit.no}`,
        title: hit.title,
        content: meta.body,
        author: meta.author,
        date: hit.date,
        url: hit.url,
        community: 'dcinside',
        boardName: hit.boardName,
        comments,
      };
    })
  );

  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}
