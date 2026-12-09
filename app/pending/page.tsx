import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import { signOut } from '@/app/actions';
import { langOf, tr } from '@/lib/i18n';

export default async function Pending() {
  const { profile } = await getSession();
  if (!profile) redirect('/login');
  if (homeFor(profile) !== '/pending') redirect(homeFor(profile));
  const rejected = profile.status === 'rejected';
  const t = tr(langOf(profile));
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 480, padding: 36, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>{rejected ? '🔒' : '⏳'}</div>
        <h1 style={{ fontSize: 24, marginBottom: 10 }}>{rejected ? t('Доступ не открыт', 'Қолжетімділік ашылмады') : t('Заявка отправлена', 'Өтінім жіберілді')}</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          {rejected
            ? t('Учитель пока не одобрил вашу заявку. Если это ошибка — напишите учителю.', 'Мұғалім өтініміңді әлі мақұлдаған жоқ. Егер бұл қате болса, мұғалімге жаз.')
            : <>{profile.full_name}, {t('учитель скоро проверит заявку и откроет доступ к урокам. Обновите страницу чуть позже.', 'мұғалім жақында өтініміңді тексеріп, қолжетімділік ашады. Бетті сәл кейінірек жаңарт.')}</>}
        </p>
        <form action={signOut}><button className="btn ghost">{t('Выйти', 'Шығу')}</button></form>
      </div>
    </div>
  );
}
