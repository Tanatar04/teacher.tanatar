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
