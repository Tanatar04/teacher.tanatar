import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getLesson, getTopic, LESSONS } from '@/lib/course';
import { getDoneSet } from '@/lib/progress';
import { listTests, getResults, scoreColor } from '@/lib/tests';
import { embedUrl } from '@/lib/video';
import { toggleLessonDone } from '@/app/actions';
import Shell from '@/components/Shell';
import StartTestLink from '@/components/StartTestLink';
import Icon from '@/components/Icon';

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const { supabase, user, profile } = await requireStudent('ent');
  const [done, { data: content }, tests, results] = await Promise.all([
    getDoneSet(supabase, user.id),
    supabase.from('lesson_content').select('*').eq('lesson_id', id).maybeSingle(),
    listTests(supabase, 'ent'),
    getResults(supabase, user.id, 'ent'),
  ]);
  const topic = getTopic(lesson.topicNum)!;
  const src = embedUrl(content?.video_url);
  const isDone = done.has(id);
  const next = LESSONS[lesson.order + 1];
  const lessonTests = tests.get(id) ?? [];

  return (
    <Shell profile={profile} active="/course">
      <div className="crumbs">
        <Link href="/course">Программа курса</Link><span>›</span>
        <Link href={`/course?s=${lesson.sectionNum}`}>Раздел {lesson.sectionNum} · {lesson.sectionName}</Link><span>›</span>
        <span>Тема {lesson.topicNum}</span>
      </div>
      <span className="eyebrow">Урок {lesson.n} из {topic.lessons.length}</span>
      <h1 style={{ fontSize: 32, fontWeight: 800, margin: '6px 0 24px' }}>{lesson.name}</h1>

      <div className="grid two-col" style={{ gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>
        <div className="grid" style={{ gap: 24 }}>
          <div className="video">
            {src ? <iframe src={src} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen title={lesson.name} />
              : <div className="empty">
                  <span className="thumb-title" style={{ fontSize: 28 }}>{lesson.topicName}</span>
                  <span className="play" style={{ opacity: .9 }}><Icon name="clock" size={28} color="#4F46E5" /></span>
                  <b style={{ fontSize: 18, marginTop: 8 }}>Видео скоро появится</b>
                  <span style={{ opacity: .75 }}>Учитель готовит этот урок</span>
                </div>}
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <b style={{ fontSize: 17 }}>{isDone ? 'Урок пройден ✓' : 'Посмотрели урок?'}</b>
              <p className="muted small">{isDone ? 'Отлично! Можно переходить дальше.' : 'Отметьте урок, чтобы учитель видел ваш прогресс.'}</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <form action={toggleLessonDone}>
                <input type="hidden" name="lesson_id" value={id} />
                <input type="hidden" name="done" value={isDone ? '1' : '0'} />
                <button className={'btn ' + (isDone ? 'ghost' : 'green')}>{isDone ? 'Снять отметку' : '✓ Урок пройден'}</button>
              </form>
              {next && <Link className="btn ghost" href={`/lesson/${next.id}`}>Следующий урок →</Link>}
            </div>
          </div>

          <Link href={`/formulas?s=${lesson.sectionNum}`} className="card fx-link">
            <span className="fx-ic big">Σ</span>
            <span style={{ flex: 1 }}><b>Шпаргалка по разделу «{lesson.sectionName}»</b><span className="muted small" style={{ display: 'block' }}>Все формулы раздела на одной странице</span></span>
            <span className="link">Открыть →</span>
          </Link>

          {content?.notes && (
            <div className="card">
              <h2 style={{ fontSize: 20, marginBottom: 14 }}>Конспект урока</h2>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 16, lineHeight: 1.7 }}>{content.notes}</div>
            </div>
          )}
        </div>

        <div className="grid" style={{ gap: 24 }}>
          {lessonTests.length ? (
            <div className="test-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span className="ic"><Icon name="test" color="#fff" /></span><b style={{ fontFamily: 'Manrope', fontSize: 20 }}>Тест по уроку</b></div>
              <p>Проверьте себя после видео. Результат сразу увидите вы и учитель.</p>
              {lessonTests.map((t) => {
                const b = results.byTest.get(t.id);
                return (
                  <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {b ? <Link className="btn white" href={`/test/${t.id}`}>Мой результат{lessonTests.length > 1 ? ` · ${t.title}` : ''}</Link>
                      : <StartTestLink className="btn white" href={`/test/${t.id}`} title={t.title} count={t.question_count}>Начать тест{lessonTests.length > 1 ? ` · ${t.title}` : ''}</StartTestLink>}
                    {b && <span className={'chip ' + scoreColor(b.percent)}>Лучший: {b.score}/{b.max}</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card" style={{ border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}><span className="ic" style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="test" color="#4F46E5" /></span><b style={{ fontFamily: 'Manrope', fontSize: 18 }}>Тест скоро появится</b></div>
              <p className="muted">Учитель добавит тест к этому уроку.</p>
            </div>
          )}

          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 17, padding: '0 4px 10px' }}>Уроки темы {topic.num}</h3>
            {topic.lessons.map((l) => (
              <Link key={l.id} href={`/lesson/${l.id}`} className="lesson-row" style={l.id === id ? { background: 'var(--accent-soft)' } : undefined}>
                <span className={'dot' + (done.has(l.id) ? ' done' : l.id === id ? ' cur' : '')}>{done.has(l.id) ? <Icon name="check" size={16} width={3} /> : l.n}</span>
                <span style={{ fontSize: 15, fontWeight: l.id === id ? 600 : 500 }}>{l.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
