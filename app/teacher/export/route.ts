import ExcelJS from 'exceljs';
import { createClient } from '@/lib/supabase/server';
import { qPoints, type QType } from '@/lib/tests';

export const dynamic = 'force-dynamic';

type P = { id: string; full_name: string; class_name: string | null };
type R = { user_id: string; test_id: string; score: number; max_score: number; details: { ok: boolean; pts?: number; max?: number }[] | null; created_at: string };
type T = { id: string; title: string; track: string; questions: { type?: QType; rows?: string[] }[]; created_at: string; published: boolean };

const HEAD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } } as const;
const fill = (argb: string) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } }) as const;
const pctFill = (p: number) => fill(p >= 75 ? 'FFDCFCE7' : p >= 50 ? 'FFFEF3C7' : 'FFFEE2E2');
const when = (s: string) => new Date(s).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'results';

function styleHead(ws: ExcelJS.Worksheet, row = 1) {
  const r = ws.getRow(row);
  r.eachCell((c) => { c.fill = HEAD; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });
  r.height = 32;
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: row }];
}

export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response('Нужно войти', { status: 401 });
  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (me?.role !== 'teacher') return new Response('Только для учителя', { status: 403 });

  const url = new URL(req.url);
  const testId = url.searchParams.get('test');
  const group = url.searchParams.get('g') || '';
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Математика онлайн';
  let fname = 'results';

  if (testId) {
    // ── один тест: ученики × задания
    const { data: t } = await supabase.from('tests').select('*').eq('id', testId).maybeSingle();
    if (!t) return new Response('Тест не найден', { status: 404 });
    const test = t as T;
    const track = test.track === 'g6' ? 'g6' : 'ent';
    const [{ data: ppl }, { data: res }] = await Promise.all([
      supabase.from('profiles').select('id, full_name, class_name').eq('role', 'student').eq('status', 'approved').eq('track', track).order('full_name'),
      supabase.from('test_results').select('user_id, test_id, score, max_score, details, created_at').eq('test_id', testId).order('created_at'),
    ]);
    const people = ((ppl ?? []) as P[]).filter((p) => !group || p.class_name === group);
    const all = (res ?? []) as R[];
    const n = test.questions.length;
    const maxQ = test.questions.map((q) => qPoints({ type: q.type ?? 'choice', rows: q.rows }));
    const maxScore = maxQ.reduce((a, b) => a + b, 0);

    const ws = wb.addWorksheet('Результаты');
    ws.addRow(['№', 'Ученик', 'Группа', 'Баллы', 'Из', '%', 'Попыток', 'Дата сдачи', ...Array.from({ length: n }, (_, i) => `${i + 1}`)]);
    styleHead(ws);
    const lines = people.map((p) => {
      const mine = all.filter((r) => r.user_id === p.id);
      const last = mine[mine.length - 1];
      const best = mine.reduce<R | undefined>((b, r) => (!b || r.score > b.score ? r : b), undefined);
      return { p, mine, last, best };
    }).sort((a, b) => (b.best?.score ?? -1) - (a.best?.score ?? -1) || a.p.full_name.localeCompare(b.p.full_name, 'ru'));
    lines.forEach(({ p, mine, last, best }, k) => {
      if (!best) {
        const r = ws.addRow([k + 1, p.full_name, p.class_name ?? '', 'не сдавал(а)']);
        r.getCell(4).font = { color: { argb: 'FF9CA3AF' }, italic: true };
        return;
      }
      const pct = best.max_score ? Math.round((best.score / best.max_score) * 100) : 0;
      // по заданиям — последняя попытка
      const cells = Array.from({ length: n }, (_, i) => { const d = last!.details?.[i]; return d ? (d.pts ?? (d.ok ? maxQ[i] : 0)) : null; });
      const r = ws.addRow([k + 1, p.full_name, p.class_name ?? '', best.score, best.max_score, pct, mine.length, when(best.created_at), ...cells]);
      r.getCell(6).fill = pctFill(pct);
      cells.forEach((v, i) => { if (v !== null) r.getCell(9 + i).fill = fill(v >= maxQ[i] ? 'FFDCFCE7' : v > 0 ? 'FFFEF3C7' : 'FFFEE2E2'); });
    });
    ws.columns.forEach((c, i) => { c.width = i === 1 ? 30 : i === 2 ? 12 : i === 7 ? 17 : i < 8 ? 9 : 5; c.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' }; });
    ws.addRow([]);
    ws.addRow(['', `Тест: ${test.title}. Максимум ${maxScore} б. В колонках 1…${n} — баллы за задание (последняя попытка).`]).font = { italic: true, color: { argb: 'FF6B7280' } };

    const ws2 = wb.addWorksheet('По заданиям');
    ws2.addRow(['Задание', 'Тип', 'Макс. балл', 'Решили верно', 'Сдали', '% верных']);
    styleHead(ws2); ws2.views = [{ state: 'frozen', ySplit: 1 }];
    const lastBy = lines.filter((l) => l.last).map((l) => l.last!);
    const TYPE: Record<string, string> = { choice: 'один ответ', multi: 'несколько', match: 'соответствие', input: 'ввод ответа' };
    for (let i = 0; i < n; i++) {
      const ok = lastBy.filter((r) => r.details?.[i]?.ok).length;
      const pct = lastBy.length ? Math.round((ok / lastBy.length) * 100) : 0;
      const r = ws2.addRow([i + 1, TYPE[test.questions[i].type ?? 'choice'], maxQ[i], ok, lastBy.length, pct]);
      if (lastBy.length) r.getCell(6).fill = pctFill(pct);
    }
    ws2.columns.forEach((c) => { c.width = 15; c.alignment = { horizontal: 'center' }; });
    fname = safe(test.title) + (group ? ' ' + group : '');
  } else {
    // ── сводка: ученики × все тесты курса
    const track = url.searchParams.get('all') === 'g6' ? 'g6' : 'ent';
    const tracks = track === 'ent' ? ['mock', 'ent'] : ['g6'];
    const [{ data: ppl }, { data: ts }, { data: res }] = await Promise.all([
      supabase.from('profiles').select('id, full_name, class_name').eq('role', 'student').eq('status', 'approved').eq('track', track).order('full_name'),
      supabase.from('tests').select('id, title, track, questions, created_at, published').in('track', tracks).order('created_at'),
      supabase.from('test_results').select('user_id, test_id, score, max_score, details, created_at').in('track', tracks).order('created_at'),
    ]);
    const people = ((ppl ?? []) as P[]).filter((p) => !group || p.class_name === group);
    const ids = new Set(people.map((p) => p.id));
    const rows = ((res ?? []) as R[]).filter((r) => ids.has(r.user_id));
    const tests = ((ts ?? []) as T[]).filter((t) => t.published || rows.some((r) => r.test_id === t.id))
      .sort((a, b) => (a.track === b.track ? 0 : a.track === 'mock' ? -1 : 1));
    const best = new Map<string, R>();
    for (const r of rows) { const k = r.user_id + '|' + r.test_id, b = best.get(k); if (!b || r.score > b.score) best.set(k, r); }

    const ws = wb.addWorksheet('Сводка');
    ws.addRow(['№', 'Ученик', 'Группа', 'Сдано тестов', 'Средний %', ...tests.map((t) => (t.track === 'mock' ? '🏆 ' : '') + t.title)]);
    styleHead(ws);
    const lines = people.map((p) => {
      const cells = tests.map((t) => best.get(p.id + '|' + t.id));
      const done = cells.filter(Boolean) as R[];
      const avg = done.length ? Math.round(done.reduce((a, r) => a + (r.max_score ? r.score / r.max_score : 0), 0) / done.length * 100) : null;
      return { p, cells, done, avg };
    }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
    lines.forEach(({ p, cells, done, avg }, k) => {
      const r = ws.addRow([k + 1, p.full_name, p.class_name ?? '', done.length, avg ?? '—',
        ...cells.map((c, i) => (!c ? '' : tests[i].track === 'mock' ? c.score : (c.max_score ? Math.round((c.score / c.max_score) * 100) : 0)))]);
      if (avg !== null) r.getCell(5).fill = pctFill(avg);
      cells.forEach((c, i) => { if (c && c.max_score) r.getCell(6 + i).fill = pctFill(Math.round((c.score / c.max_score) * 100)); });
    });
    ws.columns.forEach((c, i) => { c.width = i === 1 ? 30 : i < 5 ? 11 : 14; c.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle', wrapText: i === 1 ? false : undefined }; });
    ws.getRow(1).height = 60;
    ws.addRow([]);
    ws.addRow(['', track === 'ent' ? '🏆 Пробные ЕНТ — баллы, остальные тесты — лучший результат в %.' : 'Лучший результат по каждому тесту в %.']).font = { italic: true, color: { argb: 'FF6B7280' } };

    const ws2 = wb.addWorksheet('Все попытки');
    ws2.addRow(['Ученик', 'Группа', 'Тест', 'Баллы', 'Из', '%', 'Дата']);
    styleHead(ws2); ws2.views = [{ state: 'frozen', ySplit: 1 }];
    const pm = new Map(people.map((p) => [p.id, p])), tm = new Map(tests.map((t) => [t.id, t]));
    for (const r of [...rows].reverse()) {
      const p = pm.get(r.user_id), t = tm.get(r.test_id);
      if (!p || !t) continue;
      const pct = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
      ws2.addRow([p.full_name, p.class_name ?? '', t.title, r.score, r.max_score, pct, when(r.created_at)]).getCell(6).fill = pctFill(pct);
    }
    ws2.columns = [30, 12, 40, 9, 9, 9, 18].map((w) => ({ width: w }));
    ws2.autoFilter = { from: 'A1', to: 'G1' };
    fname = (track === 'g6' ? '6 класс' : 'ЕНТ 11 класс') + (group ? ' ' + group : '') + ' ' + new Date().toLocaleDateString('ru-RU', { timeZone: 'Asia/Almaty' });
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="results.xlsx"; filename*=UTF-8''${encodeURIComponent(safe(fname) + '.xlsx')}`,
      'Cache-Control': 'no-store',
    },
  });
}
