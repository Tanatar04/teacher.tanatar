import Link from 'next/link';
import { requireTeacher } from '@/lib/auth';
import { fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';
import RenameTest from '@/components/RenameTest';
import Icon from '@/components/Icon';
import { resetResult, extendDue, rejectRetake } from '@/app/actions';

type Req = { id: number; user_id: string; test_id: string; reason: string; created_at: string; profiles: { full_name: string; class_name: string | null } | null; tests: { title: string; due_at: string | null } | null };
const localInput = (ms: number) => new Date(ms + 5 * 36e5).toISOString().slice(0, 16);
/** Срок по умолчанию для пересдачи: через 3 дня в 23:59 (или общий срок, если он позже). */
const defaultDue = (due: string | null) => {
  const d = new Date(Date.now() + 5 * 36e5 + 3 * 864e5); d.setUTCHours(23, 59, 0, 0);
  const ms = Math.max(d.getTime() - 5 * 36e5, due ? new Date(due).getTime() : 0);
  return localInput(ms);
};

type Row = { id: string; title: string; questions: unknown[]; published: boolean; opens_at: string | null; due_at: string | null; created_at: string };

export default async function TeacherMock({ searchParams }: { searchParams: Promise<{ reset?: string; ext?: string; rej?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const { data: reqData } = await supabase.from('retake_requests').select('id, user_id, test_id, reason, created_at, profiles(full_name, class_name), tests(title, due_at)').eq('status', 'pending').order('created_at');
  const reqs = (reqData ?? []) as unknown as Req[];
  const { data: reqRes } = reqs.length ? await supabase.from('test_results').select('user_id, test_id, score, max_score').in('test_id', [...new Set(reqs.map((r) => r.test_id))]) : { data: [] };
  const resOf = (r: Req) => (reqRes ?? []).find((x) => x.user_id === r.user_id && x.test_id === r.test_id);
  const [{ data }, { data: res }, { count: students }] = await Promise.all([
    supabase.from('tests').select('id, title, questions, published, opens_at, due_at, created_at').eq('track', 'mock'),
    supabase.from('test_results').select('test_id, score, max_score').eq('track', 'mock'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('status', 'approved').eq('track', 'ent'),
  ]);
  const tests = ((data ?? []) as Row[]).sort((a, b) => (b.opens_at ?? b.created_at).localeCompare(a.opens_at ?? a.created_at));
  const agg = new Map<string, { n: number; sum: number; best: number; max: number }>();
  for (const r of res ?? []) {
    const a = agg.get(r.test_id) ?? { n: 0, sum: 0, best: 0, max: r.max_score };
    a.n++; a.sum += r.score; a.best = Math.max(a.best, r.score); agg.set(r.test_id, a);
  }
  const now = Date.now();
  const status = (t: Row) => !t.published ? ['Черновик', 'dashed'] : t.opens_at && new Date(t.opens_at).getTime() > now ? ['Запланирован', 'orange'] : t.due_at && new Date(t.due_at).getTime() < now ? ['Завершён', ''] : ['Идёт сейчас', 'green'];
  const upcoming = tests.find((t) => t.published && t.opens_at && new Date(t.opens_at).getTime() > now);

  return (
    <Shell profile={profile} active="/teacher/mock">
      <div className="head" style={{ alignItems: 'center' }}>
        <div><h1>Пробные ЕНТ</h1><p className="muted">Еженедельные варианты для 11 класса · каждый сдаётся один раз</p></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn white outline" href="/teacher/export?all=ent" download>📊 Сводка в Excel</a>
          <Link className="btn" href="/teacher/tests/edit?track=mock">+ Новый вариант</Link>
        </div>
      </div>

 {sp.reset && <div className="alert ok">✓ Результат обнулён — ученик может сдать вариант заново.</div>}
      {sp.ext && <div className="alert ok">✓ Ученику дан личный срок.</div>}
      {sp.rej && <div className="alert ok">Заявка отклонена.</div>}
      {sp.err && <div className="alert err">Не получилось: {sp.err}{sp.err.includes('function') ? ' — выполните файл 012_retakes.sql в Supabase.' : ''}</div>}

      {reqs.length > 0 && (
        <div className="card" style={{ marginBottom: 24, borderLeft: '5px solid #F59E0B' }}>
          <h2 style={{ fontSize: 18 }}>🙋 Заявки на пересдачу <span className="badge red" style={{ verticalAlign: 'middle' }}>{reqs.length}</span></h2>
          <p className="muted small" style={{ marginBottom: 8 }}>Ученики просят ещё один шанс. «Обнулить» — старый результат удаляется, ученик сдаёт вариант заново до указанной даты.</p>
          {reqs.map((r) => {
            const res = resOf(r);
            const needDue = !!r.tests?.due_at;
            return (
              <div key={r.id} className="req-row">
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <Link href={`/teacher/student/${r.user_id}`} style={{ fontWeight: 700 }}>{r.profiles?.full_name ?? 'Ученик'}</Link> <span className="muted small">{r.profiles?.class_name}</span>
                  <div className="small"><Link className="link" href={`/teacher/mock/${r.test_id}`}>{r.tests?.title}</Link> · {res ? <>сдал(а): <b>{res.score}/{res.max_score}</b></> : <span style={{ color: 'var(--red)' }}>не успел(а) сдать</span>}</div>
                  {r.reason && <div className="small" style={{ marginTop: 4 }}>«{r.reason}»</div>}
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{fmtDate(r.created_at, true)}</div>
                </div>
                <div className="req-actions">
                  <form action={res ? resetResult : extendDue} className="req-actions">
                    <input type="hidden" name="user_id" value={r.user_id} /><input type="hidden" name="test_id" value={r.test_id} /><input type="hidden" name="back" value="/teacher/mock" />
                    {needDue && <label className="muted small" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>до <input className="input" type="datetime-local" name="due" defaultValue={defaultDue(r.tests!.due_at)} required /></label>}
                    <button className="btn sm green">{res ? 'Обнулить и разрешить' : 'Дать срок'}</button>
                  </form>
                  <form action={rejectRetake}><input type="hidden" name="id" value={r.id} /><button className="btn sm ghost">Отклонить</button></form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="card navy" style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', marginBottom: 24 }}>
        <span style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(255,255,255,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="clock" size={26} color="#FCD34D" /></span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <span className="eyebrow" style={{ color: '#A5B4FC' }}>Следующий вариант</span>
          <b style={{ display: 'block', fontFamily: 'Manrope', fontSize: 20, marginTop: 4 }}>{upcoming ? `${upcoming.title} · откроется ${fmtDate(upcoming.opens_at, true)}` : 'Не запланирован'}</b>
          <span style={{ color: '#C7CAE8', fontSize: 14 }}>Создайте вариант и укажите дату — он сам появится у учеников в нужное время.</span>
        </div>
        <Link className="btn white" style={{ color: 'var(--navy)' }} href="/teacher/tests/edit?track=mock">Запланировать</Link>
      </div>

      <div className="card">
        {tests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36 }}>
            <div style={{ fontSize: 44 }}>🏆</div>
            <h3 style={{ fontSize: 20, margin: '8px 0 6px' }}>Вариантов пока нет</h3>
            <p className="muted" style={{ marginBottom: 18 }}>Создайте первый пробный ЕНТ: вручную или вставкой текста из Word.</p>
            <Link className="btn" href="/teacher/tests/edit?track=mock">+ Создать вариант</Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Вариант</th><th>Даты</th><th>Статус</th><th>Сдали</th><th>Средний балл</th><th>Лучший</th><th></th></tr></thead>
              <tbody>
                {tests.map((t) => {
                  const a = agg.get(t.id), [st, cls] = status(t);
                  return (
                    <tr key={t.id}>
                      <td><Link href={`/teacher/mock/${t.id}`} style={{ fontWeight: 600, color: 'var(--accent-ink)' }}>{t.title}</Link> <RenameTest id={t.id} title={t.title} /><span className="muted small" style={{ display: 'block' }}>{t.questions.length} заданий</span></td>
                      <td className="muted small">{fmtDate(t.opens_at ?? t.created_at)}{t.due_at ? ` — ${fmtDate(t.due_at)}` : ''}</td>
                      <td><span className={'chip ' + cls}>{st}</span></td>
                      <td>{a?.n ?? 0} <span className="muted small">из {students ?? 0}</span></td>
                      <td>{a ? <b>{(a.sum / a.n).toFixed(1)}</b> : '—'} {a && <span className="muted small">из {a.max}</span>}</td>
                      <td>{a ? a.best : '—'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}><Link className="link" href={`/teacher/mock/${t.id}`}>Результаты и срок</Link> · <Link className="link" href={`/teacher/tests/edit?id=${t.id}`}>Изменить</Link> · <a className="link" href={`/teacher/export?test=${t.id}`} download>Excel</a></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}
