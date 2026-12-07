import Link from 'next/link';
import { signOut } from '@/app/actions';
import type { Profile } from '@/lib/auth';

type Item = { href: string; icon: string; label: string; soon?: boolean };

const STUDENT: Item[] = [
  { href: '/student', icon: '🏠', label: 'Главная' },
  { href: '/course', icon: '📚', label: 'Программа курса' },
  { href: '#', icon: '📝', label: 'Пробные ЕНТ', soon: true },
  { href: '#', icon: '🔁', label: 'Работа над ошибками', soon: true },
];
const TEACHER: Item[] = [
  { href: '/teacher', icon: '📊', label: 'Ученики и заявки' },
  { href: '/teacher/content', icon: '🎬', label: 'Видео и тесты' },
  { href: '#', icon: '📝', label: 'Пробные ЕНТ', soon: true },
  { href: '/course', icon: '👀', label: 'Курс глазами ученика' },
];

export default function Shell({ profile, active, children }: { profile: Profile; active: string; children: React.ReactNode }) {
  const items = profile.role === 'teacher' ? TEACHER : STUDENT;
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="logo"><i>∑</i> ЕНТ Математика</Link>
        {items.map((it) => it.soon ? (
          <span key={it.label} className="nav" style={{ opacity: .5, cursor: 'default' }}>{it.icon} {it.label}<span className="soon">скоро</span></span>
        ) : (
          <Link key={it.label} href={it.href} className={'nav' + (active === it.href ? ' on' : '')}>{it.icon} {it.label}</Link>
        ))}
        <div className="me">
          <b>{profile.full_name || 'Без имени'}</b>
          {profile.role === 'teacher' ? 'Учитель' : profile.class_name ? `Ученик · ${profile.class_name}` : 'Ученик'}
          <form action={signOut}><button>Выйти</button></form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
