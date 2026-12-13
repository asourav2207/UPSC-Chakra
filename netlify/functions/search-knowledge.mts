import type { Config } from '@netlify/functions';
import { loadBundledJson } from './ca-shared.mjs';

export default async (req: Request) => {
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') || '').trim().toLowerCase();
  if (!q) {
    return Response.json({ ok: true, chapters: [], sarrthi: [] });
  }

  const refBooks = loadBundledJson('reference_books.json', { chapters: [] });
  const sarrthi = loadBundledJson('sarrthi.json', { items: [] });

  const chapters = (refBooks.chapters || [])
    .filter((c: Record<string, unknown>) =>
      `${c.title || ''} ${c.bookTitle || ''} ${c.coreSummary || ''} ${JSON.stringify(c.keyConcepts || [])}`
        .toLowerCase()
        .includes(q)
    )
    .slice(0, 25);

  const sarrthiRows = (sarrthi.items || [])
    .filter((s: Record<string, unknown>) =>
      `${s.name || ''} ${s.subject || ''} ${s.unit || ''} ${s.coreSummary || ''}`
        .toLowerCase()
        .includes(q)
    )
    .slice(0, 25);

  return Response.json({ ok: true, chapters, sarrthi: sarrthiRows });
};

export const config: Config = {
  path: '/api/search-knowledge',
};
