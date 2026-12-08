-- Этап 4: группы 11 класса (МГР, МФР и т.д.). Ученик выбирает группу при регистрации (6 классу группа не нужна),
-- учитель управляет списком на сайте. Выполните в Supabase → SQL Editor → Run. Можно запускать повторно.

create table if not exists public.class_groups (
  id bigint generated always as identity primary key,
  track text not null check (track in ('ent', 'g6')),
  name text not null,
  created_at timestamptz not null default now(),
  unique (track, name)
);

alter table public.class_groups enable row level security;
-- список групп нужен на странице регистрации, ещё до входа — поэтому читать могут все
drop policy if exists "groups read" on public.class_groups;
create policy "groups read" on public.class_groups for select using (true);
drop policy if exists "groups write" on public.class_groups;
create policy "groups write" on public.class_groups for all using (public.is_teacher()) with check (public.is_teacher());

grant select on public.class_groups to anon, authenticated;
grant insert, update, delete on public.class_groups to authenticated;

insert into public.class_groups (track, name) values ('ent', 'МГР'), ('ent', 'МФР')
on conflict (track, name) do nothing;
