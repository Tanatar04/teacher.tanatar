-- Этап 2: тесты и отдельный раздел для 6 класса.
-- Выполните целиком в Supabase → SQL Editor → New query → Run. Можно запускать повторно.

-- Какой курс у ученика: 'ent' (11 класс, ЕНТ) или 'g6' (6 класс, только тесты)
alter table public.profiles add column if not exists track text not null default 'ent';
alter table public.profiles drop constraint if exists profiles_track_check;
alter table public.profiles add constraint profiles_track_check check (track in ('ent', 'g6'));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, class_name, phone, track)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'class_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    case when new.raw_user_meta_data->>'track' = 'g6' then 'g6' else 'ent' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Тесты. unit_id — урок ЕНТ ('05-2'); у тестов 6 класса unit_id = 'g6'.
-- questions: [{"type":"choice","text":"…","options":["…","…"],"correct":0}
--             {"type":"input","text":"…","answer":"9; 9,0"}]
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  track text not null check (track in ('ent', 'g6')),
  unit_id text not null,
  title text not null,
  questions jsonb not null default '[]'::jsonb,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tests_unit on public.tests (track, unit_id);

alter table public.test_results add column if not exists test_id uuid references public.tests(id) on delete cascade;
alter table public.test_results add column if not exists answers jsonb;
alter table public.test_results add column if not exists details jsonb;
alter table public.test_results add column if not exists track text;

-- Ответы к тестам видит только учитель: ученики получают вопросы через функции ниже
alter table public.tests enable row level security;
drop policy if exists "tests teacher" on public.tests;
create policy "tests teacher" on public.tests for all using (public.is_teacher()) with check (public.is_teacher());
-- Результаты пишет только функция проверки, напрямую ученик вставить балл не может
drop policy if exists "results write" on public.test_results;

-- Список опубликованных тестов курса (без вопросов)
create or replace function public.list_tests(p_track text)
returns table (id uuid, unit_id text, title text, question_count int)
language sql stable security definer set search_path = public as $$
  select t.id, t.unit_id, t.title, jsonb_array_length(t.questions)
  from tests t
  where t.track = p_track and t.published and public.is_approved()
  order by t.created_at;
$$;

-- Один тест без правильных ответов
create or replace function public.get_test(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'track', t.track, 'unit_id', t.unit_id, 'title', t.title,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object('type', coalesce(q->>'type', 'choice'), 'text', q->>'text', 'options', coalesce(q->'options', '[]'::jsonb)) order by i)
      from jsonb_array_elements(t.questions) with ordinality as x(q, i)
    ), '[]'::jsonb))
  from tests t
  where t.id = p_id and t.published and public.is_approved();
$$;

create or replace function public.norm_answer(s text) returns text
language sql immutable as $$
  select replace(regexp_replace(lower(coalesce(s, '')), '\s+', '', 'g'), ',', '.');
$$;

-- Проверка теста на сервере: ученик присылает ответы, функция считает баллы и сохраняет результат
create or replace function public.submit_test(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t tests;
  q jsonb;
  i int := 0;
  given text;
  ok boolean;
  right_text text;
  score int := 0;
  total int;
  details jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or not public.is_approved() then raise exception 'Нет доступа'; end if;
  select * into t from tests where id = p_id and published;
  if not found then raise exception 'Тест не найден'; end if;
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

grant select, insert, update, delete on public.tests to authenticated;
grant execute on function public.list_tests(text), public.get_test(uuid), public.submit_test(uuid, jsonb), public.norm_answer(text) to authenticated;
