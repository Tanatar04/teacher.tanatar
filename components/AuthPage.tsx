import Link from 'next/link';
import AuthBox from './AuthBox';
import { Logo } from './Icon';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 24 }}>
      <Link href="/"><Logo /></Link>
      <div style={{ width: '100%', maxWidth: 440 }}><AuthBox start={mode} /></div>
    </div>
  );
}
