import type { SupabaseClient } from '@supabase/supabase-js';

export type Track = 'ent' | 'g6' | 'mock';
export type Question = { type: 'choice' | 'input'; text: string; options?: string[]; correct?: number; answer?: string };
export type TestInfo = { id: string; unit_id: string; title: string; question_count: number; opens_at?: string | null; due_at?: string | null; created_at?: string };
export type Best = { score: number; max: number; percent: number; tries: number };

/** Опубликованные тесты курса (без ответов), сгруппированные по уроку/теме. */
export async function listTests(supabase: SupabaseClient, track: Track) {
  const { data } = await supabase.rpc('list_tests', { p_track: track });
  const byUnit = new Map<string, TestInfo[]>();
  for (const t of (data ?? []) as TestInfo[]) byUnit.set(t.unit_id, [...(byUnit.get(t.unit_id) ?? []), t]);
  return byUnit;
}

/** Лучший результат ученика по каждому тесту + сводка по урокам/темам. */
export async function getResults(supabase: SupabaseClient, userId: string, track?: Track) {
  let q = supabase.from('test_results').select('test_id, lesson_id, score, max_score, created_at').eq('user_id', userId).not('test_id', 'is', null);
  if (track) q = q.eq('track', track);
  const { data } = await q;
  const byTest = new Map<string, Best>();
  for (const r of data ?? []) {
    const percent = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
    const prev = byTest.get(r.test_id);
    if (!prev || percent > prev.percent) byTest.set(r.test_id, { score: r.score, max: r.max_score, percent, tries: (prev?.tries ?? 0) + 1 });
    else prev.tries++;
  }
  return { byTest, rows: data ?? [] };
}

/** Средний лучший процент по набору тестов (или null, если ни один не решён). */
export function avgPercent(tests: TestInfo[], byTest: Map<string, Best>) {
  const got = tests.map((t) => byTest.get(t.id)).filter(Boolean) as Best[];
  return got.length ? Math.round(got.reduce((a, b) => a + b.percent, 0) / got.length) : null;
}

export const scoreColor = (p: number) => (p >= 80 ? 'green' : p >= 50 ? 'orange' : 'red');
