'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSession, homeFor, requireStudent, requireTeacher } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import type { Question } from '@/lib/tests';

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function signUp(_: unknown, form: FormData) {
  const full_name = str(form, 'full_name');
  const class_name = str(form, 'track') === 'g6' ? '' : str(form, 'class_name');
  const phone = str(form, 'phone');
  const track = str(form, 'track') === 'g6' ? 'g6' : 'ent';
  const email = str(form, 'email');
  const password = str(form, 'password');
  if (!full_name || !email || password.length < 6) return { error: 'Заполните имя, почту и пароль (не короче 6 символов).' };
  const supabase = await createClient();
  if (track === 'ent') {
    const { data: groups } = await supabase.from('class_groups').select('name').eq('track', 'ent');
    if (groups?.length && !groups.some((g) => g.name === class_name)) return { error: 'Выберите свою группу.' };
  }
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, class_name, phone, track } } });
  if (error) return { error: error.message.includes('registered') ? 'Эта почта уже зарегистрирована. Войдите.' : 'Не удалось зарегистрироваться: ' + error.message };
  if (!data.session) return { ok: 'Готово! Мы отправили письмо на ' + email + '. Подтвердите почту, затем войдите.' };
  redirect('/pending');
}

export async function signIn(_: unknown, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(form, 'email'), password: str(form, 'password') });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes('not confirmed')) return { error: 'Почта не подтверждена. Откройте письмо от Supabase и нажмите ссылку (или учитель может отключить подтверждение почты).' };
    if (m.includes('invalid login')) return { error: 'Неверная почта или пароль.' };
    return { error: 'Не удалось войти: ' + error.message };
  }
  const { profile, profileError } = await getSession();
  if (!profile) return { error: 'Вход выполнен, но профиль не найден. ' + (profileError ? 'Ответ базы: ' + profileError : 'В таблице profiles нет строки для этой почты.') };
  redirect(homeFor(profile));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

/** Ученик отмечает урок пройденным (или снимает отметку). */
export async function toggleLessonDone(form: FormData) {
  const { supabase, user } = await requireStudent();
  const id = str(form, 'lesson_id');
  if (!getLesson(id)) return;
  if (str(form, 'done') === '1') await supabase.from('lesson_progress').delete().eq('user_id', user.id).eq('lesson_id', id);
  else await supabase.from('lesson_progress').insert({ user_id: user.id, lesson_id: id });
  revalidatePath('/', 'layout');
}

/** Учитель одобряет / отклоняет заявку или закрывает доступ. */
export async function setStudentStatus(form: FormData) {
  const { supabase } = await requireTeacher();
  const status = str(form, 'status');
  if (!['approved', 'rejected', 'pending'].includes(status)) return;
  await supabase.from('profiles').update({ status }).eq('id', str(form, 'id'));
  revalidatePath('/teacher', 'layout');
}

/** Учитель сохраняет ссылку на видео и конспект урока. */
export async function saveLessonContent(form: FormData) {
  const { supabase } = await requireTeacher();
  const lesson_id = str(form, 'lesson_id');
  if (!getLesson(lesson_id)) return;
  await supabase.from('lesson_content').upsert({ lesson_id, video_url: str(form, 'video_url') || null, notes: str(form, 'notes') || null, updated_at: new Date().toISOString() });
  revalidatePath('/', 'layout');
}

/** Ученик сдаёт тест: проверка идёт в базе, ответы ученику заранее не видны. */
export async function submitTest(testId: string, answers: (string | null)[]) {
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc('submit_test', { p_id: testId, p_answers: answers });
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  return data as { score: number; max: number; details: { ok: boolean; given: string | null; right: string }[] };
}

/** Учитель создаёт или меняет тест. */
export async function saveTest(input: { id?: string; track: 'ent' | 'g6' | 'mock'; unit_id: string; title: string; questions: Question[]; published: boolean; opens_at?: string | null; due_at?: string | null }) {
  const { supabase } = await requireTeacher();
  if (input.track !== 'ent') input.unit_id = input.track;
  const okUnit = input.track !== 'ent' || !!getLesson(input.unit_id);
  if (!okUnit) return { error: 'Не найден урок или тема.' };
  const questions = input.questions
    .map((q) => q.type === 'input'
      ? { type: 'input', text: q.text.trim(), answer: (q.answer ?? '').trim() }
      : { type: 'choice', text: q.text.trim(), options: (q.options ?? []).map((o) => o.trim()), correct: q.correct ?? 0 })
    .filter((q) => q.text);
  if (!input.title.trim()) return { error: 'Напишите название теста.' };
  if (!questions.length) return { error: 'Добавьте хотя бы один вопрос.' };
  for (const [i, q] of questions.entries()) {
    if (q.type === 'input' && !q.answer) return { error: `Вопрос ${i + 1}: напишите правильный ответ.` };
    if (q.type === 'choice' && ((q.options?.filter(Boolean).length ?? 0) < 2 || !q.options?.[q.correct ?? 0])) return { error: `Вопрос ${i + 1}: нужно минимум 2 варианта и отмеченный правильный.` };
  }
  const row: Record<string, unknown> = { track: input.track, unit_id: input.unit_id, title: input.title.trim(), questions, published: input.published, updated_at: new Date().toISOString() };
  if (input.track === 'mock') { row.opens_at = input.opens_at || null; row.due_at = input.due_at || null; }
  const res = input.id
    ? await supabase.from('tests').update(row).eq('id', input.id).select('id').single()
    : await supabase.from('tests').insert(row).select('id').single();
  if (res.error) return { error: 'Не удалось сохранить: ' + res.error.message };
  revalidatePath('/', 'layout');
  return { id: res.data.id as string };
}

export async function deleteTest(form: FormData) {
  const { supabase } = await requireTeacher();
  await supabase.from('tests').delete().eq('id', str(form, 'id'));
  revalidatePath('/', 'layout');
  const tr = str(form, 'track');
  redirect(tr === 'mock' ? '/teacher/mock' : '/teacher/tests?t=' + (tr || 'ent'));
}

/** Учитель добавляет группу. */
export async function addGroup(form: FormData) {
  const { supabase } = await requireTeacher();
  const name = str(form, 'name').toUpperCase().slice(0, 20);
  const track = str(form, 'track') === 'g6' ? 'g6' : 'ent';
  if (name) await supabase.from('class_groups').insert({ name, track });
  revalidatePath('/', 'layout');
}

export async function deleteGroup(form: FormData) {
  const { supabase } = await requireTeacher();
  await supabase.from('class_groups').delete().eq('id', Number(str(form, 'id')));
  revalidatePath('/', 'layout');
}

/** Учитель меняет группу ученика. */
export async function setStudentGroup(form: FormData) {
  const { supabase } = await requireTeacher();
  await supabase.from('profiles').update({ class_name: str(form, 'class_name') }).eq('id', str(form, 'id'));
  revalidatePath('/', 'layout');
}
