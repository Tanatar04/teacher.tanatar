import { redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getProfileStats } from '@/lib/profile';
import Shell from '@/components/Shell';
import ProfileView from '@/components/ProfileView';
import { langOf } from '@/lib/i18n';

export default async function MyProfile() {
  const { supabase, profile } = await requireStudent();
  if (profile.role === 'teacher') redirect('/teacher');
  const lang = langOf(profile);
  const s = await getProfileStats(supabase, profile.id, profile.track === 'g6' ? 'g6' : 'ent', lang);
  return (
    <Shell profile={profile} active="/profile">
      <ProfileView p={profile} s={s} own lang={lang} />
    </Shell>
  );
}
