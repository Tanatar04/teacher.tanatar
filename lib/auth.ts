import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import { SUPABASE_READY } from './supabase/env';

export type Profile = { id: string; full_name: string; class_name: string; phone: string; role: 'student' | 'teacher'; track: 'ent' | 'g6'; status: 'pending' | 'approved' | 'rejected'; created_at: string; avatar?: string | null };

export async function getSession() {
  if (!SUPABASE_READY) redirect('/setup');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return { supabase, user, profile: data as Profile | null, profileError: error?.message ?? null };
}

/** Только для одобренных учеников (и учителя). track — какой курс нужен странице. */
export async function requireStudent(track?: 'ent' | 'g6') {
  const s = await getSession();
  if (!s.user || !s.profile) redirect('/login');
  if (s.profile.role !== 'teacher' && s.profile.status !== 'approved') redirect('/pending');
  if (track && s.profile.role !== 'teacher' && (s.profile.track ?? 'ent') !== track) redirect(homeFor(s.profile));
  return s as typeof s & { profile: Profile };
}

export async function requireTeacher() {
  const s = await getSession();
  if (!s.user || !s.profile) redirect('/login');
  if (s.profile.role !== 'teacher') redirect('/student');
  return s as typeof s & { profile: Profile };
}

export function homeFor(p: Profile | null) {
  if (!p) return '/login';
  if (p.role === 'teacher') return '/teacher';
  if (p.status !== 'approved') return '/pending';
  return p.track === 'g6' ? '/g6' : '/student';
}
