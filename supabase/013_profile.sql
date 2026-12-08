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
