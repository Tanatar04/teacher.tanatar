// Supabase показывает ключ под одним из двух имён — подходят оба.
// .trim() — на случай лишних пробелов или кавычек при копировании.
const clean = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '');
// Публичные значения проекта (не секрет: они и так видны в браузере, данные защищают правила RLS).
// Переменные окружения Vercel, если заданы, имеют приоритет.
const DEFAULT_URL = 'https://wesjsocfymmpfpvojwjz.supabase.co';
const DEFAULT_KEY = 'sb_publishable_qRuiuH8kRjXvRnlWN3ktkQ_SbT6259u';

export const SUPABASE_URL = clean(process.env.NEXT_PUBLIC_SUPABASE_URL) || DEFAULT_URL;
export const SUPABASE_KEY = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || DEFAULT_KEY;
export const SUPABASE_READY = /^https?:\/\/.+/.test(SUPABASE_URL) && SUPABASE_KEY.length > 10;
