import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeacher, type Profile } from '@/lib/auth';
import { getProfileStats } from '@/lib/profile';
import Shell from '@/components/Shell';
import ProfileView from '@/components/ProfileView';

export default async function StudentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireTeacher();
  const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const st = data as Profile;
  const s = await getProfileStats(supabase, id, st.track === 'g6' ? 'g6' : 'ent');
  return (
    <Shell profile={profile} active="/teacher">
      <div className="crumbs"><Link href={`/teacher/student/${id}`}>← Прогресс ученика</Link></div>
      <ProfileView p={st} s={s} own={false} />
    </Shell>
  );
}
