import type { SupabaseClient } from '@supabase/supabase-js';
import { LESSONS, SECTIONS, getLesson } from './course';
import { streak } from './progress';
import { tr, type Lang } from './i18n';

type Row = { test_id: string; lesson_id: string | null; track: string | null; score: number; max_score: number; created_at: string };
type T = { id: string; unit_id: string; title: string; track: string; created_at: string; opens_at: string | null };

const DAY = 864e5;
const dayKey = (d: Date | string) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Almaty' });
const p = (s: number, m: number) => (m ? Math.round((s / m) * 100) : 0);
const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

/** Лучший % по каждому тесту — с учётом попыток до даты `until`. */
function bestBy(rows: Row[], until = Infinity) {
  const m = new Map<string, number>();
  for (const r of rows) if (new Date(r.created_at).getTime() <= until) m.set(r.test_id, Math.max(m.get(r.test_id) ?? 0, p(r.score, r.max_score)));
  return m;
}

export const LEVELS = ['Новичок', 'Ученик', 'Старатель', 'Практик', 'Знаток', 'Умник', 'Мастер', 'Эксперт', 'Профи', 'Гений', 'Легенда'];
export const LEVELS_KK = ['Жаңа бастаушы', 'Оқушы', 'Талпынушы', 'Тәжірибелі', 'Білгір', 'Зерек', 'Шебер', 'Сарапшы', 'Кәсіпқой', 'Данышпан', 'Аңыз'];

export type Achievement = { icon: string; title: string; hint: string; done: boolean };

export async function getProfileStats(supabase: SupabaseClient, userId: string, track: 'ent' | 'g6', lang: Lang = 'ru') {
  const L = tr(lang);
  const tracks = track === 'ent' ? ['ent', 'mock'] : ['g6'];
  const [{ data: res }, { data: lp }, { data: ts }, { count: fixes }] = await Promise.all([
    supabase.from('test_results').select('test_id, lesson_id, track, score, max_score, created_at').eq('user_id', userId).not('test_id', 'is', null).order('created_at'),
    supabase.from('lesson_progress').select('lesson_id, completed_at').eq('user_id', userId),
    supabase.from('tests').select('id, unit_id, title, track, created_at, opens_at').in('track', tracks).eq('published', true),
    supabase.from('mistake_fixes').select('test_id', { count: 'exact', head: true }).eq('user_id', userId),
  ]);
  const tests = (ts ?? []) as T[];
  const tmap = new Map(tests.map((t) => [t.id, t]));
  const rows = ((res ?? []) as Row[]).filter((r) => tmap.has(r.test_id) || tracks.includes(r.track ?? 'ent'));
  const courseRows = rows.filter((r) => (tmap.get(r.test_id)?.track ?? r.track) !== 'mock');
  const mockRows = rows.filter((r) => (tmap.get(r.test_id)?.track ?? r.track) === 'mock');
  const done = new Set((lp ?? []).map((r) => r.lesson_id as string));
  const now = Date.now();

  // общий результат: средний лучший % по тестам (и пробным ЕНТ) + сравнение с тем, что было месяц назад
  const bestNow = bestBy(rows), bestMonth = bestBy(rows, now - 30 * DAY);
  const overall = mean([...bestNow.values()]);
  const overallMonth = mean([...bestMonth.values()]);
  const monthDelta = overall !== null && overallMonth !== null ? overall - overallMonth : null;

  // пробные ЕНТ по порядку вариантов
  const firstMock = new Map<string, Row>();
  for (const r of mockRows) if (!firstMock.has(r.test_id)) firstMock.set(r.test_id, r);
  const mocks = [...firstMock.values()].map((r) => ({ title: tmap.get(r.test_id)?.title ?? 'Вариант', score: r.score, max: r.max_score, percent: p(r.score, r.max_score), at: r.created_at, id: r.test_id }))
    .sort((a, b) => a.at.localeCompare(b.at));

  // по разделам (ЕНТ) или по тестам (6 класс): средний % и изменение за 2 недели
  const best2w = bestBy(courseRows, now - 14 * DAY), bestC = bestBy(courseRows);
  const unitOf = (id: string) => tmap.get(id)?.unit_id ?? courseRows.find((r) => r.test_id === id)?.lesson_id ?? '';
  type Part = { name: string; percent: number; delta: number | null; count: number };
  let parts: Part[] = [];
  if (track === 'ent') {
    parts = SECTIONS.map((s) => {
      const ids = [...bestC.keys()].filter((id) => s.lessons.some((l) => l.id === unitOf(id)));
      const nowP = mean(ids.map((id) => bestC.get(id)!));
      const old = ids.filter((id) => best2w.has(id));
      const oldP = mean(old.map((id) => best2w.get(id)!));
      return { name: `${s.num}. ${s.name}`, percent: nowP ?? -1, delta: nowP !== null && oldP !== null ? nowP - oldP : null, count: ids.length };
    }).filter((x) => x.count > 0);
  } else {
    parts = [...bestC.entries()].map(([id, v]) => ({ name: tmap.get(id)?.title ?? 'Тест', percent: v, delta: best2w.has(id) ? v - best2w.get(id)! : null, count: 1 }));
  }

  // сильные и слабые темы (по урокам для ЕНТ, по тестам для 6 класса)
  const byUnit = new Map<string, number[]>();
  for (const [id, v] of bestC) {
    const key = track === 'ent' ? unitOf(id) : id;
    byUnit.set(key, [...(byUnit.get(key) ?? []), v]);
  }
  const topics = [...byUnit.entries()].map(([k, vs]) => ({ name: track === 'ent' ? getLesson(k)?.name ?? tmap.get(k)?.title ?? 'Тема' : tmap.get(k)?.title ?? 'Тест', percent: mean(vs)! }));
  const strong = topics.filter((t) => t.percent >= 75).sort((a, b) => b.percent - a.percent).slice(0, 3);
  const weak = topics.filter((t) => t.percent < 75).sort((a, b) => a.percent - b.percent).slice(0, 3);

  // активность по дням за 12 недель
  const activity = new Map<string, number>();
  for (const r of rows) activity.set(dayKey(r.created_at), (activity.get(dayKey(r.created_at)) ?? 0) + 1);
  for (const r of lp ?? []) if (r.completed_at) activity.set(dayKey(r.completed_at), (activity.get(dayKey(r.completed_at)) ?? 0) + 1);
  const allDates = [...rows.map((r) => r.created_at), ...(lp ?? []).map((r) => r.completed_at as string).filter(Boolean)];
  const st = streak(allDates);
  const keys = [...activity.keys()].sort();
  let maxStreak = 0, run = 0, prev = '';
  for (const k of keys) { run = prev && new Date(k).getTime() - new Date(prev).getTime() === DAY ? run + 1 : 1; maxStreak = Math.max(maxStreak, run); prev = k; }
  // сетка: 12 колонок-недель × 7 дней (пн…вс), последняя колонка — текущая неделя
  const today = new Date(dayKey(new Date()) + 'T00:00:00Z');
  const dow = (today.getUTCDay() + 6) % 7;
  const start = new Date(today.getTime() - (11 * 7 + dow) * DAY);
  const grid: { key: string; n: number; future: boolean }[] = [];
  for (let i = 0; i < 84; i++) { const d = new Date(start.getTime() + i * DAY); const k = d.toISOString().slice(0, 10); grid.push({ key: k, n: activity.get(k) ?? 0, future: d > today }); }
  const activeDays = grid.filter((g) => g.n > 0).length;

  // опыт и уровень
  const passed = bestC.size, lessons = done.size, fixed = fixes ?? 0;
  const xp = passed * 10 + lessons * 5 + fixed * 2 + mocks.length * 25 + [...bestNow.values()].filter((v) => v === 100).length * 5;
  let level = 0, need = 50, acc = 0;
  while (xp >= acc + need && level < LEVELS.length - 1) { acc += need; level++; need = 50 + level * 30; }
  const levelInfo = { n: level + 1, name: (lang === 'kk' ? LEVELS_KK : LEVELS)[level], xp, into: xp - acc, need, max: level === LEVELS.length - 1 };

  // достижения
  const bestMock = Math.max(0, ...mocks.map((m) => m.percent));
  const grew = mocks.some((m, i) => i > 0 && m.percent - mocks[i - 1].percent >= 10);
  const fullSection = SECTIONS.find((s) => s.lessons.every((l) => done.has(l.id)));
  const g6All = track === 'g6' && tests.length > 0 && tests.every((t) => bestC.has(t.id));
  const A = (icon: string, title: string, hint: string, ok: boolean): Achievement => ({ icon, title, hint, done: ok });
  const achievements: Achievement[] = track === 'ent' ? [
    A('🎯', 'Первый тест', 'Сдай любой тест', rows.length > 0),
    A('📝', '10 тестов', 'Реши 10 разных тестов', passed >= 10),
    A('💯', '100% в тесте', 'Реши тест без единой ошибки', [...bestNow.values()].some((v) => v === 100)),
    A('🔥', '3 дня подряд', 'Занимайся 3 дня подряд', maxStreak >= 3),
    A('⚡', '7 дней подряд', 'Занимайся 7 дней подряд', maxStreak >= 7),
    A('📚', '10 уроков', 'Пройди 10 видеоуроков', lessons >= 10),
    A('🏁', 'Первый пробный', 'Сдай пробный ЕНТ', mocks.length > 0),
    A('🏅', 'Пробный на 70%+', 'Набери 70% в пробном ЕНТ', bestMock >= 70),
    A('🚀', 'Пробный на 90%+', 'Набери 90% в пробном ЕНТ', bestMock >= 90),
    A('📈', 'Рывок', 'Улучши пробный ЕНТ на 10% за неделю', grew),
    A('🔁', '30 исправлений', 'Исправь 30 ошибок', fixed >= 30),
    A('👑', 'Раздел пройден', 'Пройди все уроки одного раздела', !!fullSection),
  ] : [
    A('🎯', L('Первый тест', 'Алғашқы тест'), L('Сдай любой тест', 'Кез келген тестті тапсыр'), rows.length > 0),
    A('📝', L('5 тестов', '5 тест'), L('Реши 5 разных тестов', '5 түрлі тест шеш'), passed >= 5),
    A('🧠', L('15 тестов', '15 тест'), L('Реши 15 разных тестов', '15 түрлі тест шеш'), passed >= 15),
    A('💯', L('100% в тесте', 'Тестте 100%'), L('Реши тест без единой ошибки', 'Тестті бір де қатесіз шеш'), [...bestNow.values()].some((v) => v === 100)),
    A('🌟', L('Отличник', 'Үздік'), L('Средний балл 85% и выше', 'Орташа балл 85% және одан жоғары'), passed >= 3 && (overall ?? 0) >= 85),
    A('🔥', L('3 дня подряд', 'Қатарынан 3 күн'), L('Занимайся 3 дня подряд', '3 күн қатарынан шұғылдан'), maxStreak >= 3),
    A('⚡', L('7 дней подряд', 'Қатарынан 7 күн'), L('Занимайся 7 дней подряд', '7 күн қатарынан шұғылдан'), maxStreak >= 7),
    A('💪', L('Упорство', 'Табандылық'), L('Пересдай тест и улучши результат', 'Тестті қайта тапсырып, нәтижеңді жақсарт'), courseRows.some((r, i) => courseRows.slice(0, i).some((q) => q.test_id === r.test_id && p(q.score, q.max_score) < p(r.score, r.max_score)))),
    A('🔁', L('10 исправлений', '10 түзету'), L('Исправь 10 ошибок', '10 қатені түзет'), fixed >= 10),
    A('🛠️', L('30 исправлений', '30 түзету'), L('Исправь 30 ошибок', '30 қатені түзет'), fixed >= 30),
    A('📅', L('30 дней занятий', '30 күн сабақ'), L('Занимайся 30 разных дней', '30 түрлі күн шұғылдан'), activity.size >= 30),
    A('👑', L('Все тесты', 'Барлық тест'), L('Реши все тесты 6 класса', '6-сыныптың барлық тестін шеш'), g6All),
  ];

  return {
    overall, monthDelta, overallMonth, passed, lessons, totalLessons: LESSONS.length, fixed, mocks, parts, strong, weak,
    grid, activeDays, streak: st, level: levelInfo, achievements,
    bestMock: mocks.length ? mocks.reduce((a, b) => (b.percent > a.percent ? b : a)) : null,
  };
}
export type ProfileStats = Awaited<ReturnType<typeof getProfileStats>>;
