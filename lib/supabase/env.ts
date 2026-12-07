// Supabase показывает ключ под одним из двух имён — подходят оба.
// .trim() — на случай лишних пробелов или кавычек при копировании.
const clean = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '');
export const SUPABASE_URL = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const SUPABASE_READY = /^https:\/\/.+/.test(SUPABASE_URL) && SUPABASE_KEY.length > 10;
