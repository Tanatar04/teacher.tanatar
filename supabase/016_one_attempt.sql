-- 016: любой тест (6 класс, 11 класс, пробный ЕНТ) ученик сдаёт ОДИН раз.
-- Второй раз — только если учитель одобрит заявку на пересдачу (кнопка «Обнулить и разрешить»).
-- Выполните целиком в Supabase → SQL Editor → Run. Можно запускать повторно.

create or replace function public.start_test(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t tests; s timestamptz;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found or not public.can_take(t.track) or (t.opens_at is not null and t.opens_at > now()) then raise exception 'Тест не найден'; end if;
  if not public.is_teacher() and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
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
  if not public.is_teacher() and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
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
