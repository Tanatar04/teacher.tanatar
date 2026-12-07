import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import { deleteTest } from '@/app/actions';
import type { Question } from '@/lib/tests';
import Shell from '@/components/Shell';
import TestEditor from '@/components/TestEditor';

export default async function EditTest({ searchParams }: { searchParams: Promise<{ id?: string; track?: string; unit?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  let init = { id: undefined as string | undefined, title: '', questions: [] as Question[], published: true };
  let track: 'ent' | 'g6' = sp.track === 'g6' ? 'g6' : 'ent';
  let unit = track === 'g6' ? 'g6' : sp.unit ?? '';
  if (sp.id) {
    const { data } = await supabase.from('tests').select('*').eq('id', sp.id).maybeSingle();
    if (!data) notFound();
    init = { id: data.id, title: data.title, questions: data.questions, published: data.published };
    track = data.track; unit = data.unit_id;
  }
  const lesson = track === 'ent' ? getLesson(unit) : null;
  if (track === 'ent' && !lesson) notFound();
  if (!init.id && lesson) init.title = lesson.name;
  const backHref = track === 'g6' ? '/teacher/tests?t=g6' : `/teacher/tests?t=ent&s=${lesson!.sectionNum}`;

  return (
    <Shell profile={profile} active="/teacher/tests">
      <div className="crumbs"><Link href={backHref}>← Тесты</Link><span>·</span><span>{track === 'g6' ? '6 класс' : `ЕНТ · Тема ${lesson!.topicNum} · ${lesson!.name}`}</span></div>
      <div className="head">
        <h1>{init.id ? 'Редактировать тест' : 'Новый тест'}</h1>
        {init.id && (
          <form action={deleteTest}>
            <input type="hidden" name="id" value={init.id} /><input type="hidden" name="track" value={track} />
            <button className="btn sm danger">Удалить тест</button>
          </form>
        )}
      </div>
      <TestEditor init={init} track={track} unitId={unit} backHref={backHref} />
    </Shell>
  );
}
