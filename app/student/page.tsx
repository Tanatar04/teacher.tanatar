import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { getDoneSet, summarize } from '@/lib/progress';
import Shell from '@/components/Shell';

export default async function StudentHome() {
  const { supabase, user, profile } = await requireStudent();
  const s = summarize(await getDoneSet(supabase, user.id));
  const first = profile.full_name.split(' ')[0] || 'друг';
  const R = 62, C = 2 * Math.PI * R;
  return (
    <Shell profile={profile} active="/student">
      <div className="head">
        <div>
          <p className="muted">Добро пожаловать 👋</p>
          <h1>Привет, {first}!</h1>
        </div>
      </div>

      <div className="grid two-col" style={{ gridTemplateColumns: '1.6fr 1fr', marginBottom: 16 }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, #1E1B4B, #4F46E5)', color: '#fff', padding: 32 }}>
          {s.next ? <>
            <span className="chip" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }}>{s.done ? 'Продолжить обучение' : 'Начни с первого урока'}</span>
            <h2 style={{ fontSize: 28, margin: '16px 0 6px' }}>{s.next.name}</h2>
            <p style={{ opacity: .8, marginBottom: 24 }}>Раздел {s.next.sectionNum} · {s.next.sectionName} · Тема {s.next.topicNum}, урок {s.next.n}</p>
            <Link className="btn white" href={`/lesson/${s.next.id}`}>▶ Смотреть урок</Link>
          </> : <>
            <h2 style={{ fontSize: 28, marginBottom: 8 }}>Все уроки пройдены! 🎉</h2>
            <p style={{ opacity: .8 }}>Отличная работа. Повторяйте темы и пишите пробные ЕНТ.</p>
          </>}
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <svg width="150" height="150" viewBox="0 0 150 150" style={{ flex: 'none' }}>
            <circle cx="75" cy="75" r={R} fill="none" stroke="#ECEEF6" strokeWidth="14" />
            <circle cx="75" cy="75" r={R} fill="none" stroke="var(--accent)" strokeWidth="14" strokeLinecap="round"
              strokeDasharray={`${(C * s.percent) / 100} ${C}`} transform="rotate(-90 75 75)" />
            <text x="75" y="82" textAnchor="middle" style={{ font: '800 28px Manrope, sans-serif', fill: 'var(--ink)' }}>{s.percent}%</text>
          </svg>
          <div>
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Мой прогресс</h3>
            <p className="muted">{s.done} из {s.total} уроков пройдено</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h3 style={{ fontSize: 18 }}>Прогресс по разделам</h3>
          <Link href="/course" style={{ color: 'var(--accent)', fontWeight: 600 }}>Вся программа →</Link>
        </div>
        <div className="grid" style={{ gap: 14 }}>
          {s.sections.map((sec) => (
            <Link key={sec.num} href={`/course?s=${sec.num}`} style={{ display: 'grid', gridTemplateColumns: '40px 1fr 60px', alignItems: 'center', gap: 14 }}>
              <span className="sec-num" style={{ width: 36, height: 36, fontSize: 13 }}>{sec.num}</span>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>{sec.name}</div>
                <div className="bar"><span className={sec.percent === 100 ? 'full' : ''} style={{ width: sec.percent + '%' }} /></div>
              </div>
              <b style={{ textAlign: 'right' }}>{sec.percent}%</b>
            </Link>
          ))}
        </div>
      </div>
    </Shell>
  );
}
