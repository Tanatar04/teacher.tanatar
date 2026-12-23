import Link from 'next/link';
import { requireTeacher } from '@/lib/auth';
import { fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';
import RenameTest from '@/components/RenameTest';
import DeleteTests from '@/components/DeleteTests';
import Icon from '@/components/Icon';
import RetakeRequests, { RetakeFlash } from '@/components/RetakeRequests';

type Row = { id: string; title: string; questions: unknown[]; published: boolean; opens_at: string | null; due_at: string | null; created_at: string };

export default async function TeacherMock({ searchParams }: { searchParams: Promise<{ reset?: string; ext?: string; rej?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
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

 <RetakeFlash sp={sp} />

      <RetakeRequests supabase={supabase} mock back="/teacher/mock" />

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
                      <td><Link href={`/teacher/mock/${t.id}`} style={{ fontWeight: 600, color: 'var(--accent-ink)' }}>{t.title}</Link> <RenameTest id={t.id} title={t.title} /> <DeleteTests ids={[t.id]} what={t.title} /><span className="muted small" style={{ display: 'block' }}>{t.questions.length} заданий</span></td>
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
