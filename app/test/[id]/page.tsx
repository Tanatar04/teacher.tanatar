import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import Shell from '@/components/Shell';
import TestRunner from '@/components/TestRunner';

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase.rpc('get_test', { p_id: id });
  if (!data) notFound();
  const t = data as { id: string; track: 'ent' | 'g6'; unit_id: string; title: string; questions: { type: 'choice' | 'input'; text: string; options: string[] }[] };
  if (profile.role !== 'teacher' && t.track !== (profile.track ?? 'ent')) notFound();
  const lesson = t.track === 'ent' ? getLesson(t.unit_id) : null;
  const backHref = lesson ? `/lesson/${lesson.id}` : '/g6';
  const crumb = lesson ? `Тема ${lesson.topicNum} · ${lesson.name}` : '6 класс';

  return (
    <Shell profile={profile} active={t.track === 'g6' ? '/g6' : '/course'}>
      <p className="muted small" style={{ marginBottom: 8 }}><Link href={backHref}>← {lesson ? 'К уроку' : 'Ко всем тестам'}</Link> · {crumb}</p>
      <h1 style={{ fontSize: 28, marginBottom: 22 }}>{t.title}</h1>
      {t.questions.length === 0 ? <div className="card">В этом тесте пока нет вопросов.</div>
        : <TestRunner id={t.id} title={t.title} questions={t.questions} backHref={backHref} backLabel={lesson ? 'Вернуться к уроку' : 'Ко всем тестам'} />}
    </Shell>
  );
}
