import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { listTests, getResults, scoreColor } from '@/lib/tests';
import { streak, days } from '@/lib/progress';
import Shell from '@/components/Shell';
import InstallApp from '@/components/InstallApp';
import Icon from '@/components/Icon';

const TINTS = [['#EEF0FA', '#4F46E5'], ['#DCFCE7', '#16A34A'], ['#FEF3C7', '#D97706'], ['#FCE7F3', '#DB2777'], ['#E0F2FE', '#0284C7'], ['#EDE9FE', '#7C3AED']];

export default async function Grade6() {
  const { supabase, user, profile } = await requireStudent('g6');
  const [byUnit, results] = await Promise.all([listTests(supabase, 'g6'), getResults(supabase, user.id, 'g6')]);
  const tests = [...byUnit.values()].flat().reverse(); // новые сверху
  const solved = tests.filter((t) => results.byTest.has(t.id));
  const avg = solved.length ? Math.round(solved.reduce((a, t) => a + results.byTest.get(t.id)!.percent, 0) / solved.length) : null;
  const st = streak(results.rows.map((r) => r.created_at));
  const first = profile.full_name.split(' ')[0] || 'друг';
  const next = tests.find((t) => !results.byTest.has(t.id));

  return (
    <Shell profile={profile} active="/g6">
      <InstallApp />
      <div className="head" style={{ alignItems: 'center' }}>
        <div><h1>Привет, {first}!</h1><p className="muted">{profile.class_name ? `${profile.class_name} · ` : ''}тесты по математике для 6 класса</p></div>
        <div className="streak"><Icon name="fire" size={22} color="#C2410C" /><span>{st ? `${days(st)} подряд` : 'Начни серию сегодня'}</span></div>
      </div>

      <div className="row">
        <section className="card hero-card" style={{ flex: '2 1 480px', padding: 32, display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', overflow: 'hidden' }}>
          <span className="g6-deco">6</span>
          <span className="eyebrow" style={{ color: '#C7D2FE' }}>{next ? 'Следующий тест' : 'Тесты 6 класса'}</span>
          <h2 style={{ fontSize: 28, fontWeight: 800, maxWidth: 460 }}>{next ? next.title : tests.length ? 'Все тесты решены! 🎉' : 'Тесты скоро появятся'}</h2>
          <p style={{ opacity: .8, maxWidth: 440 }}>{next ? `${next.question_count} вопросов · результат сразу после ответа` : tests.length ? 'Отличная работа! Можно пересдать любой тест и улучшить результат.' : 'Учитель скоро опубликует первые тесты. Загляни сюда позже!'}</p>
          {next && <Link className="btn white" href={`/test/${next.id}`} style={{ alignSelf: 'flex-start', marginTop: 8 }}>Начать тест →</Link>}
        </section>
        <section style={{ flex: '1 1 260px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="card kpi"><p className="muted small">Решено тестов</p><div className="v">{solved.length}<span className="muted" style={{ fontSize: 18 }}> / {tests.length}</span></div></div>
          <div className="card kpi"><p className="muted small">Средний балл</p><div className="v" style={avg !== null ? { color: avg >= 80 ? '#15803D' : avg >= 50 ? '#B45309' : '#B91C1C' } : undefined}>{avg === null ? '—' : avg + '%'}</div></div>
          <div className="card kpi" style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 34 }}>{avg === null ? '🚀' : avg >= 90 ? '🏆' : avg >= 70 ? '⭐' : '💪'}</span>
            <span className="muted">{avg === null ? 'Реши первый тест — и здесь появится твой результат.' : avg >= 90 ? 'Ты в топе! Так держать.' : avg >= 70 ? 'Хороший уровень. Ещё немного — и будет отлично!' : 'Пересдай тесты, где были ошибки, — баллы вырастут.'}</span>
          </div>
        </section>
      </div>

      <h2 style={{ fontSize: 22, margin: '8px 0 16px' }}>Все тесты</h2>
      {tests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
          <div style={{ fontSize: 44 }}>📝</div>
          <h3 style={{ fontSize: 20, margin: '8px 0 4px' }}>Пока тестов нет</h3>
          <p className="muted">Как только учитель опубликует тест, он появится здесь.</p>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {tests.map((t, i) => {
            const b = results.byTest.get(t.id);
            const [bg, fg] = TINTS[i % TINTS.length];
            return (
              <Link key={t.id} href={`/test/${t.id}`} className="card test-tile">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ width: 46, height: 46, borderRadius: 14, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="test" size={22} /></span>
                  {b ? <span className={'chip ' + scoreColor(b.percent)}>{b.score}/{b.max} · {b.percent}%</span> : <span className="chip orange">Не решён</span>}
                </div>
                <h3 style={{ fontSize: 18, margin: '16px 0 4px' }}>{t.title}</h3>
                <p className="muted small">{t.question_count} вопросов{b ? ` · попыток: ${b.tries}` : ''}</p>
                <span className="tile-cta">{b ? 'Пройти ещё раз' : 'Начать тест'} →</span>
              </Link>
            );
          })}
        </div>
      )}
    </Shell>
  );
}
