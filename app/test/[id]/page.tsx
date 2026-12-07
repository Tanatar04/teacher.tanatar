import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import Shell from '@/components/Shell';
import TestRunner from '@/components/TestRunner';

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase.rpc('get_test', { p_id: id });
  if (!data) notFound();
  const t = data as { id: string; track: 'ent' | 'g6' | 'mock'; due_at?: string | null; unit_id: string; title: string; questions: { type: 'choice' | 'input'; text: string; options: string[] }[] };
  const myTrack = profile.track ?? 'ent';
  if (profile.role !== 'teacher' && !(t.track === myTrack || (t.track === 'mock' && myTrack === 'ent'))) notFound();
  if (t.track === 'mock' && profile.role !== 'teacher') {
    const { count } = await supabase.from('test_results').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).eq('test_id', id);
    if (count) redirect(`/mock/${id}`);
  }
  const lesson = t.track === 'ent' ? getLesson(t.unit_id) : null;
  const backHref = lesson ? `/lesson/${lesson.id}` : t.track === 'mock' ? '/mock' : '/g6';
  const crumb = lesson ? `Тема ${lesson.topicNum} · ${lesson.name}` : t.track === 'mock' ? 'Пробный ЕНТ' + (t.due_at ? ' · сдать до ' + new Date(t.due_at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' }) : '') : '6 класс';

  return (
    <Shell profile={profile} active={t.track === 'g6' ? '/g6' : t.track === 'mock' ? '/mock' : '/course'}>
      <p className="muted small" style={{ marginBottom: 8 }}><Link href={backHref}>← {lesson ? 'К уроку' : t.track === 'mock' ? 'К пробным ЕНТ' : 'Ко всем тестам'}</Link> · {crumb}</p>
      <h1 style={{ fontSize: 28, marginBottom: 22 }}>{t.title}</h1>
      {t.track === 'mock' && <div className="alert" style={{ background: '#FFF7E6', color: '#9A3412', maxWidth: 900 }}>⚠️ Пробный ЕНТ сдаётся <b>один раз</b>, как настоящий экзамен. Отвечайте внимательно и нажмите «Завершить тест» в конце.</div>}
      {t.questions.length === 0 ? <div className="card">В этом тесте пока нет вопросов.</div>
        : <TestRunner id={t.id} title={t.title} questions={t.questions} backHref={backHref} backLabel={lesson ? 'Вернуться к уроку' : t.track === 'mock' ? 'К пробным ЕНТ' : 'Ко всем тестам'} once={t.track === 'mock'} />}
    </Shell>
  );
}
