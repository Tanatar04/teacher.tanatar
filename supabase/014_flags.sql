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
