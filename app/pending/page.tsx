import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import { signOut } from '@/app/actions';

export default async function Pending() {
  const { profile } = await getSession();
  if (!profile) redirect('/login');
  if (homeFor(profile) !== '/pending') redirect(homeFor(profile));
  const rejected = profile.status === 'rejected';
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 480, padding: 36, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>{rejected ? '🔒' : '⏳'}</div>
        <h1 style={{ fontSize: 24, marginBottom: 10 }}>{rejected ? 'Доступ не открыт' : 'Заявка отправлена'}</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          {rejected
            ? 'Учитель пока не одобрил вашу заявку. Если это ошибка — напишите учителю.'
            : <>{profile.full_name}, учитель скоро проверит заявку и откроет доступ к урокам. Обновите страницу чуть позже.</>}
        </p>
        <form action={signOut}><button className="btn ghost">Выйти</button></form>
      </div>
    </div>
  );
}
