import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { LESSONS } from '@/lib/course';
import { getDoneSet, summarize, streak, days } from '@/lib/progress';
import { listTests, getResults, scoreColor } from '@/lib/tests';
import Shell from '@/components/Shell';
import StartTestLink from '@/components/StartTestLink';
import InstallApp from '@/components/InstallApp';
import Icon from '@/components/Icon';

const COLOR = { green: '#15803D', orange: '#B45309', red: '#B91C1C' };

export default async function StudentHome() {
  const { supabase, user, profile } = await requireStudent('ent');
  const [done, tests, results, { data: activity }] = await Promise.all([
    getDoneSet(supabase, user.id),
    listTests(supabase, 'ent'),
    getResults(supabase, user.id, 'ent'),
    supabase.from('lesson_progress').select('completed_at').eq('user_id', user.id),
  ]);
  const s = summarize(done);
  const first = profile.full_name.split(' ')[0] || 'друг';
  const st = streak([...(activity ?? []).map((r) => r.completed_at), ...results.rows.map((r) => r.created_at)]);
  const R = 62, C = 2 * Math.PI * R;

  const allTests = [...tests.values()].flat();
  const titleOf = new Map(allTests.map((t) => [t.id, t.title]));
  const order = new Map(LESSONS.map((l) => [l.id, l.order]));
  // следующий тест: первый нерешённый по порядку курса
  const nextTest = allTests.filter((t) => !results.byTest.has(t.id)).sort((a, b) => (order.get(a.unit_id) ?? 0) - (order.get(b.unit_id) ?? 0))[0];
  const recent = [...results.rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4);
  const nextLesson = s.next;
  const topicLen = nextLesson ? LESSONS.filter((l) => l.topicNum === nextLesson.topicNum).length : 0;

  return (
    <Shell profile={profile} active="/student">
      <InstallApp />
      <div className="head" style={{ alignItems: 'center' }}>
        <div>
          <h1>Привет, {first}!</h1>
          <p className="muted">{profile.class_name ? `${profile.class_name} · ` : ''}{s.done ? 'продолжим с того места, где вы остановились' : 'начнём подготовку к ЕНТ'}</p>
        </div>
        <div className="streak"><Icon name="fire" size={22} color="#C2410C" /><span>{st ? `${days(st)} подряд` : 'Начни серию сегодня'}</span></div>
      </div>

      <div className="row">
        <section className="card" style={{ flex: '2 1 520px', display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
          {nextLesson ? <>
            <Link href={`/lesson/${nextLesson.id}`} className="thumb" style={{ flex: '1 1 280px' }}>
              <span className="thumb-title">{nextLesson.topicName}</span>
              <span className="play"><Icon name="play" size={26} color="#4F46E5" /></span>
              <span className="thumb-bar"><span style={{ width: Math.round(((nextLesson.n - 1) / topicLen) * 100) + '%' }} /></span>
            </Link>
            <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="eyebrow">{s.done ? 'Продолжить урок' : 'Первый урок'}</span>
              <h2 style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.2 }}>{nextLesson.name}</h2>
              <span className="muted">Раздел {nextLesson.sectionNum} · {nextLesson.sectionName} · Тема {nextLesson.topicNum}, урок {nextLesson.n} из {topicLen}</span>
              <Link className="btn" href={`/lesson/${nextLesson.id}`} style={{ alignSelf: 'flex-start', marginTop: 6 }}>{s.done ? 'Продолжить просмотр' : 'Начать просмотр'}</Link>
            </div>
          </> : <div style={{ padding: 20 }}><h2 style={{ fontSize: 26 }}>Все уроки пройдены! 🎉</h2><p className="muted">Повторяйте темы и решайте тесты.</p></div>}
        </section>

        <section className="card" style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <h2 style={{ fontSize: 18, alignSelf: 'flex-start' }}>Общий прогресс</h2>
          <div style={{ position: 'relative', width: 150, height: 150 }}>
            <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label={`Пройдено ${s.percent}%`}>
              <circle cx="75" cy="75" r={R} fill="none" stroke="#EEF0FA" strokeWidth="14" />
              {s.percent > 0 && <circle cx="75" cy="75" r={R} fill="none" stroke="#4F46E5" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(C * s.percent) / 100} ${C}`} transform="rotate(-90 75 75)" />}
            </svg>
            <span className="ring-num">{s.percent}%</span>
          </div>
          <div style={{ display: 'flex', gap: 24, fontSize: 14 }} className="muted">
            <span><b className="big">{s.done}</b> из {s.total} уроков</span>
            <span><b className="big">{results.byTest.size}</b> тестов</span>
          </div>
        </section>
      </div>

      <div className="row">
        <section className="card" style={{ flex: '2 1 520px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 18 }}>Прогресс по разделам</h2>
            <Link href="/course" className="link">Вся программа →</Link>
          </div>
          {s.sections.map((sec) => (
            <Link key={sec.num} href={`/course?s=${sec.num}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontWeight: 600 }}>{sec.num} · {sec.name}</span><span className="muted">{sec.percent}%</span></div>
              <div className="bar" style={{ height: 10, background: '#EEF0FA' }}><span className={sec.percent === 100 ? 'full' : ''} style={{ width: sec.percent + '%' }} /></div>
            </Link>
          ))}
        </section>

        <section style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card navy" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="eyebrow" style={{ color: '#A5B4FC' }}>Следующий тест</span>
            {nextTest ? <>
              <b style={{ fontFamily: 'Manrope', fontSize: 20 }}>{nextTest.title}</b>
              <span style={{ fontSize: 14, color: '#C7CAE8' }}>{nextTest.question_count} вопросов · можно пересдавать</span>
              <StartTestLink className="btn white" href={`/test/${nextTest.id}`} title={nextTest.title} count={nextTest.question_count} style={{ alignSelf: 'flex-start', marginTop: 6, color: 'var(--navy)' }}>Начать тест</StartTestLink>
            </> : <>
              <b style={{ fontFamily: 'Manrope', fontSize: 20 }}>{allTests.length ? 'Все тесты решены ✓' : 'Тесты скоро появятся'}</b>
              <span style={{ fontSize: 14, color: '#C7CAE8' }}>{allTests.length ? 'Отличная работа! Новые тесты появятся здесь.' : 'Учитель добавит тесты к урокам'}</span>
            </>}
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 18 }}>Последние результаты</h2>
            {recent.length ? recent.map((r, i) => {
              const p = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
              return <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><span>{titleOf.get(r.test_id) ?? 'Тест'}</span><b style={{ color: COLOR[scoreColor(p)] }}>{r.score}/{r.max_score}</b></div>;
            }) : <p className="muted small">Здесь появятся баллы за тесты.</p>}
          </div>
        </section>
      </div>
    </Shell>
  );
}
