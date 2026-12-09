-- ОБНОВЛЕНИЕ САЙТА (011–014) — ОДИН ФАЙЛ.
-- Supabase → SQL Editor → «+ New query» (новая пустая вкладка) → вставьте ВЕСЬ этот текст → Run.
-- Можно запускать сколько угодно раз: ничего не сломается и не удалится.


-- ===================== 011_timer_mistakes.sql =====================
-- 011: таймер на тесты, «Работа над ошибками» (6 и 11 класс).
-- Выполните целиком в Supabase → SQL Editor (после 005).

-- ── Таймер ──────────────────────────────────────────────────────────
alter table public.tests add column if not exists time_limit int
  check (time_limit is null or time_limit between 1 and 600);

-- Попытка: когда ученик нажал «Начать» (по ней считается время)
create table if not exists public.test_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create unique index if not exists test_attempts_open on public.test_attempts (user_id, test_id) where finished_at is null;
alter table public.test_attempts enable row level security;
drop policy if exists "attempts read" on public.test_attempts;
create policy "attempts read" on public.test_attempts for select using (user_id = auth.uid() or public.is_teacher());
grant select on public.test_attempts to authenticated;

-- ── Проверка одного задания (общая для теста и работы над ошибками) ──
create or replace function public.grade_q(q jsonb, given text) returns jsonb
language plpgsql immutable set search_path = public as $$
declare
  typ text := coalesce(q->>'type', 'choice'); pts int := 0; qmax int := 1;
  sel int[]; cor int[]; parts text[]; errs int; right_text text;
  letters constant text := 'ABCDEFGH';
begin
  given := nullif(trim(coalesce(given, '')), '');
  if typ = 'input' then
    if given is not null and public.norm_answer(given) in (
      select public.norm_answer(a) from unnest(string_to_array(q->>'answer', ';')) as a where trim(a) <> '') then pts := 1; end if;
    right_text := trim(split_part(q->>'answer', ';', 1));
  elsif typ = 'multi' then
    qmax := 2;
    sel := coalesce((select array_agg(distinct x::int) from unnest(string_to_array(coalesce(given, ''), ',')) x where x ~ '^\d+$'), '{}');
    cor := array(select jsonb_array_elements_text(q->'correct')::int);
    errs := (select count(*) from unnest(sel) s where not s = any(cor)) + (select count(*) from unnest(cor) c where not c = any(sel));
    pts := case when errs = 0 then 2 when errs = 1 and cardinality(sel) > 0 then 1 else 0 end;
    right_text := (select string_agg(substr(letters, c + 1, 1) || ') ' || (q->'options'->>c), ';  ' order by c) from unnest(cor) c);
  elsif typ = 'match' then
    cor := array(select jsonb_array_elements_text(q->'correct')::int);
    qmax := cardinality(cor);
    parts := string_to_array(coalesce(given, ''), ',');
    pts := (select count(*) from generate_subscripts(cor, 1) k where parts[k] = cor[k]::text);
    right_text := (select string_agg(substr(letters, k, 1) || ') ' || (q->'options'->>cor[k]), ';  ' order by k) from generate_subscripts(cor, 1) k);
  else
    if given is not null and given = q->>'correct' then pts := 1; end if;
    right_text := substr(letters, (q->>'correct')::int + 1, 1) || ') ' || (q->'options'->>((q->>'correct')::int));
  end if;
  return jsonb_build_object('ok', pts = qmax, 'given', given, 'right', right_text, 'pts', pts, 'max', qmax);
end;
$$;

-- Тест для ученика (без ответов) + время и начало текущей попытки
create or replace function public.get_test(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'track', t.track, 'unit_id', t.unit_id, 'title', t.title, 'due_at', t.due_at,
    'time_limit', t.time_limit,
    'started_at', (select a.started_at from test_attempts a
                    where a.user_id = auth.uid() and a.test_id = t.id and a.finished_at is null
                      and (t.track = 'mock' or t.time_limit is null or a.started_at + make_interval(mins => t.time_limit + 5) > now())),
    'now', now(),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'type', coalesce(q->>'type', 'choice'), 'text', q->>'text', 'options', coalesce(q->'options', '[]'::jsonb),
        'figure', q->'figure', 'context', q->'context', 'rows', q->'rows') order by i)
      from jsonb_array_elements(t.questions) with ordinality as x(q, i)
    ), '[]'::jsonb))
  from tests t
  where t.id = p_id and t.published and public.can_take(t.track)
    and (t.opens_at is null or t.opens_at <= now());
$$;

-- Ученик нажал «Начать»: запоминаем время начала (повторное нажатие не сбрасывает таймер)
create or replace function public.start_test(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t tests; s timestamptz;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found or not public.can_take(t.track) or (t.opens_at is not null and t.opens_at > now()) then raise exception 'Тест не найден'; end if;
  if t.track = 'mock' and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
    raise exception 'Этот вариант уже сдан';
  end if;
  if t.track <> 'mock' and t.time_limit is not null then
    -- брошенная старая попытка обычного теста — начинаем заново
    delete from test_attempts where user_id = auth.uid() and test_id = t.id and finished_at is null
      and started_at + make_interval(mins => t.time_limit + 5) <= now();
  end if;
  insert into test_attempts (user_id, test_id) values (auth.uid(), t.id)
    on conflict (user_id, test_id) where finished_at is null do nothing;
  select started_at into s from test_attempts where user_id = auth.uid() and test_id = t.id and finished_at is null;
  return s;
end;
$$;

create or replace function public.submit_test(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t tests; q jsonb; i int := 0; g jsonb;
  score int := 0; total int := 0; details jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found or not public.can_take(t.track) or (t.opens_at is not null and t.opens_at > now()) then raise exception 'Тест не найден'; end if;
  -- после срока сдать нельзя, кроме тех, кто начал до срока (таймер ещё шёл)
  if t.due_at is not null and t.due_at < now() and not public.is_teacher()
     and not exists (select 1 from test_attempts where user_id = auth.uid() and test_id = t.id and finished_at is null and started_at <= t.due_at) then
    raise exception 'Срок сдачи этого варианта истёк';
  end if;
  if t.track = 'mock' and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
    raise exception 'Этот вариант уже сдан';
  end if;
  for q in select value from jsonb_array_elements(t.questions) loop
    g := public.grade_q(q, p_answers->>i);
    score := score + (g->>'pts')::int; total := total + (g->>'max')::int;
    details := details || g;
    i := i + 1;
  end loop;
  update test_attempts set finished_at = now() where user_id = auth.uid() and test_id = t.id and finished_at is null;
  insert into test_results (user_id, lesson_id, test_id, score, max_score, answers, details, track)
  values (auth.uid(), t.unit_id, t.id, score, total, p_answers, details, t.track);
  return jsonb_build_object('score', score, 'max', total, 'details', details);
end;
$$;

-- ── Работа над ошибками ─────────────────────────────────────────────
create table if not exists public.mistake_fixes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  q_index int not null,
  fixed_at timestamptz not null default now(),
  primary key (user_id, test_id, q_index)
);
alter table public.mistake_fixes enable row level security;
drop policy if exists "fixes read" on public.mistake_fixes;
create policy "fixes read" on public.mistake_fixes for select using (user_id = auth.uid() or public.is_teacher());
grant select on public.mistake_fixes to authenticated;

-- Ошибки ученика: задания, решённые неверно в последней попытке каждого теста
create or replace function public._wrong(p_user uuid)
returns table (test_id uuid, title text, track text, idx int, q jsonb, given jsonb, pts int, qmax int, at timestamptz, fixed boolean)
language sql stable security definer set search_path = public as $$
  with last as (
    select distinct on (r.test_id) r.test_id, r.details, r.created_at
    from test_results r where r.user_id = p_user and r.test_id is not null
    order by r.test_id, r.created_at desc
  )
  select t.id, t.title, t.track, (d.i - 1)::int,
    jsonb_build_object('type', coalesce(t.questions->(d.i::int - 1)->>'type', 'choice'), 'text', t.questions->(d.i::int - 1)->>'text',
      'options', coalesce(t.questions->(d.i::int - 1)->'options', '[]'::jsonb), 'figure', t.questions->(d.i::int - 1)->'figure',
      'context', t.questions->(d.i::int - 1)->'context', 'rows', t.questions->(d.i::int - 1)->'rows'),
    d.v->'given', coalesce((d.v->>'pts')::int, 0), coalesce((d.v->>'max')::int, 1), l.created_at,
    exists (select 1 from mistake_fixes f where f.user_id = p_user and f.test_id = t.id and f.q_index = d.i - 1 and f.fixed_at > l.created_at)
  from last l join tests t on t.id = l.test_id
  cross join lateral jsonb_array_elements(l.details) with ordinality as d(v, i)
  where not coalesce((d.v->>'ok')::boolean, false) and t.questions->(d.i::int - 1) is not null;
$$;
revoke execute on function public._wrong(uuid) from public, anon, authenticated;

create or replace function public.my_mistakes() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('test_id', w.test_id, 'title', w.title, 'track', w.track, 'idx', w.idx,
    'q', w.q, 'given', w.given, 'pts', w.pts, 'max', w.qmax, 'at', w.at, 'fixed', w.fixed) order by w.at desc, w.idx), '[]'::jsonb)
  from public._wrong(auth.uid()) w;
$$;

-- Сколько ошибок осталось / исправлено (ученик — свои, учитель — любого ученика)
create or replace function public.mistakes_stat(p_user uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := coalesce(p_user, auth.uid());
begin
  if u <> auth.uid() and not public.is_teacher() then raise exception 'Нет доступа'; end if;
  return (select jsonb_build_object('open', count(*) filter (where not fixed), 'fixed', count(*) filter (where fixed)) from public._wrong(u));
end;
$$;

-- Ученик решает задание заново
create or replace function public.check_mistake(p_test uuid, p_idx int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare q jsonb; g jsonb;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  if not exists (select 1 from test_results where user_id = auth.uid() and test_id = p_test) then raise exception 'Задание не найдено'; end if;
  select t.questions->p_idx into q from tests t where t.id = p_test;
  if q is null then raise exception 'Задание не найдено'; end if;
  g := public.grade_q(q, p_answer);
  if (g->>'ok')::boolean then
    insert into mistake_fixes (user_id, test_id, q_index) values (auth.uid(), p_test, p_idx)
      on conflict (user_id, test_id, q_index) do update set fixed_at = now();
  end if;
  return g;
end;
$$;

revoke execute on function public.grade_q(jsonb, text) from public, anon, authenticated;
grant execute on function public.get_test(uuid), public.start_test(uuid), public.submit_test(uuid, jsonb),
  public.my_mistakes(), public.mistakes_stat(uuid), public.check_mistake(uuid, int, text) to authenticated;

-- ===================== 012_retakes.sql =====================
-- 012: пересдача. Учитель обнуляет результат ученика и (если нужно) даёт ему личный срок.
-- Ученик может попросить пересдачу через сайт. Выполните целиком в Supabase → SQL Editor (после 011).

-- Личный срок сдачи для одного ученика
create table if not exists public.test_extensions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  due_at timestamptz not null,
  primary key (user_id, test_id)
);
alter table public.test_extensions enable row level security;
drop policy if exists "ext read" on public.test_extensions;
create policy "ext read" on public.test_extensions for select using (user_id = auth.uid() or public.is_teacher());
grant select on public.test_extensions to authenticated;

-- Заявки на пересдачу (и журнал обнулений)
create table if not exists public.retake_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  old_score int, old_max int,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists retake_one_pending on public.retake_requests (user_id, test_id) where status = 'pending';
alter table public.retake_requests enable row level security;
drop policy if exists "retake read" on public.retake_requests;
create policy "retake read" on public.retake_requests for select using (user_id = auth.uid() or public.is_teacher());
grant select on public.retake_requests to authenticated;

-- Срок для конкретного ученика: общий срок или его личный (что позже)
create or replace function public.due_for(p_test uuid, p_due timestamptz, p_user uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select case when p_due is null then null
    else greatest(p_due, (select e.due_at from test_extensions e where e.user_id = p_user and e.test_id = p_test)) end;
$$;

-- Списки и тест показывают ученику его личный срок
create or replace function public.list_tests(p_track text)
returns table (id uuid, unit_id text, title text, question_count int, opens_at timestamptz, due_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.unit_id, t.title, jsonb_array_length(t.questions), t.opens_at, public.due_for(t.id, t.due_at, auth.uid()), t.created_at
  from tests t
  where t.track = p_track and t.published and public.can_take(t.track)
    and (t.opens_at is null or t.opens_at <= now())
  order by coalesce(t.opens_at, t.created_at);
$$;

create or replace function public.get_test(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'track', t.track, 'unit_id', t.unit_id, 'title', t.title, 'due_at', public.due_for(t.id, t.due_at, auth.uid()),
    'time_limit', t.time_limit,
    'started_at', (select a.started_at from test_attempts a
                    where a.user_id = auth.uid() and a.test_id = t.id and a.finished_at is null
                      and (t.track = 'mock' or t.time_limit is null or a.started_at + make_interval(mins => t.time_limit + 5) > now())),
    'now', now(),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'type', coalesce(q->>'type', 'choice'), 'text', q->>'text', 'options', coalesce(q->'options', '[]'::jsonb),
        'figure', q->'figure', 'context', q->'context', 'rows', q->'rows') order by i)
      from jsonb_array_elements(t.questions) with ordinality as x(q, i)
    ), '[]'::jsonb))
  from tests t
  where t.id = p_id and t.published and public.can_take(t.track)
    and (t.opens_at is null or t.opens_at <= now());
$$;

create or replace function public.submit_test(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t tests; q jsonb; i int := 0; g jsonb; due timestamptz;
  score int := 0; total int := 0; details jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found or not public.can_take(t.track) or (t.opens_at is not null and t.opens_at > now()) then raise exception 'Тест не найден'; end if;
  due := public.due_for(t.id, t.due_at, auth.uid());
  -- после срока сдать нельзя, кроме тех, кто начал до срока (таймер ещё шёл)
  if due is not null and due < now() and not public.is_teacher()
     and not exists (select 1 from test_attempts where user_id = auth.uid() and test_id = t.id and finished_at is null and started_at <= due) then
    raise exception 'Срок сдачи этого варианта истёк';
  end if;
  if t.track = 'mock' and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
    raise exception 'Этот вариант уже сдан';
  end if;
  for q in select value from jsonb_array_elements(t.questions) loop
    g := public.grade_q(q, p_answers->>i);
    score := score + (g->>'pts')::int; total := total + (g->>'max')::int;
    details := details || g;
    i := i + 1;
  end loop;
  update test_attempts set finished_at = now() where user_id = auth.uid() and test_id = t.id and finished_at is null;
  insert into test_results (user_id, lesson_id, test_id, score, max_score, answers, details, track)
  values (auth.uid(), t.unit_id, t.id, score, total, p_answers, details, t.track);
  return jsonb_build_object('score', score, 'max', total, 'details', details);
end;
$$;

-- Ученик просит пересдачу (вариант сдан или срок пропущен)
create or replace function public.request_retake(p_test uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare t tests;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_test and published;
  if not found or not public.can_take(t.track) then raise exception 'Тест не найден'; end if;
  if not exists (select 1 from test_results where user_id = auth.uid() and test_id = p_test)
     and not (public.due_for(t.id, t.due_at, auth.uid()) < now()) then
    raise exception 'Этот вариант можно сдать и так';
  end if;
  insert into retake_requests (user_id, test_id, reason) values (auth.uid(), p_test, left(coalesce(trim(p_reason), ''), 500))
    on conflict (user_id, test_id) where status = 'pending' do update set reason = excluded.reason, created_at = now();
end;
$$;

-- Учитель обнуляет результат ученика: удаляются его попытки по тесту, можно задать личный срок
create or replace function public.reset_result(p_user uuid, p_test uuid, p_due timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.is_teacher() then raise exception 'Только для учителя'; end if;
  select score, max_score into r from test_results where user_id = p_user and test_id = p_test order by created_at desc limit 1;
  update retake_requests set status = 'approved', decided_at = now(), old_score = r.score, old_max = r.max_score
    where user_id = p_user and test_id = p_test and status = 'pending';
  if not found then
    insert into retake_requests (user_id, test_id, reason, status, old_score, old_max, decided_at)
    values (p_user, p_test, 'Обнулено учителем', 'approved', r.score, r.max_score, now());
  end if;
  delete from test_results where user_id = p_user and test_id = p_test;
  delete from test_attempts where user_id = p_user and test_id = p_test;
  delete from mistake_fixes where user_id = p_user and test_id = p_test;
  if p_due is not null then
    insert into test_extensions (user_id, test_id, due_at) values (p_user, p_test, p_due)
      on conflict (user_id, test_id) do update set due_at = excluded.due_at;
  end if;
end;
$$;

-- Учитель даёт личный срок тому, кто не успел сдать (без обнуления)
create or replace function public.extend_due(p_user uuid, p_test uuid, p_due timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'Только для учителя'; end if;
  insert into test_extensions (user_id, test_id, due_at) values (p_user, p_test, p_due)
    on conflict (user_id, test_id) do update set due_at = excluded.due_at;
  update retake_requests set status = 'approved', decided_at = now() where user_id = p_user and test_id = p_test and status = 'pending';
end;
$$;

create or replace function public.reject_retake(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'Только для учителя'; end if;
  update retake_requests set status = 'rejected', decided_at = now() where id = p_id and status = 'pending';
end;
$$;

revoke execute on function public.due_for(uuid, timestamptz, uuid) from public, anon;
grant execute on function public.due_for(uuid, timestamptz, uuid), public.list_tests(text), public.get_test(uuid), public.submit_test(uuid, jsonb),
  public.request_retake(uuid, text), public.reset_result(uuid, uuid, timestamptz), public.extend_due(uuid, uuid, timestamptz),
  public.reject_retake(bigint) to authenticated;

-- ===================== 013_profile.sql =====================
-- 013: профиль ученика — аватар (фото или персонаж).
-- Выполните целиком в Supabase → SQL Editor (после 012).

alter table public.profiles add column if not exists avatar text;

-- Ученик меняет у себя только аватар. Имя, класс, курс и телефон меняет учитель.
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() пуст, когда запрос идёт из SQL Editor — там можно всё
  if auth.uid() is not null and not public.is_teacher() then
    new.role := old.role;
    new.status := old.status;
    new.full_name := old.full_name;
    new.class_name := old.class_name;
    new.track := old.track;
    new.phone := old.phone;
  end if;
  return new;
end;
$$;

-- Аватар: «emoji:🦊» или ссылка на фото из хранилища avatars
create or replace function public.set_avatar(p_avatar text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  if p_avatar is not null and not (
       p_avatar ~ '^emoji:.{1,16}$'
    or p_avatar ~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/avatars/' || auth.uid()::text || '/')
  ) then
    raise exception 'Неверный аватар';
  end if;
  update profiles set avatar = p_avatar where id = auth.uid();
end;
$$;
grant execute on function public.set_avatar(text) to authenticated;

-- Хранилище фото: публичное чтение, каждый пишет только в свою папку <id>/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 524288, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "avatars read" on storage.objects;
create policy "avatars read" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "avatars insert own" on storage.objects;
create policy "avatars insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars update own" on storage.objects;
create policy "avatars update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars delete own" on storage.objects;
create policy "avatars delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===================== 014_flags.sql =====================
-- 014: кнопка «Не понял задачу». Ученик отмечает задание (можно с комментарием),
-- учитель видит список и отмечает «Разобрали». Выполните целиком в Supabase → SQL Editor (после 013).

create table if not exists public.question_flags (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  q_index int not null check (q_index >= 0),
  note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, test_id, q_index)
);
create index if not exists question_flags_open on public.question_flags (test_id, q_index) where resolved_at is null;
alter table public.question_flags enable row level security;
drop policy if exists "flags read" on public.question_flags;
create policy "flags read" on public.question_flags for select using (user_id = auth.uid() or public.is_teacher());
grant select on public.question_flags to authenticated;

-- Ученик отмечает (p_on = true) или снимает отметку с задания
create or replace function public.flag_question(p_test uuid, p_idx int, p_note text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  if not p_on then
    delete from question_flags where user_id = auth.uid() and test_id = p_test and q_index = p_idx and resolved_at is null;
    return;
  end if;
  if not exists (select 1 from tests t where t.id = p_test and p_idx >= 0 and p_idx < jsonb_array_length(t.questions)) then
    raise exception 'Задание не найдено';
  end if;
  if not exists (select 1 from test_results where user_id = auth.uid() and test_id = p_test) then
    raise exception 'Сначала решите тест';
  end if;
  insert into question_flags (user_id, test_id, q_index, note) values (auth.uid(), p_test, p_idx, left(coalesce(trim(p_note), ''), 500))
  on conflict (user_id, test_id, q_index) do update set note = excluded.note, created_at = now(), resolved_at = null;
end;
$$;

-- Учитель: «Разобрали» — закрывает все отметки по заданию
create or replace function public.resolve_flags(p_test uuid, p_idx int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'Только для учителя'; end if;
  update question_flags set resolved_at = now() where test_id = p_test and q_index = p_idx and resolved_at is null;
end;
$$;

grant execute on function public.flag_question(uuid, int, text, boolean), public.resolve_flags(uuid, int) to authenticated;
