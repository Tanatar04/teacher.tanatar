import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getLesson } from './course';
import type { Profile } from './auth';

export type FeedItem = {
  id: string; user_id: string; name: string; group: string; test_id: string | null; title: string;
  track: string; score: number; max: number; pct: number; created_at: string;
};

export const SEEN_COOKIE = 'results_seen';

/** Когда учитель последний раз смотрел сдачи: из профиля, иначе из cookie, иначе — 3 дня назад. */
export async function seenAt(profile: Profile & { results_seen_at?: string | null }) {
  if (profile.results_seen_at) return profile.results_seen_at;
  const c = (await cookies()).get(SEEN_COOKIE)?.value;
  return c || new Date(Date.now() - 3 * 864e5).toISOString();
}

/** Сдачи тестов учениками (новые сверху). */
export async function getFeed(supabase: SupabaseClient, teacherId: string, opts: { since?: string; limit?: number } = {}): Promise<FeedItem[]> {
  let q = supabase.from('test_results').select('id, user_id, test_id, lesson_id, score, max_score, created_at, track')
    .neq('user_id', teacherId).order('created_at', { ascending: false }).limit(opts.limit ?? 100);
  if (opts.since) q = q.gt('created_at', opts.since);
  const { data: rows } = await q;
  if (!rows?.length) return [];
  const uids = [...new Set(rows.map((r) => r.user_id as string))];
  const tids = [...new Set(rows.map((r) => r.test_id as string).filter(Boolean))];
  const [{ data: people }, { data: tests }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, class_name').in('id', uids),
    tids.length ? supabase.from('tests').select('id, title').in('id', tids) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
  ]);
  const pm = new Map((people ?? []).map((p) => [p.id as string, p]));
  const tm = new Map((tests ?? []).map((t) => [t.id as string, t.title as string]));
  return rows.map((r) => {
    const p = pm.get(r.user_id);
    const max = Number(r.max_score) || 0, score = Number(r.score) || 0;
    return {
      id: String(r.id), user_id: r.user_id, name: (p?.full_name as string) || 'Без имени', group: (p?.class_name as string) || '',
      test_id: r.test_id, title: (r.test_id && tm.get(r.test_id)) || getLesson(r.lesson_id)?.name || 'Тест', track: r.track ?? 'ent',
      score, max, pct: max ? Math.round((score / max) * 100) : 0, created_at: r.created_at,
    };
  });
}

/** Сколько новых сдач с момента последнего просмотра. */
export async function newCount(supabase: SupabaseClient, teacherId: string, since: string) {
  const { count } = await supabase.from('test_results').select('id', { count: 'exact', head: true }).neq('user_id', teacherId).gt('created_at', since);
  return count ?? 0;
}
