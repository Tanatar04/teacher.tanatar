import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import { deleteTest } from '@/app/actions';
import ConfirmButton from '@/components/ConfirmButton';
import type { Question } from '@/lib/tests';
import Shell from '@/components/Shell';
import TestEditor from '@/components/TestEditor';

export default async function EditTest({ searchParams }: { searchParams: Promise<{ id?: string; track?: string; unit?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  let init = { id: undefined as string | undefined, title: '', questions: [] as Question[], published: true, opens_at: null as string | null, due_at: null as string | null, time_limit: null as number | null };
  let track: 'ent' | 'g6' | 'mock' = sp.track === 'g6' ? 'g6' : sp.track === 'mock' ? 'mock' : 'ent';
  let unit = track === 'ent' ? sp.unit ?? '' : track;
  if (sp.id) {
    const { data } = await supabase.from('tests').select('*').eq('id', sp.id).maybeSingle();
    if (!data) notFound();
    init = { id: data.id, title: data.title, questions: data.questions, published: data.published, opens_at: data.opens_at ?? null, due_at: data.due_at ?? null, time_limit: data.time_limit ?? null };
    track = data.track; unit = data.unit_id;
  }
  const lesson = track === 'ent' ? getLesson(unit) : null;
  if (track === 'ent' && !lesson) notFound();
  if (!init.id && lesson) init.title = lesson.name;
  if (!init.id && track === 'mock') {
    // название и срок по умолчанию: «Пробный ЕНТ · Неделя N», сдать через 7 дней в 23:59
    const { count } = await supabase.from('tests').select('id', { count: 'exact', head: true }).eq('track', 'mock');
    init.title = `Пробный ЕНТ · Неделя ${(count ?? 0) + 1}`;
    const due = new Date(Date.now() + 7 * 864e5);
    const d = due.toLocaleDateString('en-CA', { timeZone: 'Asia/Almaty' });
    init.due_at = new Date(`${d}T23:59:00+05:00`).toISOString();
  }
  const backHref = track === 'g6' ? '/teacher/tests?t=g6' : track === 'mock' ? '/teacher/mock' : `/teacher/tests?t=ent&s=${lesson!.sectionNum}`;

  return (
    <Shell profile={profile} active={track === 'mock' ? '/teacher/mock' : '/teacher/tests'}>
      <div className="crumbs"><Link href={backHref}>← Тесты</Link><span>·</span><span>{track === 'g6' ? '6 класс' : track === 'mock' ? 'Пробный ЕНТ · 11 класс' : `ЕНТ · Тема ${lesson!.topicNum} · ${lesson!.name}`}</span></div>
      <div className="head">
        <h1>{track === 'mock' ? (init.id ? 'Редактировать вариант' : 'Новый вариант пробного ЕНТ') : init.id ? 'Редактировать тест' : 'Новый тест'}</h1>
        {init.id && (
          <form action={deleteTest}>
            <input type="hidden" name="id" value={init.id} /><input type="hidden" name="track" value={track} />
            <ConfirmButton className="btn sm danger" text="Удалить этот тест? Результаты учеников по нему тоже удалятся. Отменить нельзя.">Удалить тест</ConfirmButton>
          </form>
        )}
      </div>
      <TestEditor init={init} track={track} unitId={unit} backHref={backHref} />
    </Shell>
  );
}
