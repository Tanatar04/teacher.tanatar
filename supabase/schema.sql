-- ЕНТ Математика: схема базы данных.
-- Выполните целиком в Supabase → SQL Editor → New query → Run.

-- Профили пользователей
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  class_name text not null default '',
  phone text not null default '',
  role text not null default 'student' check (role in ('student', 'teacher')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- Видео и конспект к каждому уроку (id урока вида '05-2')
create table if not exists public.lesson_content (
  lesson_id text primary key,
  video_url text,
  notes text,
  updated_at timestamptz not null default now()
);

-- Пройденные уроки
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Результаты тестов (тесты добавим следующим этапом)
create table if not exists public.test_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null,
  score int not null,
  max_score int not null,
  created_at timestamptz not null default now()
);

-- Проверки ролей (security definer, чтобы не было рекурсии в политиках)
create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'teacher');
$$;

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and (status = 'approved' or role = 'teacher'));
$$;

-- Профиль создаётся автоматически при регистрации, со статусом "ожидает одобрения"
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, class_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'class_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ученик не может сам себя одобрить или сделать учителем
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() пуст, когда запрос идёт из SQL Editor — там можно всё
  if auth.uid() is not null and not public.is_teacher() then
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- Права доступа (RLS)
alter table public.profiles enable row level security;
alter table public.lesson_content enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.test_results enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select
  using (id = auth.uid() or public.is_teacher());
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update
  using (id = auth.uid() or public.is_teacher());

drop policy if exists "content read" on public.lesson_content;
create policy "content read" on public.lesson_content for select
  using (public.is_approved());
drop policy if exists "content write" on public.lesson_content;
create policy "content write" on public.lesson_content for all
  using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "progress read" on public.lesson_progress;
create policy "progress read" on public.lesson_progress for select
  using (user_id = auth.uid() or public.is_teacher());
drop policy if exists "progress write" on public.lesson_progress;
create policy "progress write" on public.lesson_progress for insert
  with check (user_id = auth.uid() and public.is_approved());
drop policy if exists "progress delete" on public.lesson_progress;
create policy "progress delete" on public.lesson_progress for delete
  using (user_id = auth.uid());

drop policy if exists "results read" on public.test_results;
create policy "results read" on public.test_results for select
  using (user_id = auth.uid() or public.is_teacher());
drop policy if exists "results write" on public.test_results;
create policy "results write" on public.test_results for insert
  with check (user_id = auth.uid() and public.is_approved());

-- ПОСЛЕ того как вы сами зарегистрируетесь на сайте, сделайте себя учителем
-- (замените почту на свою и выполните эту строку отдельно):
-- update public.profiles set role = 'teacher', status = 'approved'
--   where id = (select id from auth.users where email = 'ваша@почта');

-- Права для сайта на чтение и запись таблиц (в новых проектах Supabase они не выдаются сами).
-- Что именно можно читать и менять, всё равно решают правила RLS выше.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.lesson_content, public.lesson_progress, public.test_results to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_teacher(), public.is_approved() to anon, authenticated;
