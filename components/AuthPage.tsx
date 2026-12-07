import Link from 'next/link';
import AuthForm from './AuthForm';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 32 }}>
        <Link href="/" className="logo" style={{ color: 'var(--ink)', padding: '0 0 20px' }}><i style={{ color: '#fff' }}>∑</i> ЕНТ Математика</Link>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          {mode === 'login' ? 'Рады видеть вас снова.' : 'После регистрации учитель проверит заявку и откроет доступ к урокам.'}
        </p>
        <AuthForm mode={mode} />
      </div>
    </div>
  );
}
