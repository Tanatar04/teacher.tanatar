import Link from 'next/link';
import AuthBox from './AuthBox';
import { Logo } from './Icon';
import { createClient } from '@/lib/supabase/server';
import { getGroups } from '@/lib/groups';

export default async function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const groups = await getGroups(await createClient());
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 24 }}>
      <Link href="/"><Logo /></Link>
      <div style={{ width: '100%', maxWidth: 440 }}><AuthBox start={mode} groups={groups} /></div>
    </div>
  );
}
