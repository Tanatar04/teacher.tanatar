import Link from 'next/link';
import { SECTIONS, LESSONS, TOPICS, plural } from '@/lib/course';
import { getSession, homeFor } from '@/lib/auth';

const FEATURES = [
  ['🎬', 'Видео к каждой теме', 'Короткие понятные уроки: от корней и степеней до стереометрии.'],
  ['✅', 'Тест после урока', 'Сразу видно, что понял, а что стоит повторить.'],
  ['📝', 'Пробные ЕНТ каждую неделю', 'Новый вариант каждую неделю и график роста баллов.'],
  ['🔁', 'Работа над ошибками', 'Все ошибки собираются в одном месте — решай заново, пока не получится.'],
];

export default async function Home() {
  const { profile } = await getSession();
  return (
    <div style={{ background: '#fff' }}>
      <header style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="logo" style={{ color: 'var(--ink)', padding: 0, width: 'auto' }}><i style={{ color: '#fff' }}>∑</i> <span className="logo-text">ЕНТ Математика</span></div>
        <nav className="top-nav" style={{ display: 'flex', gap: 10 }}>
          {profile ? <Link className="btn" href={homeFor(profile)}>В кабинет</Link> : <>
            <Link className="btn ghost" href="/login">Войти</Link>
            <Link className="btn" href="/register">Регистрация</Link>
          </>}
        </nav>
      </header>

      <section style={{ background: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 100%)', color: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '72px 24px' }}>
          <span className="chip" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }}>Подготовка к ЕНТ 2027</span>
          <h1 style={{ fontSize: 'clamp(34px, 6vw, 60px)', lineHeight: 1.08, margin: '18px 0', maxWidth: 760 }}>Математика, которая наконец‑то понятна</h1>
          <p style={{ fontSize: 18, opacity: .85, maxWidth: 600, marginBottom: 30 }}>
            {LESSONS.length} видеоуроков по всем темам ЕНТ, тест после каждого урока и пробный ЕНТ каждую неделю. Учитель видит прогресс и помогает там, где трудно.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link className="btn white" href={profile ? homeFor(profile) : '/register'} style={{ padding: '15px 26px' }}>{profile ? 'Продолжить учиться' : 'Начать учиться'}</Link>
            <a className="btn" href="#program" style={{ background: 'rgba(255,255,255,.14)', padding: '15px 26px' }}>Программа курса</a>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '64px 24px 24px' }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {FEATURES.map(([icon, title, text]) => (
            <div key={title} className="card" style={{ background: 'var(--bg)' }}>
              <div style={{ fontSize: 30, marginBottom: 12 }}>{icon}</div>
              <h3 style={{ fontSize: 18, marginBottom: 6 }}>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="program" style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px' }}>
        <h2 style={{ fontSize: 34, marginBottom: 6 }}>Программа курса</h2>
        <p className="muted" style={{ marginBottom: 26 }}>{SECTIONS.length} разделов · {TOPICS.length} тем · {LESSONS.length} видеоуроков — строго по спецификации ЕНТ</p>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
          {SECTIONS.map((s) => (
            <div key={s.num} className="card" style={{ background: 'var(--bg)', padding: 20 }}>
              <div className="sec-num" style={{ marginBottom: 14 }}>{s.num}</div>
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>{s.name}</h3>
              <p className="muted small">{s.topics.length} {plural(s.topics.length, 'тема', 'темы', 'тем')} · {s.lessons.length} {plural(s.lessons.length, 'урок', 'урока', 'уроков')}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 24px 72px' }}>
        <div className="card" style={{ background: 'var(--navy)', color: '#fff', padding: 40 }}>
          <h2 style={{ fontSize: 28, marginBottom: 24 }}>Три шага до доступа</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
            {[['1', 'Зарегистрируйся', 'Имя, класс и почта — минута.'], ['2', 'Дождись одобрения', 'Учитель проверит заявку и откроет доступ.'], ['3', 'Учись и расти', 'Смотри уроки, решай тесты, пиши пробные ЕНТ.']].map(([n, t, d]) => (
              <div key={n}>
                <div className="sec-num" style={{ background: 'var(--accent)', color: '#fff', marginBottom: 12 }}>{n}</div>
                <h3 style={{ fontSize: 18, marginBottom: 4 }}>{t}</h3>
                <p style={{ opacity: .75 }}>{d}</p>
              </div>
            ))}
          </div>
          {!profile && <Link className="btn white" href="/register" style={{ marginTop: 28 }}>Зарегистрироваться</Link>}
        </div>
      </section>

      <footer className="muted small" style={{ textAlign: 'center', padding: '24px', borderTop: '1px solid var(--line)' }}>© {new Date().getFullYear()} ЕНТ Математика</footer>
    </div>
  );
}
