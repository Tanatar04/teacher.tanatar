import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { SECTIONS, plural } from '@/lib/course';
import { getDoneSet, getVideoSet, pct } from '@/lib/progress';
import Shell from '@/components/Shell';

export default async function Course({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireStudent();
  const [done, videos] = await Promise.all([getDoneSet(supabase, user.id), getVideoSet(supabase)]);
  const firstOpen = SECTIONS.find((s) => s.lessons.some((l) => !done.has(l.id))) ?? SECTIONS[0];
  const sel = SECTIONS.find((s) => s.num === sp.s) ?? firstOpen;
  const current = sel.lessons.find((l) => !done.has(l.id));

  return (
    <Shell profile={profile} active="/course">
      <div className="head">
        <div><p className="muted">10 разделов · 18 тем · 96 видеоуроков</p><h1>Программа курса</h1></div>
      </div>
      <div className="grid two-col" style={{ gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
        <div className="grid" style={{ gap: 10 }}>
          {SECTIONS.map((s) => {
            const d = s.lessons.filter((l) => done.has(l.id)).length, p = pct(d, s.lessons.length);
            return (
              <Link key={s.num} href={`/course?s=${s.num}`} className={'sec-btn' + (s.num === sel.num ? ' on' : '')}>
                <span className="sec-num">{s.num}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block' }}>{s.name}</b>
                  <span className="muted small">{s.topics.length} {plural(s.topics.length, 'тема', 'темы', 'тем')} · {s.lessons.length} {plural(s.lessons.length, 'урок', 'урока', 'уроков')}</span>
                  <span className="bar" style={{ display: 'block', height: 5, marginTop: 8 }}><span className={p === 100 ? 'full' : ''} style={{ width: p + '%' }} /></span>
                </span>
              </Link>
            );
          })}
        </div>
        <div className="grid" style={{ gap: 16 }}>
          <div>
            <span className="chip">Раздел {sel.num}</span>
            <h2 style={{ fontSize: 26, marginTop: 10 }}>{sel.name}</h2>
          </div>
          {sel.topics.map((t) => {
            const d = t.lessons.filter((l) => done.has(l.id)).length;
            return (
              <div key={t.num} className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 10, padding: '0 14px' }}>
                  <h3 style={{ fontSize: 18 }}><span className="muted">Тема {t.num}.</span> {t.name}</h3>
                  <span className="muted small" style={{ whiteSpace: 'nowrap' }}>{d} из {t.lessons.length} пройдено</span>
                </div>
                {t.lessons.map((l) => {
                  const isDone = done.has(l.id), isCur = l.id === current?.id;
                  return (
                    <Link key={l.id} href={`/lesson/${l.id}`} className="lesson-row">
                      <span className={'dot' + (isDone ? ' done' : isCur ? ' cur' : '')}>{isDone ? '✓' : isCur ? '▶' : l.n}</span>
                      <span style={{ flex: 1, fontWeight: isCur ? 600 : 500 }}>{l.name}</span>
                      {videos.has(l.id) ? <span className="chip">Видео</span> : <span className="chip dashed">Видео скоро</span>}
                      <span className="chip dashed">Тест скоро</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
