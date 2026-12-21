-- ============================================================
-- Переименование: «… · Тест ЕНТ» -> «… · Уровень A (базовый)».
-- Как выполнить: Supabase -> SQL Editor -> New query -> вставьте ВЕСЬ этот файл -> Run.
-- Повторный запуск безопасен.
-- ============================================================

update public.tests t
set title = replace(t.title, ' · Тест ЕНТ', ' · Уровень A (базовый)')
where t.track = 'ent'
  and t.title like '% · Тест ЕНТ'
  and not exists (
    select 1 from public.tests x
    where x.title = replace(t.title, ' · Тест ЕНТ', ' · Уровень A (базовый)')
  );
