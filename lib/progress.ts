import type { SupabaseClient } from '@supabase/supabase-js';
import { LESSONS, SECTIONS } from './course';

export async function getDoneSet(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.from('lesson_progress').select('lesson_id').eq('user_id', userId);
  return new Set((data ?? []).map((r) => r.lesson_id as string));
}

export async function getVideoSet(supabase: SupabaseClient) {
  const { data } = await supabase.from('lesson_content').select('lesson_id, video_url');
  return new Set((data ?? []).filter((r) => r.video_url).map((r) => r.lesson_id as string));
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function summarize(done: Set<string>) {
  const sections = SECTIONS.map((s) => {
    const d = s.lessons.filter((l) => done.has(l.id)).length;
    return { ...s, done: d, percent: pct(d, s.lessons.length) };
  });
  const next = LESSONS.find((l) => !done.has(l.id)) ?? null;
  return { sections, total: LESSONS.length, done: done.size, percent: pct(done.size, LESSONS.length), next };
}

/** Дни подряд с активностью (уроки или тесты), по времени Казахстана. */
export function streak(dates: string[]) {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Almaty' });
  const set = new Set(dates.map((d) => day(new Date(d))));
  let n = 0;
  const d = new Date();
  if (!set.has(day(d))) d.setDate(d.getDate() - 1); // сегодня ещё не занимался — считаем со вчера
  while (set.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export const days = (n: number) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'дня' : 'дней');
