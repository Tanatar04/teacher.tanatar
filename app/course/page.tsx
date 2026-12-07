import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { SECTIONS, LESSONS, TOPICS, plural } from '@/lib/course';
import { getDoneSet, getVideoSet, pct } from '@/lib/progress';
import { listTests, getResults } from '@/lib/tests';
import Shell from '@/components/Shell';
import Icon from '@/components/Icon';

export default async function Course({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireStudent('ent');
  const [done, videos, tests, results] = await Promise.all([getDoneSet(supabase, user.id), getVideoSet(supabase), listTests(supabase, 'ent'), getResults(supabase, user.id, 'ent')]);
  const firstOpen = SECTIONS.find((s) => s.lessons.some((l) => !done.has(l.id))) ?? SECTIONS[0];
  const sel = SECTIONS.find((s) => s.num === sp.s) ?? firstOpen;
  const current = LESSONS.find((l) => !done.has(l.id));

  return (
    <Shell profile={profile} active="/course">
      <div className="banner">
        <div>
          <span className="eyebrow" style={{ color: '#A5B4FC' }}>Программа курса</span>
          <h1>Вся математика — шаг за шагом</h1>
          <p>Выберите раздел слева. В каждой теме — отдельные уроки с видео и тестом.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="stat"><b>{SECTIONS.length}</b><span>разделов</span></div>
          <div className="stat"><b>{TOPICS.length}</b><span>тем</span></div>
          <div className="stat"><b>{LESSONS.length}</b><span>уроков</span></div>
        </div>
      </div>

      <div className="grid two-col" style={{ gridTemplateColumns: '320px 1fr', gap: 24, alignItems: 'start' }}>
        <div className="grid" style={{ gap: 10 }}>
          {SECTIONS.map((s) => {
            const d = s.lessons.filter((l) => done.has(l.id)).length, p = pct(d, s.lessons.length);
            return (
              <Link key={s.num} href={`/course?s=${s.num}`} className={'sec-btn' + (s.num === sel.num ? ' on' : '')}>
                <span className="sec-num">{s.num}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 15 }}>{s.name}</b>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <span className="bar" style={{ flex: 1, height: 5 }}><span className={p === 100 ? 'full' : ''} style={{ width: p + '%' }} /></span>
                    <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{s.topics.length} {plural(s.topics.length, 'тема', 'темы', 'тем')} · {s.lessons.length} {plural(s.lessons.length, 'урок', 'урока', 'уроков')}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        <div className="grid" style={{ gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span className="big-num">{sel.num}</span>
            <div><span className="eyebrow" style={{ color: 'var(--muted)' }}>Раздел {sel.num}</span><h2 style={{ fontSize: 30, fontWeight: 800 }}>{sel.name}</h2></div>
          </div>
          {sel.topics.map((t) => {
            const d = t.lessons.filter((l) => done.has(l.id)).length;
            return (
              <div key={t.num} className="topic">
                <div className="topic-head">
                  <span className="chip">Тема {t.num}</span>
                  <h3>{t.name}</h3>
                  <span className="muted small">{d} из {t.lessons.length} пройдено</span>
                </div>
                <div className="topic-body">
                  {t.lessons.map((l) => {
                    const isDone = done.has(l.id), isCur = l.id === current?.id;
                    const lt = tests.get(l.id) ?? [];
                    const passed = lt.length > 0 && lt.every((x) => results.byTest.has(x.id));
                    return (
                      <Link key={l.id} href={`/lesson/${l.id}`} className="lesson-row" style={isCur ? { background: 'var(--accent-soft)' } : undefined}>
                        <span className={'dot' + (isDone ? ' done' : isCur ? ' cur' : '')}>{isDone ? <Icon name="check" size={16} width={3} /> : isCur ? <Icon name="play" size={14} /> : l.n}</span>
                        <span style={{ flex: 1, fontWeight: isCur ? 600 : 500 }}>{l.name}</span>
                        {videos.has(l.id) ? <span className="chip video"><Icon name="video" size={14} /> Видео</span> : <span className="chip dashed">Видео скоро</span>}
                        {lt.length === 0 ? <span className="chip dashed">Тест скоро</span> : passed ? <span className="chip green">Тест ✓</span> : <span className="chip">Тест</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
