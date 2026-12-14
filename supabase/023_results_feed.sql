-- 023: уведомления учителю о сданных тестах.
-- Запоминаем, когда учитель последний раз смотрел «Сдачи тестов», — всё, что сдано позже, считается новым.
-- Выполните в Supabase → SQL Editor → Run. Можно запускать повторно.
alter table public.profiles add column if not exists results_seen_at timestamptz;
