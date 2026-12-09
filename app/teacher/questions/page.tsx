import Link from 'next/link';
import { requireTeacher } from '@/lib/auth';
import { fmtDate } from '@/lib/mock';
import { LETTERS, type PublicQ, type Question } from '@/lib/tests';
import { resolveFlags } from '@/app/actions';
import Shell from '@/components/Shell';
import QuestionBody from '@/components/QuestionBody';
import MathText from '@/components/MathText';
import Avatar from '@/components/Avatar';

type Flag = { user_id: string; test_id: string; q_index: number; note: string; created_at: string; resolved_at: string | null; profiles: { full_name: string; class_name: string | null; avatar: string | null } | null };
type T = { id: string; title: string; track: string; questions: Question[] };

const rightAnswer = (q: Question) => {
  const opt = (i: number) => `${LETTERS[i]}) ${q.options?.[i] ?? '—'}`;
  if (q.type === 'input') return (q.answer ?? '').split(';')[0];
  if (q.type === 'multi') return ([] as number[]).concat(q.correct ?? []).map(opt).join(';  ');
  if (q.type === 'match') return ([] as number[]).concat(q.correct ?? []).map((c, k) => `${LETTERS[k]} → ${q.options?.[c] ?? '—'}`).join(';  ');
  return opt(Number(q.correct ?? 0));
};
const TRACK: Record<string, string> = { ent: 'ЕНТ', mock: 'Пробный ЕНТ', g6: '6 класс' };

export default async function Questions({ searchParams }: { searchParams: Promise<{ f?: string; done?: string }> }) {
  const sp = await searchParams;
  const resolved = sp.f === 'done';
  const { supabase, profile } = await requireTeacher();
  let q = supabase.from('question_flags').select('user_id, test_id, q_index, note, created_at, resolved_at, profiles(full_name, class_name, avatar)').order('created_at', { ascending: false });
  q = resolved ? q.not('resolved_at', 'is', null).gte('resolved_at', new Date(Date.now() - 30 * 864e5).toISOString()) : q.is('resolved_at', null);
  const { data, error } = await q;
  const flags = (data ?? []) as unknown as Flag[];
  const ids = [...new Set(flags.map((f) => f.test_id))];
  const { data: ts } = ids.length ? await supabase.from('tests').select('id, title, track, questions').in('id', ids) : { data: [] };
  const tests = new Map(((ts ?? []) as T[]).map((t) => [t.id, t]));
  const groups = new Map<string, { test: T; idx: number; flags: Flag[]; last: string }>();
  for (const f of flags) {
    const t = tests.get(f.test_id); if (!t || !t.questions[f.q_index]) continue;
    const k = f.test_id + ':' + f.q_index;
    const g = groups.get(k) ?? { test: t, idx: f.q_index, flags: [], last: f.created_at };
    g.flags.push(f); if (f.created_at > g.last) g.last = f.created_at; groups.set(k, g);
  }
  const list = [...groups.values()].sort((a, b) => b.flags.length - a.flags.length || b.last.localeCompare(a.last));

  return (
    <Shell profile={profile} active="/teacher/questions">
      <div className="head">
        <div><h1>Вопросы учеников</h1><p className="muted">Задачи, которые ученики отметили «Не понял». Сверху — те, что не поняли больше всего учеников.</p></div>
      </div>
      {sp.done && <div className="alert ok">✓ Отмечено как разобранное — ученики увидят это у себя.</div>}
      {error && <div className="alert err">Раздел ещё не подключён: выполните файл <b>014_flags.sql</b> в Supabase.</div>}
      <div className="tabs">
        <Link href="/teacher/questions" className={!resolved ? 'on' : ''}>Нужно разобрать</Link>
        <Link href="/teacher/questions?f=done" className={resolved ? 'on' : ''}>Разобранные (30 дней)</Link>
      </div>
      {list.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
          <div style={{ fontSize: 44 }}>{resolved ? '📭' : '🎉'}</div>
          <h3 style={{ fontSize: 20, margin: '8px 0 4px' }}>{resolved ? 'Пока ничего не разобрано' : 'Непонятых задач нет'}</h3>
          <p className="muted">{resolved ? '' : 'Когда ученик нажмёт «Не понял задачу», она появится здесь.'}</p>
        </div>
      ) : (
        <div className="grid" style={{ gap: 16, maxWidth: 900 }}>
          {list.map((g) => {
            const qq = g.test.questions[g.idx];
            const pub: PublicQ = { type: qq.type ?? 'choice', text: qq.text, options: qq.options ?? [], figure: qq.figure ?? null, context: qq.context ?? null, rows: qq.rows ?? null };
            return (
              <section key={g.test.id + g.idx} className="card qf-card">
                <div className="qf-head">
                  <span className="chip">№{g.idx + 1}</span>
                  <Link className="link" href={g.test.track === 'mock' ? `/teacher/mock/${g.test.id}` : `/teacher/tests/edit?id=${g.test.id}`} style={{ fontWeight: 600 }}>{g.test.title}</Link>
                  <span className="chip dashed">{TRACK[g.test.track] ?? g.test.track}</span>
                  <span style={{ flex: 1 }} />
                  <span className={'chip ' + (resolved ? 'green' : 'red')}>🙋 {g.flags.length} {g.flags.length === 1 ? 'ученик' : g.flags.length < 5 ? 'ученика' : 'учеников'}</span>
                </div>
                <QuestionBody q={pub} big={false} ctxOpen={false} />
                <div className="review-ans"><div>Правильный ответ: <MathText className="right" text={rightAnswer(qq)} /></div></div>
                <div className="qf-people">
                  {g.flags.map((f) => (
                    <div key={f.user_id} className="qf-person">
                      <Avatar avatar={f.profiles?.avatar} name={f.profiles?.full_name} size={30} />
                      <div style={{ minWidth: 0 }}>
                        <Link href={`/teacher/student/${f.user_id}`} style={{ fontWeight: 600 }}>{f.profiles?.full_name ?? 'Ученик'}</Link> <span className="muted small">{f.profiles?.class_name} · {fmtDate(f.created_at, true)}</span>
                        {f.note && <div className="qf-note">«{f.note}»</div>}
                      </div>
                    </div>
                  ))}
                </div>
                {!resolved && (
                  <form action={resolveFlags} style={{ marginTop: 14 }}>
                    <input type="hidden" name="test_id" value={g.test.id} /><input type="hidden" name="idx" value={g.idx} />
                    <button className="btn green sm">✓ Разобрали</button>
                    <span className="muted small" style={{ marginLeft: 10 }}>Ученики увидят «Учитель разобрал эту задачу»</span>
                  </form>
                )}
              </section>
            );
          })}
        </div>
      )}
    </Shell>
  );
}
