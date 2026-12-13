import type { Config } from '@netlify/functions';
import { loadBundledGzipJson, loadBundledJson } from './ca-shared.mjs';

export default async (req: Request) => {
  const u = new URL(req.url);
  const id = (u.searchParams.get('id') || '').trim();
  if (!id) {
    return Response.json({ ok: false, error: 'Missing id parameter' }, { status: 400 });
  }

  const kt = loadBundledGzipJson('knowledge_texts.json.gz', { refTexts: {}, sarTexts: {} });
  if (kt.refTexts?.[id] !== undefined) {
    const refBooks = loadBundledJson('reference_books.json', { chapters: [] });
    const meta = (refBooks.chapters || []).find((c: { id: string }) => c.id === id) || { id };
    return Response.json({
      ok: true,
      chapter: {
        ...meta,
        fullText: kt.refTexts[id] || meta.excerpt || '',
      },
    });
  }

  if (kt.sarTexts?.[id]) {
    return Response.json({
      ok: true,
      resource: kt.sarTexts[id],
    });
  }

  return Response.json({ ok: false, error: 'Resource or chapter not found' }, { status: 404 });
};

export const config: Config = {
  path: '/api/reference-chapter',
};
