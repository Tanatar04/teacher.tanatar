import Link from 'next/link';
import { requireTeacher, type Profile } from '@/lib/auth';
import { LESSONS, TOPICS, getLesson } from '@/lib/course';
import { pct } from '@/lib/progress';
import { setStudentStatus } from '@/app/actions';
import Shell from '@/components/Shell';
import InstallApp from '@/components/InstallApp';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import { getGroups } from '@/lib/groups';
import { getFeed, seenAt } from '@/lib/feed';

const initials = (n: string) => (n || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
function ago(iso?: string) {
  if (!iso) return 'ещё не заходил(а)';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d < 5 ? `${d} дня назад` : `${d} дней назад`;
}
const badge = (p: number) => (p >= 80 ? 'green' : p >= 50 ? 'orange' : 'red');

function Approve({ id, status }: { id: string; status: string }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Link className="sq-btn edit" href={`/teacher/student/${id}?edit=1`} title="Изменить имя и класс">✏️</Link>
      {status !== 'rejected' && <form action={setStudentStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="rejected" /><button className="sq-btn no" title={status === 'approved' ? 'Закрыть доступ' : 'Отклонить'}>✕</button></form>}
      {status !== 'approved' && <form action={setStudentStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="approved" /><button className="sq-btn yes" title="Одобрить"><Icon name="check" size={16} width={3} /></button></form>}
    </div>
  );
}

export default async function TeacherHome({ searchParams }: { searchParams: Promise<{ t?: string; q?: string; g?: string }> }) {
  const sp = await searchParams;
  const track = sp.t === 'g6' ? 'g6' : 'ent';
  const { supabase, profile } = await requireTeacher();
  const [groups, { data: people }, { data: progress }, { data: results }, { count: g6Tests }] = await Promise.all([
    getGroups(supabase),
    supabase.from('profiles').select('*').eq('role', 'student').order('created_at', { ascending: false }),
    supabase.from('lesson_progress').select('user_id, completed_at'),
    supabase.from('test_results').select('user_id, lesson_id, test_id, score, max_score, created_at, track'),
    supabase.from('tests').select('id', { count: 'exact', head: true }).eq('track', 'g6').eq('published', true),
  ]);
  const [feed, seen] = await Promise.all([getFeed(supabase, profile.id, { limit: 6 }), seenAt(profile)]);
  const all = (people ?? []) as Profile[];
  const pending = all.filter((s) => s.status === 'pending');
  const rejected = all.filter((s) => s.status === 'rejected');
  const approvedAll = all.filter((s) => s.status === 'approved');
  const q = (sp.q ?? '').toLowerCase().trim();
  const g = sp.g ?? '';
  const students = approvedAll.filter((s) => (s.track ?? 'ent') === track && (!g || s.class_name === g) && (!q || s.full_name.toLowerCase().includes(q) || s.class_name.toLowerCase().includes(q)));
  const trackGroups = [...new Set([...groups.filter((x) => x.track === track).map((x) => x.name), ...approvedAll.filter((s) => (s.track ?? 'ent') === track && s.class_name).map((s) => s.class_name)])].sort();
  const qs = (o: Record<string, string>) => '/teacher?' + new URLSearchParams({ t: track, ...(g ? { g } : {}), ...o }).toString();

  const lessonsDone = new Map<string, number>(), last = new Map<string, string>();
  const touch = (u: string, at: string) => { if (!last.has(u) || at > last.get(u)!) last.set(u, at); };
  for (const r of progress ?? []) { lessonsDone.set(r.user_id, (lessonsDone.get(r.user_id) ?? 0) + 1); touch(r.user_id, r.completed_at); }
  // лучший результат каждого ученика по каждому тесту
  const best = new Map<string, Map<string, number>>();
  for (const r of results ?? []) {
    touch(r.user_id, r.created_at);
    if (!r.test_id) continue;
    const m = best.get(r.user_id) ?? new Map();
    m.set(r.test_id, Math.max(m.get(r.test_id) ?? 0, pct(r.score, r.max_score)));
    best.set(r.user_id, m);
  }
  const avgOf = (u: string) => { const m = best.get(u); if (!m?.size) return null; return Math.round([...m.values()].reduce((a, b) => a + b, 0) / m.size); };
  const trackStudents = approvedAll.filter((s) => (s.track ?? 'ent') === track && (!g || s.class_name === g));
  const avgs = trackStudents.map((s) => avgOf(s.id)).filter((x): x is number => x !== null);
  const classAvg = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null;
  const week = Date.now() - 7 * 864e5;
  const active = trackStudents.filter((s) => last.has(s.id) && new Date(last.get(s.id)!).getTime() > week).length;

  // слабые темы ЕНТ: средний % по всем попыткам
  const topicAgg = new Map<string, { sum: number; n: number }>();
  for (const r of results ?? []) {
    const l = r.track !== 'g6' ? getLesson(r.lesson_id) : null;
    if (!l) continue;
    const a = topicAgg.get(l.topicNum) ?? { sum: 0, n: 0 };
    a.sum += pct(r.score, r.max_score); a.n++; topicAgg.set(l.topicNum, a);
  }
  const weak = [...topicAgg.entries()].map(([num, a]) => ({ name: TOPICS.find((t) => t.num === num)?.name ?? num, p: Math.round(a.sum / a.n) })).sort((a, b) => a.p - b.p).slice(0, 4);
  const entN = approvedAll.filter((s) => (s.track ?? 'ent') === 'ent').length;

  return (
    <Shell profile={profile} active="/teacher">
      <InstallApp />
      <div className="head" style={{ alignItems: 'center' }}>
        <div><h1>Обзор учеников</h1><p className="muted">Результаты, активность и заявки на доступ</p></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn white outline" href={`/teacher/export?all=${track}${g ? '&g=' + encodeURIComponent(g) : ''}`} download>📊 Excel{g ? ' · ' + g : ''}</a>
          <Link className="btn white outline" href="/teacher/groups">Группы</Link>
          <Link className="btn" href={`/teacher/tests?t=${track}`}>+ Добавить тест</Link>
        </div>
      </div>

      <div className="tabs">
        <Link href="/teacher?t=ent" className={track === 'ent' ? 'on' : ''}>ЕНТ · 11 класс <span>{entN}</span></Link>
        <Link href="/teacher?t=g6" className={track === 'g6' ? 'on' : ''}>6 класс <span>{approvedAll.length - entN}</span></Link>
      </div>

      {track === 'ent' && trackGroups.length > 0 && (
        <div className="group-filter">
          <span className="muted small">Группа:</span>
          <Link href={'/teacher?t=' + track} className={!g ? 'on' : ''}>Все</Link>
          {trackGroups.map((name) => <Link key={name} href={qs({ g: name })} className={g === name ? 'on' : ''}>{name} <span>{approvedAll.filter((s) => (s.track ?? 'ent') === track && s.class_name === name).length}</span></Link>)}
        </div>
      )}

      <div className="grid kpis" style={{ marginBottom: 24, gap: 16 }}>
        <div className="card kpi"><p className="muted small">Учеников</p><div className="v">{trackStudents.length}</div></div>
        <div className="card kpi"><p className="muted small">Средний балл за тесты</p><div className="v">{classAvg === null ? '—' : classAvg + '%'}</div></div>
        <div className="card kpi"><p className="muted small">Активны на этой неделе</p><div className="v">{active}</div></div>
        <div className="card kpi" style={pending.length ? { background: '#FFF7E6', border: '1px solid #FDE2A7' } : undefined}><p className="small" style={{ color: pending.length ? '#B45309' : 'var(--muted)' }}>Ждут подтверждения</p><div className="v" style={pending.length ? { color: '#C2410C' } : undefined}>{pending.length}</div></div>
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <section className="card" style={{ flex: '2 1 560px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 18 }}>Ученики</h2>
            <form className="search"><input type="hidden" name="t" value={track} />{g && <input type="hidden" name="g" value={g} />}<input name="q" defaultValue={sp.q} placeholder="🔍  Поиск ученика" /></form>
          </div>
          {students.length === 0 ? <p className="muted" style={{ padding: '24px 0' }}>{q ? 'Никого не нашли.' : 'Пока нет одобренных учеников. Отправьте ученикам ссылку на сайт — заявки появятся справа.'}</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead><tr><th>Ученик</th><th>{track === 'g6' ? 'Решено тестов' : 'Прогресс'}</th><th>Средний балл</th><th>Был(а)</th></tr></thead>
                <tbody>
                  {students.map((s) => {
                    const avg = avgOf(s.id);
                    const p = track === 'g6' ? pct(best.get(s.id)?.size ?? 0, g6Tests ?? 0) : pct(lessonsDone.get(s.id) ?? 0, LESSONS.length);
                    return (
                      <tr key={s.id}>
                        <td><Link href={`/teacher/student/${s.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>{s.avatar ? <Avatar avatar={s.avatar} name={s.full_name} size={34} /> : <span className="av">{initials(s.full_name)}</span>}<span>{s.full_name || 'Без имени'}<span className="muted small" style={{ display: 'block', fontWeight: 400 }}>{s.class_name}</span></span></Link></td>
                        <td style={{ minWidth: 170 }}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="bar" style={{ flex: 1, height: 6 }}><span style={{ width: p + '%', background: p < 50 ? 'var(--orange)' : undefined }} /></div><span className="muted small" style={{ width: 40 }}>{track === 'g6' ? `${best.get(s.id)?.size ?? 0}/${g6Tests ?? 0}` : p + '%'}</span></div></td>
                        <td>{avg === null ? <span className="muted small">—</span> : <span className={'chip ' + badge(avg)}>{avg}%</span>}</td>
                        <td className="muted small">{ago(last.get(s.id))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 14 }}>Заявки на доступ {pending.length > 0 && <span className="badge red" style={{ marginLeft: 6 }}>{pending.length}</span>}</h2>
            {pending.length === 0 ? <p className="muted small">Новых заявок нет.</p> : pending.map((s) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #F0F1F7' }}>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block' }}>{s.full_name || 'Без имени'}</b><span className="muted small">{s.track === 'g6' ? '6 класс' : 'ЕНТ'}{s.class_name ? <> · <b style={{ color: 'var(--accent-ink)' }}>{s.class_name}</b></> : ''}</span></span>
                <Approve id={s.id} status={s.status} />
              </div>
            ))}
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: 18 }}>Последние сдачи {feed.filter((i) => i.created_at > seen).length > 0 && <span className="badge red" style={{ marginLeft: 6 }}>{feed.filter((i) => i.created_at > seen).length}</span>}</h2>
              <Link href="/teacher/feed" className="small" style={{ color: 'var(--accent-ink)', fontWeight: 600 }}>Все →</Link>
            </div>
            {feed.length === 0 ? <p className="muted small">Пока никто не сдавал тесты.</p> : feed.map((i) => (
              <div key={i.id} className={'feed-row' + (i.created_at > seen ? ' new' : '')} style={{ padding: '9px 8px' }}>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 14 }}>{i.name}</b><span className="muted small" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</span></span>
                <span className={'chip ' + badge(i.pct)}>{i.pct}%</span>
              </div>
            ))}
          </div>
          {track === 'ent' && (
            <div className="card">
              <h2 style={{ fontSize: 18 }}>Слабые темы</h2>
              <p className="muted small" style={{ marginBottom: 14 }}>Доля верных ответов в тестах</p>
              {weak.length === 0 ? <p className="muted small">Появятся, когда ученики начнут решать тесты.</p> : weak.map((w) => (
                <div key={w.name} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}><span>{w.name}</span><b style={{ color: w.p < 50 ? '#B91C1C' : w.p < 80 ? '#B45309' : '#15803D' }}>{w.p}%</b></div>
                  <div className="bar" style={{ height: 8, background: '#FEF3C7' }}><span style={{ width: w.p + '%', background: 'var(--orange)' }} /></div>
                </div>
              ))}
            </div>
          )}
          {rejected.length > 0 && (
            <details className="card">
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Отклонённые · {rejected.length}</summary>
              {rejected.map((s) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 12 }}>
                  <span style={{ flex: 1 }}>{s.full_name || 'Без имени'} <span className="muted small">{s.class_name}</span></span>
                  <Approve id={s.id} status={s.status} />
                </div>
              ))}
            </details>
          )}
        </section>
      </div>
    </Shell>
  );
}
