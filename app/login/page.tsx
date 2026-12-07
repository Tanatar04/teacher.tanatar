import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import AuthPage from '@/components/AuthPage';

export default async function Login() {
  const { profile } = await getSession();
  if (profile) redirect(homeFor(profile));
  return <AuthPage mode="login" />;
}
