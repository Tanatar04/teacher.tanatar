import type { SupabaseClient } from '@supabase/supabase-js';
import type { TestInfo } from './tests';

export type MockStat = { test_id: string; takers: number; avg_score: number; best_score: number; my_place: number | null };

export async function getMocks(supabase: SupabaseClient, userId: string) {
  const [{ data: list }, { data: stats }, { data: mine }] = await Promise.all([
    supabase.rpc('list_tests', { p_track: 'mock' }),
    supabase.rpc('mock_stats'),
    supabase.from('test_results').select('test_id, score, max_score, created_at').eq('user_id', userId).eq('track', 'mock'),
  ]);
  const tests = (list ?? []) as TestInfo[];
  const stat = new Map(((stats ?? []) as MockStat[]).map((s) => [s.test_id, { ...s, avg_score: Number(s.avg_score) }]));
  const my = new Map((mine ?? []).map((r) => [r.test_id as string, r as { score: number; max_score: number; created_at: string }]));
  return { tests, stat, my };
}

export const fmtDate = (iso?: string | null, withTime = false) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Asia/Almaty' }) : '';
