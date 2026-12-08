import Link from 'next/link';
import { SECTIONS, LESSONS, TOPICS, plural } from '@/lib/course';
import { getSession, homeFor } from '@/lib/auth';
import { getGroups } from '@/lib/groups';
import AuthBox from '@/components/AuthBox';
import Icon, { Logo } from '@/components/Icon';

const FEATURES = [
  ['video', '#EEF0FA', '#4F46E5', 'Видеоуроки', 'Каждая тема разобрана в коротком видео с конспектом и формулами.'],
  ['test', '#FEF3C7', '#D97706', 'Тесты с разбором', 'Мгновенная проверка и разбор каждой ошибки сразу после теста.'],
  ['trophy', '#DCFCE7', '#16A34A', 'Прогресс и серии', 'Видно, какие темы пройдены, сколько дней подряд вы занимаетесь.'],
  ['eye', '#FCE7F3', '#DB2777', 'Закрытый доступ', 'Материалы открываются только после регистрации и подтверждения учителем.'],
];

export default async function Home() {
  const { supabase, profile } = await getSession();
  const groups = profile ? [] : await getGroups(supabase);
  return (
    <div>
      <header className="site-head">
        <Logo />
        <nav className="site-links"><a href="#features">Возможности</a><a href="#program">Программа</a><a href="#grade6">6 класс</a><a href="#steps">Как начать</a></nav>
        <div className="top-nav" style={{ display: 'flex', gap: 10 }}>
          {profile ? <Link className="btn" href={homeFor(profile)}>В кабинет →</Link> : <>
            <Link className="btn white outline" href="/login">Войти</Link>
            <Link className="btn" href="/register">Регистрация</Link>
          </>}
        </div>
      </header>

      <section className="wrap hero">
        <div style={{ flex: '1 1 480px' }}>
          <span className="chip" style={{ padding: '6px 12px', gap: 6 }}>🔒 Доступ только для учеников после регистрации</span>
          <h1 className="hero-title">Математика, которая наконец‑то понятна</h1>
          <p className="hero-sub">Видеоуроки по каждой теме ЕНТ, тесты с мгновенной проверкой и личный прогресс. Учитесь в своём темпе, а учитель видит, где нужна помощь.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link className="btn" style={{ padding: '15px 24px' }} href={profile ? homeFor(profile) : '/register'}>{profile ? 'Продолжить учиться' : 'Начать учиться'}</Link>
            <a className="btn white outline" style={{ padding: '15px 24px' }} href="#program">Посмотреть темы</a>
          </div>
          <div className="checks"><span><Icon name="check" size={16} color="#16A34A" width={3} /> Видео по всем темам</span><span><Icon name="check" size={16} color="#16A34A" width={3} /> Тесты с разбором</span><span><Icon name="check" size={16} color="#16A34A" width={3} /> Личный прогресс</span></div>
        </div>
        <div style={{ flex: '0 1 400px', width: '100%' }}>
          {profile ? (
            <div className="auth-box" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 44 }}>👋</div>
              <h2 style={{ fontSize: 24, margin: '8px 0' }}>Вы уже вошли</h2>
              <p className="muted" style={{ marginBottom: 18 }}>{profile.full_name}</p>
              <Link className="btn block" href={homeFor(profile)}>Перейти в кабинет</Link>
            </div>
          ) : <AuthBox groups={groups} />}
        </div>
      </section>

      <section id="features" style={{ background: '#fff' }}>
        <div className="wrap" style={{ padding: '80px 24px' }}>
          <h2 className="sec-title">Всё для учёбы в одном месте</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
            {FEATURES.map(([icon, bg, fg, title, text]) => (
              <div key={title} className="card" style={{ background: 'var(--bg)', boxShadow: 'none' }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}><Icon name={icon} /></span>
                <h3 style={{ fontSize: 18, marginBottom: 8 }}>{title}</h3>
                <p className="muted" style={{ fontSize: 14 }}>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="program" className="wrap" style={{ padding: '80px 24px 40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
          <h2 className="sec-title" style={{ margin: 0 }}>Программа курса ЕНТ</h2>
          <span className="muted">{SECTIONS.length} разделов · {TOPICS.length} тем · {LESSONS.length} уроков</span>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))' }}>
          {SECTIONS.map((s) => (
            <div key={s.num} className="card prog-card">
              <span className="sec-num" style={{ width: 36, height: 36, fontSize: 14, marginBottom: 16 }}>{s.num}</span>
              <h3 style={{ fontSize: 16, marginBottom: 'auto', paddingBottom: 14 }}>{s.name}</h3>
              <p className="muted" style={{ fontSize: 12 }}>{s.topics.length} {plural(s.topics.length, 'тема', 'темы', 'тем')} · {s.lessons.length} {plural(s.lessons.length, 'урок', 'урока', 'уроков')}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="grade6" className="wrap" style={{ padding: '40px 24px' }}>
        <div className="g6-promo">
          <span className="g6-deco" style={{ color: 'rgba(79,70,229,.08)', bottom: -90 }}>6</span>
          <div style={{ flex: '1 1 420px', position: 'relative' }}>
            <span className="chip" style={{ background: '#fff' }}>Новое · 6 класс</span>
            <h2 className="sec-title" style={{ margin: '14px 0 10px' }}>Тесты для 6 класса</h2>
            <p className="muted" style={{ fontSize: 17, maxWidth: 520, marginBottom: 22 }}>Отдельный кабинет для учеников 6 класса: тесты от учителя, мгновенная проверка, разбор ошибок и свой счёт баллов.</p>
            <Link className="btn" href={profile ? homeFor(profile) : '/register'}>{profile ? 'Открыть кабинет' : 'Зарегистрироваться в 6 класс'}</Link>
          </div>
          <div className="g6-mini">
            {[['Проценты и пропорции', '9/10', '#15803D'], ['Рациональные числа', '8/10', '#15803D'], ['Линейные уравнения', 'Новый', '#B45309']].map(([t, s, c]) => (
              <div key={t}><span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="test" size={18} /></span><b style={{ flex: 1, fontSize: 15 }}>{t}</b><b style={{ color: c }}>{s}</b></div>
            ))}
          </div>
        </div>
      </section>

      <section id="steps" className="wrap" style={{ padding: '40px 24px 80px' }}>
        <div className="steps">
          <h2 style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.2, flex: '1 1 260px' }}>Три шага до первого урока</h2>
          {[['01', 'Зарегистрируйтесь', 'Выберите свой класс и заполните заявку.'], ['02', 'Дождитесь доступа', 'Учитель подтвердит заявку.'], ['03', 'Учитесь и растите', 'Смотрите видео и проходите тесты.']].map(([n, t, d]) => (
            <div key={n} style={{ flex: '1 1 180px' }}>
              <div style={{ fontFamily: 'Manrope', fontSize: 32, fontWeight: 800, color: '#A5B4FC' }}>{n}</div>
              <b style={{ display: 'block', margin: '4px 0' }}>{t}</b>
              <span style={{ color: '#C7CAE8', fontSize: 14 }}>{d}</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="muted small" style={{ textAlign: 'center', padding: 24, borderTop: '1px solid var(--line)' }}>© {new Date().getFullYear()} Математика онлайн</footer>
    </div>
  );
}
