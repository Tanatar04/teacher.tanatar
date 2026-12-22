import type { SupabaseClient } from '@supabase/supabase-js';

export type Track = 'ent' | 'g6' | 'mock';
export type QType = 'choice' | 'input' | 'multi' | 'match';
/** choice — один ответ; multi — несколько (до 3, 2 балла); match — соответствие (балл за строку). figure — рисунок, context — общий материал к нескольким заданиям. */
export type QContext = { title?: string; text: string; figures?: string[] };
export type Question = { type: QType; text: string; options?: string[]; correct?: number | number[]; answer?: string; figure?: string; context?: QContext; rows?: string[] };
/** Вопрос, как его видит ученик (без ответов). */
export type PublicQ = { type: QType; text: string; options: string[]; figure?: string | null; context?: QContext | null; rows?: string[] | null };

export const LETTERS = 'ABCDEFGH';
export const qPoints = (q: { type: QType; rows?: string[] | null }) => (q.type === 'multi' ? 2 : q.type === 'match' ? (q.rows?.length || 2) : 1);

/** Ответ ученика в читаемом виде (буквы для заданий-картинок). */
export function fmtGiven(q: PublicQ, given: string | null | undefined, lang: 'ru' | 'kk' = 'ru') {
  if (given == null || given === '' || given.replace(/,/g, '') === '') return lang === 'kk' ? 'жауап жоқ' : 'нет ответа';
  const opt = (i: number) => `${LETTERS[i]}) ${q.options[i] ?? '—'}`;
  if (q.type === 'input') return given;
  if (q.type === 'multi') return given.split(',').filter(Boolean).map((x) => opt(Number(x))).join(';  ');
  if (q.type === 'match') return given.split(',').map((x, k) => `${LETTERS[k]}) ${x === '' ? '—' : q.options[Number(x)]}`).join(';  ');
  return opt(Number(given));
}
export type TestInfo = { id: string; unit_id: string; title: string; question_count: number; opens_at?: string | null; due_at?: string | null; created_at?: string };
export type Best = { score: number; max: number; percent: number; tries: number };

/** Порядок уровней в названии: «Уровень A» / «A деңгейі» → B → C, остальные тесты — после них. */
export const levelRank = (title: string) => {
  const m = title.match(/Уровень\s+([ABCАВС])|([ABCАВС])\s+деңгей/);
  const l = m ? m[1] ?? m[2] : null;
  return l ? ({ A: 0, А: 0, B: 1, В: 1, C: 2, С: 2 } as Record<string, number>)[l] : 3;
};
export const byLevel = (a: { title: string }, b: { title: string }) => levelRank(a.title) - levelRank(b.title);

/** Опубликованные тесты курса (без ответов), сгруппированные по уроку/теме. */
export async function listTests(supabase: SupabaseClient, track: Track) {
  const { data } = await supabase.rpc('list_tests', { p_track: track });
  const byUnit = new Map<string, TestInfo[]>();
  for (const t of (data ?? []) as TestInfo[]) byUnit.set(t.unit_id, [...(byUnit.get(t.unit_id) ?? []), t]);
  for (const list of byUnit.values()) list.sort(byLevel);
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

/** Отметки «Не понял задачу» ученика: ключ `${test_id}:${номер задания}`. */
export async function getMyFlags(supabase: SupabaseClient, userId: string, testId?: string) {
  let q = supabase.from('question_flags').select('test_id, q_index, note, resolved_at').eq('user_id', userId);
  if (testId) q = q.eq('test_id', testId);
  const { data } = await q;
  const m: Record<string, { resolved: boolean; note: string }> = {};
  for (const r of data ?? []) m[`${r.test_id}:${r.q_index}`] = { resolved: !!r.resolved_at, note: r.note ?? '' };
  return m;
}
/** Отметки одного теста: номер задания → состояние. */
export const flagsOf = (all: Record<string, { resolved: boolean; note: string }>, testId: string) =>
  Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(testId + ':')).map(([k, v]) => [Number(k.split(':')[1]), v]));
