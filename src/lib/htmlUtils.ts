// Shared HTML/text helpers used by the community fetchers.

const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

/** Strip HTML tags and decode common entities into a single clean line. */
export function stripHtml(html: string): string {
  let out = html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  for (const [entity, char] of Object.entries(ENTITIES)) {
    out = out.split(entity).join(char);
  }
  // Numeric entities (e.g. &#8230;)
  out = out.replace(/&#(\d+);/g, (_, code) =>
    String.fromCodePoint(Number(code))
  );
  return out.replace(/\s+/g, ' ').trim();
}
