import 'server-only';
import { starterGuides } from '@/content/guides';
import type { Article } from '../types';
import { db, databaseConfigured } from './db';

export async function getPublicContent(): Promise<{ articles: Article[]; state: 'ready' | 'unconfigured' | 'unavailable'; lastSync: string | null }> {
  if (!databaseConfigured()) return { articles: starterGuides, state: 'unconfigured', lastSync: null };
  try {
    const [articles, sync] = await Promise.all([
      db<Article[]>('articles?status=eq.published&select=slug,kind,title,excerpt,body,status,source_url,published_at,updated_at&order=published_at.desc.nullslast&limit=300'),
      db<{ last_success_at: string | null }[]>('public_sync_status?select=last_success_at&limit=1'),
    ]);
    return { articles, state: 'ready', lastSync: sync[0]?.last_success_at || null };
  } catch { return { articles: starterGuides, state: 'unavailable', lastSync: null }; }
}
