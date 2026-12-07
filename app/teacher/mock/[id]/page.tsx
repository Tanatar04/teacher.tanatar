import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher, type Profile } from '@/lib/auth';
import { fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';

type D = { ok: boolean };

export default async function MockResults({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireTeacher();
  const [{ data: t }, { data: res }, { data: people }] = await Promise.all([
    supabase.from('tests').select('*').eq('id', id).maybeSingle(),
    supabase.from('test_results').select('user_id, score, max_score, details, created_at').eq('test_id', id).order('score', { ascending: false }),
    supabase.from('profiles').select('id, full_name, class_name').eq('role', 'student').eq('status', 'approved').eq('track', 'ent'),
  ]);
  if (!t) notFound();
  const rows = [...(res ?? [])].sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at));
  const n = t.questions.length;
  const right = Array.from({ length: n }, (_, i) => rows.filter((r) => (r.details as D[])?.[i]?.ok).length);
  const pctQ = right.map((c) => (rows.length ? Math.round((c / rows.length) * 100) : null));
  const color = (p: number | null) => p === null ? ['#F1F2F8', 'var(--muted)'] : p >= 75 ? ['#DCFCE7', '#166534'] : p >= 50 ? ['#FEF3C7', '#92400E'] : ['#FEE2E2', '#B91C1C'];
  const hard = pctQ.map((p, i) => ({ p, i })).filter((x) => x.p !== null && x.p < 50).sort((a, b) => a.p! - b.p!);
  const names = new Map(((people ?? []) as Profile[]).map((p) => [p.id, p]));
  const notTaken = ((people ?? []) as Profile[]).filter((p) => !rows.some((r) => r.user_id === p.id));
  const avg = rows.length ? (rows.reduce((a, r) => a + r.score, 0) / rows.length).toFixed(1) : '—';

  return (
    <Shell profile={profile} active="/teacher/mock">
      <div className="crumbs"><Link href="/teacher/mock">← Пробные ЕНТ</Link><span>·</span><span>{fmtDate(t.opens_at ?? t.created_at)}{t.due_at ? ` — ${fmtDate(t.due_at, true)}` : ''}</span></div>
      <div className="head" style={{ alignItems: 'center' }}>
        <h1>{t.title}</h1>
        <Link className="btn white outline" href={`/teacher/tests/edit?id=${t.id}`}>Изменить вариант</Link>
      </div>
      <div className="grid kpis" style={{ marginBottom: 24 }}>
        <div className="card kpi"><p className="muted small">Сдали</p><div className="v">{rows.length} <span className="muted" style={{ fontSize: 18 }}>из {names.size}</span></div></div>
        <div className="card kpi"><p className="muted small">Средний балл</p><div className="v">{avg} <span className="muted" style={{ fontSize: 18 }}>из {n}</span></div></div>
        <div className="card kpi"><p className="muted small">Лучший</p><div className="v">{rows[0]?.score ?? '—'}</div></div>
        <div className="card kpi" style={hard.length ? { background: '#FEF2F2' } : undefined}><p className="muted small">Трудных заданий (&lt;50%)</p><div className="v" style={hard.length ? { color: '#B91C1C' } : undefined}>{rows.length ? hard.length : '—'}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div><h2 style={{ fontSize: 18 }}>Карта заданий</h2><p className="muted small">Сколько процентов класса решили каждое задание</p></div>
          <div style={{ display: 'flex', gap: 12, fontSize: 13 }} className="muted">
            <span><i className="lg" style={{ background: '#DCFCE7' }} /> 75%+</span><span><i className="lg" style={{ background: '#FEF3C7' }} /> 50–74%</span><span><i className="lg" style={{ background: '#FEE2E2' }} /> меньше 50% — разобрать на уроке</span>
          </div>
        </div>
        <div className="heat">
          {pctQ.map((p, i) => { const [bg, fg] = color(p); return <div key={i} style={{ background: bg, color: fg }} title={t.questions[i]?.text}><b>{i + 1}</b><span>{p === null ? '—' : p + '%'}</span></div>; })}
        </div>
        {hard.length > 0 && <p className="small" style={{ marginTop: 14 }}><b>Стоит разобрать:</b> {hard.slice(0, 8).map((h) => `№${h.i + 1} (${h.p}%)`).join(', ')}</p>}
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <section className="card" style={{ flex: '2 1 480px' }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Рейтинг</h2>
          {rows.length === 0 ? <p className="muted">Ещё никто не сдал.</p> : (
            <table className="table"><thead><tr><th>#</th><th>Ученик</th><th>Балл</th><th>Сдан</th></tr></thead><tbody>
              {rows.map((r, i) => (
                <tr key={r.user_id}>
                  <td><b>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b></td>
                  <td><Link href={`/teacher/student/${r.user_id}`} style={{ fontWeight: 600 }}>{names.get(r.user_id)?.full_name ?? 'Ученик'}</Link> <span className="muted small">{names.get(r.user_id)?.class_name}</span></td>
                  <td><b>{r.score}</b> <span className="muted small">из {r.max_score}</span></td>
                  <td className="muted small">{fmtDate(r.created_at, true)}</td>
                </tr>
              ))}
            </tbody></table>
          )}
        </section>
        <section className="card" style={{ flex: '1 1 260px' }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Ещё не сдали · {notTaken.length}</h2>
          {notTaken.length === 0 ? <p className="muted small">Сдали все 🎉</p> : notTaken.map((p) => <div key={p.id} style={{ padding: '8px 0', borderTop: '1px solid #F0F1F7' }}>{p.full_name} <span className="muted small">{p.class_name}</span></div>)}
        </section>
      </div>
    </Shell>
  );
}
