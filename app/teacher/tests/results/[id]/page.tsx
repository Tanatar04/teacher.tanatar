import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher, type Profile } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import { fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';
import { resetResult, resetAllResults } from '@/app/actions';
import ConfirmButton from '@/components/ConfirmButton';

/** Результаты одного обычного теста (11 или 6 класс): кто сдал, сколько баллов, обнуление для пересдачи. */
export default async function TestResults({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reset?: string; resetall?: string; err?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const { data: t } = await supabase.from('tests').select('id, track, unit_id, title, questions').eq('id', id).maybeSingle();
  if (!t) notFound();
  const track = t.track === 'g6' ? 'g6' : 'ent';
  const [{ data: res }, { data: people }] = await Promise.all([
    supabase.from('test_results').select('user_id, score, max_score, created_at').eq('test_id', id),
    supabase.from('profiles').select('id, full_name, class_name').eq('role', 'student').eq('status', 'approved').eq('track', track).order('full_name'),
  ]);
  const rows = [...(res ?? [])].sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at));
  const names = new Map(((people ?? []) as Profile[]).map((p) => [p.id, p]));
  const notTaken = ((people ?? []) as Profile[]).filter((p) => !rows.some((r) => r.user_id === p.id));
  const lesson = track === 'ent' ? getLesson(t.unit_id) : null;
  const back = `/teacher/tests/results/${id}`;
  const listHref = track === 'g6' ? '/teacher/tests?t=g6' : `/teacher/tests?t=ent${lesson ? '&s=' + lesson.sectionNum : ''}`;
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + (r.max_score ? (r.score / r.max_score) * 100 : 0), 0) / rows.length) : null;

  return (
    <Shell profile={profile} active="/teacher/tests">
      <div className="crumbs"><Link href={listHref}>← Тесты</Link>{lesson && <><span>·</span><span>Тема {lesson.topicNum} · {lesson.name}</span></>}</div>
      <div className="head" style={{ alignItems: 'center' }}>
        <h1>{t.title}</h1>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {rows.length > 0 && <a className="btn green" href={`/teacher/export?test=${t.id}`} download>📊 Скачать Excel</a>}
          <Link className="btn white outline" href={`/teacher/tests/edit?id=${t.id}`}>Изменить тест</Link>
        </div>
      </div>
      {sp.reset && <div className="alert ok">✓ Результат обнулён — ученик может сдать тест заново.</div>}
      {sp.resetall && <div className="alert ok">✓ Обнулено результатов: {sp.resetall}. Все эти ученики могут сдать тест заново.</div>}
      {sp.err && <div className="alert err">Не получилось: {sp.err}{sp.err.includes('function') ? ' — выполните файл 012_retakes.sql в Supabase.' : ''}</div>}

      <div className="grid kpis" style={{ marginBottom: 24 }}>
        <div className="card kpi"><p className="muted small">Сдали</p><div className="v">{rows.length} <span className="muted" style={{ fontSize: 18 }}>из {names.size}</span></div></div>
        <div className="card kpi"><p className="muted small">Средний результат</p><div className="v">{avg === null ? '—' : avg + '%'}</div></div>
        <div className="card kpi"><p className="muted small">Заданий</p><div className="v">{(t.questions as unknown[]).length}</div></div>
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <section className="card" style={{ flex: '2 1 480px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
            <h2 style={{ fontSize: 18 }}>Кто сдал</h2>
            {rows.length > 0 && (
              <form action={resetAllResults}>
                <input type="hidden" name="test_id" value={t.id} /><input type="hidden" name="back" value={back} />
                <ConfirmButton className="btn sm danger" text={`Обнулить результаты ВСЕХ учеников (${rows.length}) по тесту «${t.title}»? Все они смогут сдать тест заново. Старые баллы удалятся.`}>↺ Обнулить всем</ConfirmButton>
              </form>
            )}
          </div>
          <p className="muted small" style={{ marginBottom: 10 }}>«Обнулить» — результат ученика удаляется, и он может сдать тест ещё раз.</p>
          {rows.length === 0 ? <p className="muted">Ещё никто не сдал.</p> : (
            <table className="table"><thead><tr><th>#</th><th>Ученик</th><th>Балл</th><th>Сдан</th><th></th></tr></thead><tbody>
              {rows.map((r, i) => (
                <tr key={r.user_id}>
                  <td><b>{i + 1}</b></td>
                  <td><Link href={`/teacher/student/${r.user_id}`} style={{ fontWeight: 600 }}>{names.get(r.user_id)?.full_name ?? 'Ученик'}</Link> <span className="muted small">{names.get(r.user_id)?.class_name}</span></td>
                  <td><b>{r.score}</b> <span className="muted small">из {r.max_score}</span></td>
                  <td className="muted small">{fmtDate(r.created_at, true)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <form action={resetResult}>
                      <input type="hidden" name="user_id" value={r.user_id} /><input type="hidden" name="test_id" value={t.id} /><input type="hidden" name="back" value={back} />
                      <ConfirmButton className="row-act" text={`Обнулить результат ${names.get(r.user_id)?.full_name ?? 'ученика'} (${r.score} из ${r.max_score})? Ученик сможет сдать тест заново.`}>↺ Обнулить</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody></table>
          )}
        </section>
        <section className="card" style={{ flex: '1 1 260px' }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Ещё не сдали · {notTaken.length}</h2>
          {notTaken.length === 0 ? <p className="muted small">Сдали все 🎉</p> : notTaken.map((p) => (
            <div key={p.id} style={{ padding: '8px 0', borderTop: '1px solid #F0F1F7' }}>{p.full_name} <span className="muted small">{p.class_name}</span></div>
          ))}
        </section>
      </div>
    </Shell>
  );
}
