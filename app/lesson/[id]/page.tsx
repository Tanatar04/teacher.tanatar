import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getLesson, getTopic, LESSONS } from '@/lib/course';
import { getDoneSet } from '@/lib/progress';
import { embedUrl } from '@/lib/video';
import { toggleLessonDone } from '@/app/actions';
import Shell from '@/components/Shell';

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const { supabase, user, profile } = await requireStudent();
  const [done, { data: content }] = await Promise.all([
    getDoneSet(supabase, user.id),
    supabase.from('lesson_content').select('*').eq('lesson_id', id).maybeSingle(),
  ]);
  const topic = getTopic(lesson.topicNum)!;
  const src = embedUrl(content?.video_url);
  const isDone = done.has(id);
  const next = LESSONS[lesson.order + 1];

  return (
    <Shell profile={profile} active="/course">
      <p className="muted small" style={{ marginBottom: 8 }}>
        <Link href="/course">Программа</Link> › <Link href={`/course?s=${lesson.sectionNum}`}>Раздел {lesson.sectionNum}. {lesson.sectionName}</Link> › Тема {lesson.topicNum}
      </p>
      <h1 style={{ fontSize: 28, marginBottom: 20 }}>{lesson.name}</h1>
      <div className="grid two-col" style={{ gridTemplateColumns: '1fr 320px', alignItems: 'start' }}>
        <div className="grid" style={{ gap: 16 }}>
          <div className="video">
            {src ? <iframe src={src} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen title={lesson.name} />
              : <div className="empty"><div style={{ fontSize: 40 }}>🎬</div><b style={{ fontSize: 18 }}>Видео скоро появится</b><span style={{ opacity: .75 }}>Учитель ещё загружает этот урок</span></div>}
          </div>
          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <b>{isDone ? 'Урок пройден ✓' : 'Посмотрели урок?'}</b>
              <p className="muted small">{isDone ? 'Отлично! Можно переходить дальше.' : 'Отметьте урок, чтобы учитель видел ваш прогресс.'}</p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <form action={toggleLessonDone}>
                <input type="hidden" name="lesson_id" value={id} />
                <input type="hidden" name="done" value={isDone ? '1' : '0'} />
                <button className={'btn ' + (isDone ? 'ghost' : 'green')}>{isDone ? 'Снять отметку' : '✓ Урок пройден'}</button>
              </form>
              {next && <Link className="btn ghost" href={`/lesson/${next.id}`}>Следующий урок →</Link>}
            </div>
          </div>
          {content?.notes && (
            <div className="card">
              <h3 style={{ fontSize: 18, marginBottom: 10 }}>Конспект урока</h3>
              <div style={{ whiteSpace: 'pre-wrap' }}>{content.notes}</div>
            </div>
          )}
          <div className="card" style={{ border: '2px dashed #C9CCE0', boxShadow: 'none', textAlign: 'center' }}>
            <div style={{ fontSize: 30 }}>✅</div>
            <h3 style={{ fontSize: 18, margin: '6px 0 4px' }}>Тест скоро появится</h3>
            <p className="muted">Учитель добавит тест к этому уроку</p>
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 16, padding: '4px 14px 10px' }}>Уроки темы {topic.num}</h3>
          {topic.lessons.map((l) => (
            <Link key={l.id} href={`/lesson/${l.id}`} className="lesson-row" style={l.id === id ? { background: 'var(--accent-soft)' } : undefined}>
              <span className={'dot' + (done.has(l.id) ? ' done' : l.id === id ? ' cur' : '')}>{done.has(l.id) ? '✓' : l.n}</span>
              <span style={{ fontSize: 14, fontWeight: l.id === id ? 600 : 500 }}>{l.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </Shell>
  );
}
