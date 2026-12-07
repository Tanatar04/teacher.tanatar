-- Этап 3: пробные ЕНТ (еженедельные варианты для 11 класса).
-- Выполните целиком в Supabase → SQL Editor → New query → Run. Можно запускать повторно.

alter table public.tests drop constraint if exists tests_track_check;
alter table public.tests add constraint tests_track_check check (track in ('ent', 'g6', 'mock'));
alter table public.tests add column if not exists opens_at timestamptz;  -- когда вариант появится у учеников
alter table public.tests add column if not exists due_at timestamptz;    -- срок сдачи

-- Кто может решать тест: 6 класс — тесты g6, 11 класс — тесты ent и пробные ЕНТ, учитель — всё
create or replace function public.can_take(p_track text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'teacher' or (p.status = 'approved' and (
        (p.track = 'g6' and p_track = 'g6') or (p.track = 'ent' and p_track in ('ent', 'mock'))))));
$$;

drop function if exists public.list_tests(text);
create function public.list_tests(p_track text)
returns table (id uuid, unit_id text, title text, question_count int, opens_at timestamptz, due_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.unit_id, t.title, jsonb_array_length(t.questions), t.opens_at, t.due_at, t.created_at
  from tests t
  where t.track = p_track and t.published and public.can_take(t.track)
    and (t.opens_at is null or t.opens_at <= now())
  order by coalesce(t.opens_at, t.created_at);
$$;

create or replace function public.get_test(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'track', t.track, 'unit_id', t.unit_id, 'title', t.title, 'due_at', t.due_at,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object('type', coalesce(q->>'type', 'choice'), 'text', q->>'text', 'options', coalesce(q->'options', '[]'::jsonb)) order by i)
      from jsonb_array_elements(t.questions) with ordinality as x(q, i)
    ), '[]'::jsonb))
  from tests t
  where t.id = p_id and t.published and public.can_take(t.track)
    and (t.opens_at is null or t.opens_at <= now());
$$;

-- Проверка теста. Пробный ЕНТ можно сдать только один раз — как на настоящем экзамене.
create or replace function public.submit_test(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t tests; q jsonb; i int := 0; given text; ok boolean; right_text text;
  score int := 0; total int; details jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found or not public.can_take(t.track) or (t.opens_at is not null and t.opens_at > now()) then raise exception 'Тест не найден'; end if;
  if t.track = 'mock' and exists (select 1 from test_results where user_id = auth.uid() and test_id = t.id) then
    raise exception 'Этот вариант уже сдан';
  end if;
  total := jsonb_array_length(t.questions);
  for q in select value from jsonb_array_elements(t.questions) loop
    given := p_answers->>i;
    if coalesce(q->>'type', 'choice') = 'input' then
      ok := given is not null and public.norm_answer(given) in (
        select public.norm_answer(a) from unnest(string_to_array(q->>'answer', ';')) as a where trim(a) <> '');
      right_text := split_part(q->>'answer', ';', 1);
    else
      ok := given is not null and given = q->>'correct';
      right_text := q->'options'->>((q->>'correct')::int);
    end if;
    if ok then score := score + 1; end if;
    details := details || jsonb_build_object('ok', ok, 'given', given, 'right', trim(right_text));
    i := i + 1;
  end loop;
  insert into test_results (user_id, lesson_id, test_id, score, max_score, answers, details, track)
  values (auth.uid(), t.unit_id, t.id, score, total, p_answers, details, t.track);
  return jsonb_build_object('score', score, 'max', total, 'details', details);
end;
$$;

-- Средний балл класса и моё место по каждому пробному ЕНТ (без доступа к чужим именам)
create or replace function public.mock_stats()
returns table (test_id uuid, takers int, avg_score numeric, best_score int, my_place int)
language sql stable security definer set search_path = public as $$
  with r as (
    select tr.test_id, tr.user_id, tr.score
    from test_results tr join tests t on t.id = tr.test_id
    where t.track = 'mock' and public.can_take('mock')
  )
  select r.test_id, count(*)::int, round(avg(r.score), 1), max(r.score),
    (select case when bool_or(r3.user_id = auth.uid()) then 1 + count(*) filter (where r3.score > (select r4.score from r r4 where r4.test_id = r.test_id and r4.user_id = auth.uid())) end
       from r r3 where r3.test_id = r.test_id)::int
  from r group by r.test_id;
$$;

grant execute on function public.can_take(text), public.list_tests(text), public.get_test(uuid), public.submit_test(uuid, jsonb), public.mock_stats() to authenticated;
