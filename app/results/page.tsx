import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { listTests, getResults, scoreColor } from '@/lib/tests';
import { getLesson } from '@/lib/course';
import Shell from '@/components/Shell';
import { langOf, tr, locale } from '@/lib/i18n';

export default async function Results() {
  const { supabase, user, profile } = await requireStudent();
  const track = profile.track === 'g6' ? 'g6' : 'ent';
  const lang = langOf(profile), t = tr(lang);
  const [byUnit, results] = await Promise.all([listTests(supabase, track), getResults(supabase, user.id, track)]);
  const titleOf = new Map([...byUnit.values()].flat().map((t) => [t.id, t.title]));
  const rows = [...results.rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pcts = [...results.byTest.values()].map((b) => b.percent);
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;

  return (
    <Shell profile={profile} active="/results">
      <div className="head"><div><p className="muted">{t('Все попытки и баллы', 'Барлық талпыныстар мен балдар')}</p><h1>{track === 'g6' ? t('Мои результаты', 'Менің нәтижелерім') : 'Мои тесты'}</h1></div></div>
      <div className="grid kpis" style={{ marginBottom: 24 }}>
        <div className="card kpi"><p className="muted small">{t('Тестов решено', 'Шешілген тест')}</p><div className="v">{results.byTest.size}</div></div>
        <div className="card kpi"><p className="muted small">{t('Всего попыток', 'Барлық талпыныс')}</p><div className="v">{rows.length}</div></div>
        <div className="card kpi"><p className="muted small">{t('Средний лучший балл', 'Орташа ең жақсы балл')}</p><div className="v">{avg === null ? '—' : avg + '%'}</div></div>
      </div>
      <div className="card">
        {rows.length === 0 ? <p className="muted" style={{ padding: 20, textAlign: 'center' }}>{t('Вы ещё не решали тесты.', 'Сен әлі тест шешпедің.')} <Link className="link" href={track === 'g6' ? '/g6' : '/course'}>{t('Перейти к тестам →', 'Тесттерге өту →')}</Link></p> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Тест</th>{track === 'ent' && <th>Урок</th>}<th>{t('Дата', 'Күні')}</th><th style={{ textAlign: 'right' }}>Балл</th></tr></thead>
              <tbody>
                {rows.map((r, i) => {
                  const p = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
                  return (
                    <tr key={i}>
                      <td><Link href={`/test/${r.test_id}`} style={{ fontWeight: 600 }}>{titleOf.get(r.test_id) ?? 'Тест'}</Link></td>
                      {track === 'ent' && <td className="muted small">{getLesson(r.lesson_id)?.name ?? '—'}</td>}
                      <td className="muted small">{new Date(r.created_at).toLocaleString(locale(lang), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' })}</td>
                      <td style={{ textAlign: 'right' }}><span className={'chip ' + scoreColor(p)}>{r.score}/{r.max_score} · {p}%</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}
