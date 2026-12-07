import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher, type Profile } from '@/lib/auth';
import { getDoneSet, summarize, pct } from '@/lib/progress';
import Shell from '@/components/Shell';

export default async function StudentProgress({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ s?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const st = data as Profile;
  const done = await getDoneSet(supabase, id);
  const s = summarize(done);
  const sel = s.sections.find((x) => x.num === sp.s) ?? s.sections.find((x) => x.percent < 100) ?? s.sections[0];

  return (
    <Shell profile={profile} active="/teacher">
      <p className="muted small" style={{ marginBottom: 8 }}><Link href="/teacher">← Все ученики</Link></p>
      <div className="head"><div><h1>{st.full_name || 'Без имени'}</h1><p className="muted">{[st.class_name, st.phone].filter(Boolean).join(' · ')}</p></div></div>

      <div className="grid kpis" style={{ marginBottom: 16 }}>
        <div className="card kpi"><p className="muted small">Общий прогресс</p><div className="v">{s.percent}%</div></div>
        <div className="card kpi"><p className="muted small">Уроков пройдено</p><div className="v">{s.done} <span className="muted" style={{ fontSize: 18 }}>из {s.total}</span></div></div>
        <div className="card kpi"><p className="muted small">Разделов завершено</p><div className="v">{s.sections.filter((x) => x.percent === 100).length} <span className="muted" style={{ fontSize: 18 }}>из 10</span></div></div>
        <div className="card kpi"><p className="muted small">Баллы по тестам</p><div className="v muted" style={{ fontSize: 18, paddingTop: 10 }}>появятся с тестами</div></div>
      </div>

      <div className="grid two-col" style={{ gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
        <div className="grid" style={{ gap: 10 }}>
          {s.sections.map((x) => (
            <Link key={x.num} href={`/teacher/student/${id}?s=${x.num}`} className={'sec-btn' + (x.num === sel.num ? ' on' : '')}>
              <span className="sec-num">{x.num}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block' }}>{x.name}</b>
                <span className="bar" style={{ display: 'block', height: 5, marginTop: 8 }}><span className={x.percent === 100 ? 'full' : ''} style={{ width: x.percent + '%' }} /></span>
              </span>
              <b className="small">{x.percent}%</b>
            </Link>
          ))}
        </div>
        <div className="grid" style={{ gap: 16 }}>
          {sel.topics.map((t) => {
            const d = t.lessons.filter((l) => done.has(l.id)).length;
            return (
              <div key={t.num} className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8, padding: '0 14px' }}>
                  <h3 style={{ fontSize: 17 }}><span className="muted">Тема {t.num}.</span> {t.name}</h3>
                  <span className={'chip ' + (d === t.lessons.length ? 'green' : d ? '' : 'dashed')}>{pct(d, t.lessons.length)}%</span>
                </div>
                {t.lessons.map((l) => (
                  <div key={l.id} className="lesson-row">
                    <span className={'dot' + (done.has(l.id) ? ' done' : '')}>{done.has(l.id) ? '✓' : l.n}</span>
                    <span style={{ flex: 1 }}>{l.name}</span>
                    <span className={'chip ' + (done.has(l.id) ? 'green' : 'dashed')}>{done.has(l.id) ? 'Пройден' : 'Не начат'}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
