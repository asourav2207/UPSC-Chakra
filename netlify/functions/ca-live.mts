import type { Config } from '@netlify/functions';
import { getDbStore, loadBundledJson } from './ca-shared.mjs';

export default async () => {
  try {
    const store = getDbStore();
    const cached = await store.get('ca_latest', { type: 'json', consistency: 'strong' }).catch(() => null);
    if (cached?.items?.length && cached?.newspaperDigest?.analyzedArticles?.length) {
      return Response.json(cached);
    }
  } catch {
    // Fallback cleanly to bundled JSON snapshot
  }
  const fallback = loadBundledJson('current_affairs.json', { items: [], magazines: [] });
  return Response.json(fallback);
};

export const config: Config = {
  path: '/api/ca-live',
};
