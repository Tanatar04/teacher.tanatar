import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher, type Profile } from '@/lib/auth';
import { getDoneSet, summarize, pct } from '@/lib/progress';
import { getResults, scoreColor, byLevel, type TestInfo } from '@/lib/tests';
import Shell from '@/components/Shell';
import Icon from '@/components/Icon';
import { getGroups } from '@/lib/groups';
import { updateStudent } from '@/app/actions';
import Avatar from '@/components/Avatar';

export default async function StudentProgress({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ s?: string; edit?: string; saved?: string; err?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const st = data as Profile;
  const track = st.track === 'g6' ? 'g6' : 'ent';
  const [done, results, { data: testRows }] = await Promise.all([
    getDoneSet(supabase, id), getResults(supabase, id, track),
    supabase.from('tests').select('id, unit_id, title, questions, track').eq('track', track).eq('published', true).order('created_at'),
  ]);
  const { data: mockRows } = track === 'ent'
    ? await supabase.from('test_results').select('test_id, score, max_score, created_at, tests(title)').eq('user_id', id).eq('track', 'mock').order('created_at')
    : { data: [] as never[] };
  const { data: ms } = await supabase.rpc('mistakes_stat', { p_user: id });
  const mist = ms as { open: number; fixed: number } | null;
  const allGroups = await getGroups(supabase);
  const groups = allGroups.filter((x) => x.track === track);
  const tests: TestInfo[] = (testRows ?? []).map((t) => ({ id: t.id, unit_id: t.unit_id, title: t.title, question_count: t.questions.length }));
  const testsByUnit = new Map<string, TestInfo[]>();
  for (const t of tests) testsByUnit.set(t.unit_id, [...(testsByUnit.get(t.unit_id) ?? []), t]);
  for (const list of testsByUnit.values()) list.sort(byLevel);
  const bests = [...results.byTest.values()];
  const avg = bests.length ? Math.round(bests.reduce((a, b) => a + b.percent, 0) / bests.length) : null;
  const sumScore = bests.reduce((a, b) => a + b.score, 0), sumMax = bests.reduce((a, b) => a + b.max, 0);
  const weakCount = bests.filter((b) => b.percent < 50).length;
  const unitAvg = (unit: string) => {
    const ps = (testsByUnit.get(unit) ?? []).map((t) => results.byTest.get(t.id)?.percent).filter((x): x is number => x !== undefined);
    return ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length) : null;
  };

  const s = summarize(done);
  const sel = s.sections.find((x) => x.num === sp.s) ?? s.sections.find((x) => x.percent < 100) ?? s.sections[0];
  const secAvg = (lessonIds: string[]) => {
    const ps = lessonIds.map(unitAvg).filter((x): x is number => x !== null);
    return ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length) : null;
  };

  return (
    <Shell profile={profile} active="/teacher">
      <div className="crumbs"><Link href={`/teacher?t=${track}`}>← Все ученики</Link></div>
      <div className="head" style={{ alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar avatar={st.avatar} name={st.full_name} size={60} />
          <div><h1>{st.full_name || 'Без имени'}</h1><p className="muted">{track === 'g6' ? '6 класс' : 'ЕНТ · 11 класс'}{st.class_name ? ' · ' + st.class_name : ''}</p></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn" href={`/teacher/student/${id}/profile`}>👤 Профиль ученика</Link>
          <a className="btn white outline" href={`/teacher/student/${id}?edit=1`}>✏️ Изменить данные</a>
        </div>
      </div>

      {sp.saved && <div className="alert ok">✓ Данные ученика сохранены.</div>}
      {sp.edit && (
        <form action={updateStudent} className="card edit-student">
          <input type="hidden" name="id" value={st.id} />
          <h2 style={{ fontSize: 18, marginBottom: 14 }}>✏️ Данные ученика</h2>
          {sp.err && <div className="alert err">{sp.err === 'name' ? 'Введите имя ученика.' : 'Не удалось сохранить: ' + sp.err}</div>}
          <div className="edit-grid">
            <div className="field"><label>Имя и фамилия</label><input className="input" name="full_name" defaultValue={st.full_name} required maxLength={80} /></div>
            <div className="field"><label>Курс</label>
              <select className="input" name="track" defaultValue={track}>
                <option value="ent">ЕНТ · 11 класс</option><option value="g6">6 класс</option>
              </select>
            </div>
            <div className="field"><label>Группа / класс</label>
              <input className="input" name="class_name" defaultValue={st.class_name ?? ''} list="group-list" maxLength={40} placeholder="Например: МГР или 6А" />
              <datalist id="group-list">{allGroups.map((g) => <option key={g.id} value={g.name}>{g.track === 'g6' ? '6 класс' : 'ЕНТ'}</option>)}</datalist>
              <span className="muted" style={{ fontSize: 12 }}>Выберите из списка или впишите свой вариант</span>
            </div>
            <div className="field"><label>Телефон</label><input className="input" name="phone" defaultValue={st.phone ?? ''} inputMode="tel" maxLength={30} /></div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn">Сохранить</button>
            <Link className="btn ghost" href={`/teacher/student/${id}`}>Отмена</Link>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>Если сменить курс, ученик увидит другой кабинет (ЕНТ или 6 класс). Его прошлые результаты сохранятся.</p>
        </form>
      )}

      <div className="grid kpis" style={{ marginBottom: 24 }}>
        <div className="card kpi"><p className="muted small">Общий балл по тестам</p><div className="v" style={avg !== null ? { color: avg >= 80 ? '#15803D' : avg >= 50 ? '#B45309' : '#B91C1C' } : undefined}>{avg === null ? '—' : avg + '%'}</div></div>
        <div className="card kpi"><p className="muted small">Сумма баллов</p><div className="v">{sumScore} <span className="muted" style={{ fontSize: 18 }}>из {sumMax}</span></div></div>
        <div className="card kpi"><p className="muted small">Тестов сдано</p><div className="v">{results.byTest.size} <span className="muted" style={{ fontSize: 18 }}>из {tests.length}</span></div></div>
        {track === 'ent'
          ? <div className="card kpi"><p className="muted small">Уроков пройдено</p><div className="v">{s.done} <span className="muted" style={{ fontSize: 18 }}>из {s.total}</span></div></div>
          : <div className="card kpi" style={weakCount ? { background: '#FEF2F2' } : undefined}><p className="muted small">Нужно повторить</p><div className="v" style={weakCount ? { color: '#B91C1C' } : undefined}>{weakCount}</div></div>}
        {mist && <div className="card kpi"><p className="muted small">Работа над ошибками</p><div className="v"><span style={{ color: '#15803D' }}>{mist.fixed}</span> <span className="muted" style={{ fontSize: 18 }}>исправлено · {mist.open} осталось</span></div></div>}
      </div>

      {track === 'ent' && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Пробные ЕНТ</h2>
          {!mockRows?.length ? <p className="muted small">Ещё не сдавал(а) пробные ЕНТ.</p> : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {mockRows.map((r) => {
                const p = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
                const title = (r.tests as unknown as { title: string } | null)?.title ?? 'Вариант';
                return <Link key={r.test_id} href={`/teacher/mock/${r.test_id}`} className={'chip ' + scoreColor(p)} style={{ padding: '8px 12px', fontSize: 13 }}>{title}: {r.score}/{r.max_score}</Link>;
              })}
            </div>
          )}
        </div>
      )}

      {track === 'g6' ? (
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Результаты по тестам</h2>
          {tests.length === 0 ? <p className="muted">Тестов для 6 класса пока нет.</p> : (
            <table className="table"><thead><tr><th>Тест</th><th>Попыток</th><th style={{ textAlign: 'right' }}>Лучший балл</th></tr></thead><tbody>
              {[...tests].reverse().map((t) => {
                const b = results.byTest.get(t.id);
                return <tr key={t.id}><td style={{ fontWeight: 600 }}>{t.title}</td><td className="muted">{b?.tries ?? 0}</td><td style={{ textAlign: 'right' }}>{b ? <span className={'chip ' + scoreColor(b.percent)}>{b.score}/{b.max} · {b.percent}%</span> : <span className="chip dashed">Не решал(а)</span>}</td></tr>;
              })}
            </tbody></table>
          )}
        </div>
      ) : (
        <div className="grid two-col" style={{ gridTemplateColumns: '320px 1fr', gap: 24, alignItems: 'start' }}>
          <div className="grid" style={{ gap: 10 }}>
            {s.sections.map((x) => {
              const a = secAvg(x.lessons.map((l) => l.id));
              return (
                <Link key={x.num} href={`/teacher/student/${id}?s=${x.num}`} className={'sec-btn' + (x.num === sel.num ? ' on' : '')}>
                  <span className="sec-num">{x.num}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 15 }}>{x.name}</b>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}><span className="bar" style={{ flex: 1, height: 5 }}><span className={x.percent === 100 ? 'full' : ''} style={{ width: x.percent + '%' }} /></span><span className="muted" style={{ fontSize: 12 }}>{x.percent}%</span></span>
                  </span>
                  {a !== null && <span className={'chip ' + scoreColor(a)}>{a}%</span>}
                </Link>
              );
            })}
          </div>
          <div className="grid" style={{ gap: 20 }}>
            {sel.topics.map((t) => {
              const d = t.lessons.filter((l) => done.has(l.id)).length;
              const ta = secAvg(t.lessons.map((l) => l.id));
              return (
                <div key={t.num} className="topic">
                  <div className="topic-head">
                    <span className="chip">Тема {t.num}</span><h3>{t.name}</h3>
                    <span className="muted small">{d}/{t.lessons.length} уроков</span>
                    {ta !== null && <span className={'chip ' + scoreColor(ta)}>ср. {ta}%</span>}
                  </div>
                  <div className="topic-body">
                    {t.lessons.map((l) => {
                      const lt = testsByUnit.get(l.id) ?? [];
                      return (
                        <div key={l.id} className="lesson-row">
                          <span className={'dot' + (done.has(l.id) ? ' done' : '')}>{done.has(l.id) ? <Icon name="check" size={16} width={3} /> : l.n}</span>
                          <span style={{ flex: 1 }}>{l.name}</span>
                          {lt.length === 0 ? <span className="muted small">нет теста</span> : lt.map((x) => {
                            const b = results.byTest.get(x.id);
                            return b ? <span key={x.id} className={'chip ' + scoreColor(b.percent)} title={x.title}>{b.score}/{b.max} · {b.tries} поп.</span> : <span key={x.id} className="chip dashed" title={x.title}>не решал(а)</span>;
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Shell>
  );
}
