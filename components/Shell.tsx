import Link from 'next/link';
import { signOut } from '@/app/actions';
import type { Profile } from '@/lib/auth';
import Icon, { Logo } from './Icon';
import Avatar from './Avatar';
import { createClient } from '@/lib/supabase/server';
import { langOf, tr } from '@/lib/i18n';
import { newCount, seenAt } from '@/lib/feed';
import TeacherPulse from './TeacherPulse';

type Item = { href: string; icon: string; label: string; soon?: boolean };

const ENT: Item[] = [
  { href: '/student', icon: 'home', label: 'Главная' },
  { href: '/course', icon: 'book', label: 'Программа курса' },
  { href: '/results', icon: 'test', label: 'Мои тесты' },
  { href: '/mock', icon: 'trophy', label: 'Пробные ЕНТ' },
  { href: '/mistakes', icon: 'redo', label: 'Работа над ошибками' },
  { href: '/formulas', icon: 'sigma', label: 'Шпаргалки' },
  { href: '/profile', icon: 'user', label: 'Мой профиль' },
];
const G6: Item[] = [
  { href: '/g6', icon: 'home', label: 'Мои тесты' },
  { href: '/results', icon: 'trophy', label: 'Мои результаты' },
  { href: '/mistakes', icon: 'redo', label: 'Работа над ошибками' },
  { href: '/formulas', icon: 'sigma', label: 'Шпаргалки' },
  { href: '/profile', icon: 'user', label: 'Мой профиль' },
];
const G6_KK: Item[] = [
  { href: '/g6', icon: 'home', label: 'Менің тесттерім' },
  { href: '/results', icon: 'trophy', label: 'Менің нәтижелерім' },
  { href: '/mistakes', icon: 'redo', label: 'Қатемен жұмыс' },
  { href: '/formulas', icon: 'sigma', label: 'Формулалар' },
  { href: '/profile', icon: 'user', label: 'Менің профилім' },
];
const TEACHER: Item[] = [
  { href: '/teacher', icon: 'users', label: 'Ученики и заявки' },
  { href: '/teacher/feed', icon: 'bell', label: 'Сдачи тестов' },
  { href: '/teacher/content', icon: 'video', label: 'Видеоуроки' },
  { href: '/teacher/tests', icon: 'test', label: 'Тесты' },
  { href: '/teacher/mock', icon: 'trophy', label: 'Пробные ЕНТ' },
  { href: '/teacher/questions', icon: 'help', label: 'Вопросы учеников' },
  { href: '/course', icon: 'eye', label: 'Курс ЕНТ' },
  { href: '/formulas', icon: 'sigma', label: 'Шпаргалки' },
  { href: '/g6', icon: 'six', label: 'Кабинет 6 класса' },
];

export default async function Shell({ profile, active, children, badge = {} }: { profile: Profile; active: string; children: React.ReactNode; badge?: Record<string, number | string> }) {
  if (profile.role === 'teacher') {
    // красный счётчик новых заявок у пункта «Ученики и заявки»
    const supabase = await createClient();
    const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('status', 'pending');
    if (count) badge = { ...badge, '/teacher': count };
    const { data: rqs } = await supabase.from('retake_requests').select('id, tests(track)').eq('status', 'pending');
    const rqMock = (rqs ?? []).filter((r) => (r.tests as unknown as { track: string } | null)?.track === 'mock').length;
    const rqTests = (rqs ?? []).length - rqMock;
    if (rqMock) badge = { ...badge, '/teacher/mock': rqMock };
    if (rqTests) badge = { ...badge, '/teacher/tests': rqTests };
    const { data: fl } = await supabase.from('question_flags').select('test_id, q_index').is('resolved_at', null);
    const nq = new Set((fl ?? []).map((f) => f.test_id + ':' + f.q_index)).size;
    if (nq) badge = { ...badge, '/teacher/questions': nq };
    // красный счётчик новых сдач тестов (с последнего просмотра «Сдачи тестов»)
    if (active !== '/teacher/feed') {
      const nr = await newCount(supabase, profile.id, await seenAt(profile));
      if (nr) badge = { ...badge, '/teacher/feed': Math.min(nr, 99) };
    }
  }
  if (profile.role !== 'teacher') {
    // красный счётчик неисправленных ошибок
    const supabase = await createClient();
    const { data } = await supabase.rpc('mistakes_stat');
    const n = (data as { open?: number } | null)?.open;
    if (n) badge = { ...badge, '/mistakes': n };
  }
  if (profile.role !== 'teacher' && profile.track !== 'g6') {
    // метка NEW, если открыт вариант пробного ЕНТ, который ученик ещё не сдал
    const supabase = await createClient();
    const [{ data: mocks }, { data: mine }] = await Promise.all([
      supabase.rpc('list_tests', { p_track: 'mock' }),
      supabase.from('test_results').select('test_id').eq('user_id', profile.id).eq('track', 'mock'),
    ]);
    const done = new Set((mine ?? []).map((r) => r.test_id));
    const fresh = ((mocks ?? []) as { id: string; due_at: string | null }[]).some((t) => !done.has(t.id) && (!t.due_at || new Date(t.due_at).getTime() > Date.now()));
    if (fresh) badge = { ...badge, '/mock': 'NEW' };
  }
  const lang = langOf(profile), t = tr(lang);
  const items = profile.role === 'teacher' ? TEACHER : profile.track === 'g6' ? (lang === 'kk' ? G6_KK : G6) : ENT;
  const initials = (profile.full_name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const sub = profile.role === 'teacher' ? 'Учитель' : [profile.track === 'g6' ? t('6 класс', '6-сынып') : 'ЕНТ', profile.class_name].filter(Boolean).join(' · ');
  return (
    <div className="shell">
      <aside className={'side' + (profile.role === 'teacher' ? ' dark' : '')}>
        <Link href="/" className="side-logo"><Logo dark={profile.role === 'teacher'} /></Link>
        <nav className="side-nav">
          {items.map((it) => it.soon ? (
            <span key={it.label} className="nav off"><Icon name={it.icon} /><span style={{ flex: 1 }}>{it.label}</span><span className="soon">скоро</span></span>
          ) : (
            <Link key={it.label} href={it.href} className={'nav' + (active === it.href ? ' on' : '')}>
              <Icon name={it.icon} /><span style={{ flex: 1 }}>{it.label}</span>
              {badge[it.href] ? <span className={'badge' + (typeof badge[it.href] === 'number' ? ' red' : '')}>{badge[it.href]}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="me">
          {profile.role === 'teacher' ? <>
            <span className="avatar">{initials}</span>
            <span style={{ flex: 1, minWidth: 0 }}><b>{profile.full_name || 'Без имени'}</b><span className="muted small">{sub}</span></span>
          </> : (
            <Link href="/profile" className="me-link" title={t('Мой профиль', 'Менің профилім')}>
              <Avatar avatar={profile.avatar} name={profile.full_name} size={38} />
              <span className="me-name"><b>{profile.full_name || t('Без имени', 'Аты жоқ')}</b><span className="muted small">{sub}</span></span>
            </Link>
          )}
          <form action={signOut}><button title={t('Выйти', 'Шығу')} aria-label={t('Выйти', 'Шығу')}><Icon name="logout" size={18} /></button></form>
        </div>
      </aside>
      <main className="main">{children}</main>
      {profile.role === 'teacher' && <TeacherPulse />}
    </div>
  );
}
