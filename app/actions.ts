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

/** Ученик нажал «Начать» в тесте с таймером — сервер запоминает время начала. */
export async function startTest(testId: string) {
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc('start_test', { p_id: testId });
  if (error) return { error: error.message };
  return { started_at: data as string, now: new Date().toISOString() };
}

/** Работа над ошибками: ученик решает задание заново. */
export async function checkMistake(testId: string, idx: number, answer: string | null) {
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc('check_mistake', { p_test: testId, p_idx: idx, p_answer: answer ?? '' });
  if (error) return { error: error.message };
  return data as { ok: boolean; right: string; pts: number; max: number };
}

/** Учитель создаёт или меняет тест. */
export async function saveTest(input: { id?: string; track: 'ent' | 'g6' | 'mock'; unit_id: string; title: string; questions: Question[]; published: boolean; opens_at?: string | null; due_at?: string | null; time_limit?: number | null }) {
  const { supabase } = await requireTeacher();
  if (input.track !== 'ent') input.unit_id = input.track;
  const okUnit = input.track !== 'ent' || !!getLesson(input.unit_id);
  if (!okUnit) return { error: 'Не найден урок или тема.' };
  const clean = (q: Question): Record<string, unknown> => {
    const base: Record<string, unknown> = { type: q.type, text: q.text.trim() };
    if (q.figure) base.figure = q.figure;
    if (q.context?.text) base.context = q.context;
    if (q.type === 'input') return { ...base, answer: (q.answer ?? '').trim() };
    const options = (q.options ?? []).map((o) => o.trim());
    if (q.type === 'multi') return { ...base, options, correct: [...new Set((Array.isArray(q.correct) ? q.correct : [q.correct ?? 0]))].sort((a, b) => a - b) };
    if (q.type === 'match') return { ...base, rows: (q.rows ?? []).map((r) => r.trim()), options, correct: Array.isArray(q.correct) ? q.correct : [] };
    return { ...base, options, correct: typeof q.correct === 'number' ? q.correct : 0 };
  };
  const questions = input.questions.map(clean).filter((q) => q.text) as unknown as Question[];
  if (!input.title.trim()) return { error: 'Напишите название теста.' };
  if (!questions.length) return { error: 'Добавьте хотя бы один вопрос.' };
  for (const [i, q] of questions.entries()) {
    const n = (q.options ?? []).filter(Boolean).length;
    if (q.type === 'input' && !q.answer) return { error: `Вопрос ${i + 1}: напишите правильный ответ.` };
    if (q.type === 'choice' && (n < 2 || !q.options?.[q.correct as number])) return { error: `Вопрос ${i + 1}: нужно минимум 2 варианта и отмеченный правильный.` };
    if (q.type === 'multi' && (n < 2 || !(q.correct as number[]).length || (q.correct as number[]).length > 3)) return { error: `Вопрос ${i + 1}: отметьте от 1 до 3 правильных ответов.` };
    if (q.type === 'match' && (!q.rows?.length || q.rows.some((r) => !r) || (q.correct as number[]).length !== q.rows.length || (q.correct as number[]).some((c) => !q.options?.[c]))) return { error: `Вопрос ${i + 1}: для каждой строки соответствия выберите правильный ответ.` };
  }
  const row: Record<string, unknown> = { track: input.track, unit_id: input.unit_id, title: input.title.trim(), questions, published: input.published, updated_at: new Date().toISOString() };
  const tl = Math.round(Number(input.time_limit) || 0);
  if (tl < 0 || tl > 600) return { error: 'Время на тест — от 1 до 600 минут (или оставьте пустым).' };
  row.time_limit = tl || null;
  if (input.track !== 'ent') { row.opens_at = input.opens_at || null; row.due_at = input.due_at || null; } // дедлайн — тесты 6 класса и пробные ЕНТ
  const write = (r: Record<string, unknown>) => input.id
    ? supabase.from('tests').update(r).eq('id', input.id).select('id').single()
    : supabase.from('tests').insert(r).select('id').single();
  let res = await write(row);
  if (res.error && /time_limit/.test(res.error.message)) {
    // база ещё не обновлена файлом 011 — без таймера сохраняем как раньше
    if (tl) return { error: 'Чтобы включить таймер, выполните в Supabase файл supabase/011_timer_mistakes.sql.' };
    delete row.time_limit;
    res = await write(row);
  }
  if (res.error) return { error: 'Не удалось сохранить: ' + res.error.message };
  revalidatePath('/', 'layout');
  return { id: res.data.id as string };
}

/** Учитель меняет срок сдачи пробного ЕНТ: продлить/сократить на N дней, точная дата, закрыть сейчас или без срока. */
export async function setDeadline(form: FormData) {
  const { supabase } = await requireTeacher();
  const id = str(form, 'id'), op = str(form, 'op');
  const { data: t } = await supabase.from('tests').select('due_at').eq('id', id).maybeSingle();
  if (!t) return;
  let due: string | null = t.due_at;
  if (op === 'add') {
    const days = Number(str(form, 'days')) || 0;
    const base = t.due_at && new Date(t.due_at).getTime() > Date.now() ? new Date(t.due_at) : endOfToday();
    due = new Date(base.getTime() + days * 864e5).toISOString();
  } else if (op === 'set') {
    const v = str(form, 'due'); // «2026-12-15T23:59» — время Казахстана
    if (v) due = new Date(v + ':00+05:00').toISOString();
  } else if (op === 'close') due = new Date().toISOString();
  else if (op === 'none') due = null;
  await supabase.from('tests').update({ due_at: due, updated_at: new Date().toISOString() }).eq('id', id);
  revalidatePath('/', 'layout');
  redirect(`/teacher/mock/${id}?saved=1`);
}

/** Сегодня 23:59 по времени Казахстана. */
function endOfToday() {
  const d = new Date(Date.now() + 5 * 36e5);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59) - 5 * 36e5);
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

/** Учитель меняет имя, класс/группу, курс и телефон ученика. */
export async function updateStudent(form: FormData) {
  const { supabase } = await requireTeacher();
  const id = str(form, 'id');
  const full_name = str(form, 'full_name').replace(/\s+/g, ' ');
  if (!full_name) redirect(`/teacher/student/${id}?edit=1&err=name`);
  const track = str(form, 'track') === 'g6' ? 'g6' : 'ent';
  const { error } = await supabase.from('profiles').update({ full_name, class_name: str(form, 'class_name'), track, phone: str(form, 'phone') }).eq('id', id).eq('role', 'student');
  revalidatePath('/', 'layout');
  redirect(`/teacher/student/${id}?${error ? 'edit=1&err=' + encodeURIComponent(error.message) : 'saved=1'}`);
}

// ── Пересдача ─────────────────────────────────────────────────────
/** Дата «через N дней, 23:59 по Казахстану». */
function daysAhead(days: number) { return new Date(endOfToday().getTime() + days * 864e5).toISOString(); }
const almaty = (v: string) => (v ? new Date(v + ':00+05:00').toISOString() : null);

/** Ученик просит пересдачу пробного ЕНТ. */
export async function requestRetake(form: FormData) {
  const { supabase } = await requireStudent();
  const id = str(form, 'test_id');
  const { error } = await supabase.rpc('request_retake', { p_test: id, p_reason: str(form, 'reason') });
  revalidatePath('/', 'layout');
  redirect(`${str(form, 'back') || '/mock/' + id}?retake=${error ? 'err' : 'sent'}`);
}

/** Учитель обнуляет результат ученика (и при необходимости даёт личный срок). */
export async function resetResult(form: FormData) {
  const { supabase } = await requireTeacher();
  const user = str(form, 'user_id'), test = str(form, 'test_id');
  const days = Number(str(form, 'days')) || 0;
  const due = almaty(str(form, 'due')) ?? (days ? daysAhead(days) : null);
  const { error } = await supabase.rpc('reset_result', { p_user: user, p_test: test, p_due: due });
  revalidatePath('/', 'layout');
  redirect(`${str(form, 'back') || '/teacher/mock/' + test}${str(form, 'back').includes('?') ? '&' : '?'}${error ? 'err=' + encodeURIComponent(error.message) : 'reset=1'}`);
}

/** Учитель обнуляет результаты теста у всех учеников сразу — все смогут сдать заново. */
export async function resetAllResults(form: FormData) {
  const { supabase } = await requireTeacher();
  const test = str(form, 'test_id');
  const back = str(form, 'back') || '/teacher/tests';
  const { data } = await supabase.from('test_results').select('user_id').eq('test_id', test);
  const users = [...new Set((data ?? []).map((r) => r.user_id as string))];
  let err = '';
  for (const u of users) {
    const { error } = await supabase.rpc('reset_result', { p_user: u, p_test: test, p_due: null });
    if (error) { err = error.message; break; }
  }
  revalidatePath('/', 'layout');
  redirect(`${back}${back.includes('?') ? '&' : '?'}${err ? 'err=' + encodeURIComponent(err) : 'resetall=' + users.length}`);
}

/** Учитель даёт личный срок ученику, который не успел сдать. */
export async function extendDue(form: FormData) {
  const { supabase } = await requireTeacher();
  const user = str(form, 'user_id'), test = str(form, 'test_id');
  const due = almaty(str(form, 'due')) ?? daysAhead(Number(str(form, 'days')) || 3);
  const { error } = await supabase.rpc('extend_due', { p_user: user, p_test: test, p_due: due });
  revalidatePath('/', 'layout');
  redirect(`${str(form, 'back') || '/teacher/mock/' + test}${str(form, 'back').includes('?') ? '&' : '?'}${error ? 'err=' + encodeURIComponent(error.message) : 'ext=1'}`);
}

export async function rejectRetake(form: FormData) {
  const { supabase } = await requireTeacher();
  await supabase.rpc('reject_retake', { p_id: Number(str(form, 'id')) });
  revalidatePath('/', 'layout');
  const back = str(form, 'back') || '/teacher/mock';
  redirect(`${back}${back.includes('?') ? '&' : '?'}rej=1`);
}

// ── Профиль ───────────────────────────────────────────────────────
/** Ученик выбирает персонажа (или убирает аватар). */
export async function setAvatar(value: string | null) {
  const { supabase, user } = await requireStudent();
  const { error } = await supabase.rpc('set_avatar', { p_avatar: value });
  if (error) return { error: error.message.includes('function') ? 'Аватары ещё не включены: учителю нужно выполнить 013_profile.sql' : error.message };
  if (!value || value.startsWith('emoji:')) await removeOldPhotos(supabase, user.id, null);
  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Ученик загружает фото (уже сжатое в браузере до 320×320). */
export async function uploadAvatar(form: FormData) {
  const { supabase, user } = await requireStudent();
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) return { error: 'Файл не выбран' };
  if (file.size > 512 * 1024) return { error: 'Фото слишком большое' };
  if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type)) return { error: 'Нужна картинка (jpg, png или webp)' };
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
  const path = `${user.id}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: true });
  if (error) return { error: error.message.toLowerCase().includes('bucket') ? 'Фото ещё не включены: учителю нужно выполнить 013_profile.sql' : 'Не удалось загрузить: ' + error.message };
  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  const r = await supabase.rpc('set_avatar', { p_avatar: url });
  if (r.error) return { error: r.error.message };
  await removeOldPhotos(supabase, user.id, path);
  revalidatePath('/', 'layout');
  return { ok: true, url };
}

async function removeOldPhotos(supabase: Awaited<ReturnType<typeof createClient>>, uid: string, keep: string | null) {
  try {
    const { data } = await supabase.storage.from('avatars').list(uid);
    const old = (data ?? []).map((f) => `${uid}/${f.name}`).filter((p) => p !== keep);
    if (old.length) await supabase.storage.from('avatars').remove(old);
  } catch {}
}

// ── «Не понял задачу» ─────────────────────────────────────────────
export async function flagQuestion(testId: string, idx: number, note: string, on: boolean) {
  const { supabase } = await requireStudent();
  const { error } = await supabase.rpc('flag_question', { p_test: testId, p_idx: idx, p_note: note, p_on: on });
  if (error) return { error: error.message.includes('function') ? 'Кнопка ещё не включена: учителю нужно выполнить 014_flags.sql' : error.message };
  revalidatePath('/teacher/questions');
  return { ok: true };
}

export async function resolveFlags(form: FormData) {
  const { supabase } = await requireTeacher();
  await supabase.rpc('resolve_flags', { p_test: str(form, 'test_id'), p_idx: Number(str(form, 'idx')) });
  revalidatePath('/', 'layout');
  redirect('/teacher/questions?done=1');
}

/** Переименовать тест (учитель): меняется только название. */
export async function renameTest(id: string, title: string) {
  const { supabase } = await requireTeacher();
  const t = title.trim().slice(0, 200);
  if (!t) return { error: 'Название не может быть пустым.' };
  const { error } = await supabase.from('tests').update({ title: t, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return { error: 'Не удалось сохранить: ' + error.message };
  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Учитель открыл «Сдачи тестов» — всё, что сдано до этого момента, больше не новое. */
export async function markResultsSeen() {
  const { supabase, profile } = await requireTeacher();
  const now = new Date().toISOString();
  await supabase.from('profiles').update({ results_seen_at: now }).eq('id', profile.id);
  const { cookies } = await import('next/headers');
  (await cookies()).set('results_seen', now, { maxAge: 60 * 60 * 24 * 365, path: '/' });
}

/** Новые сдачи после момента since — для всплывающих уведомлений учителю. */
export async function pollResults(since: string) {
  const { supabase, profile } = await requireTeacher();
  const { getFeed } = await import('@/lib/feed');
  const items = await getFeed(supabase, profile.id, { since, limit: 20 });
  return items.map((i) => ({ id: i.id, name: i.name, group: i.group, title: i.title, pct: i.pct, score: i.score, max: i.max, created_at: i.created_at }));
}
