import type { SupabaseClient } from '@supabase/supabase-js';

export type Group = { id: number; track: 'ent' | 'g6'; name: string };

export async function getGroups(supabase: SupabaseClient): Promise<Group[]> {
  const { data } = await supabase.from('class_groups').select('id, track, name').order('name');
  return (data ?? []) as Group[];
}
