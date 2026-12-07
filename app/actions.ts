'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSession, homeFor, requireStudent, requireTeacher } from '@/lib/auth';
import { getLesson } from '@/lib/course';

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function signUp(_: unknown, form: FormData) {
  const full_name = str(form, 'full_name');
  const class_name = str(form, 'class_name');
  const phone = str(form, 'phone');
  const email = str(form, 'email');
  const password = str(form, 'password');
  if (!full_name || !email || password.length < 6) return { error: 'Заполните имя, почту и пароль (не короче 6 символов).' };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, class_name, phone } } });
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
