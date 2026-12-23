import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { listTests, getResults, scoreColor } from '@/lib/tests';
import { streak } from '@/lib/progress';
import { langOf, tr, inARow, fmtDateL } from '@/lib/i18n';
import Shell from '@/components/Shell';
import StartTestLink from '@/components/StartTestLink';
import InstallApp from '@/components/InstallApp';
import Icon from '@/components/Icon';
import { NIS, isNis, nisLevel, nisLockedBy, NIS_PASS } from '@/lib/nis';

const TINTS = [['#EEF0FA', '#4F46E5'], ['#DCFCE7', '#16A34A'], ['#FEF3C7', '#D97706'], ['#FCE7F3', '#DB2777'], ['#E0F2FE', '#0284C7'], ['#EDE9FE', '#7C3AED']];

export default async function Grade6() {
  const { supabase, user, profile } = await requireStudent('g6');
  const [byUnit, results] = await Promise.all([listTests(supabase, 'g6'), getResults(supabase, user.id, 'g6')]);
  const own = [...byUnit.values()].flat().filter((t) => !isNis(t.unit_id)).reverse(); // тесты учителя: новые сверху
  const nisTests = NIS.flatMap((s) => s.topics.flatMap((tp) => byUnit.get(tp.id) ?? [])); // НЗМ: по порядку тем, A → B → C
  const tests = [...own, ...nisTests];
  const solved = tests.filter((t) => results.byTest.has(t.id));
  const avg = solved.length ? Math.round(solved.reduce((a, t) => a + results.byTest.get(t.id)!.percent, 0) / solved.length) : null;
  const st = streak(results.rows.map((r) => r.created_at));
  const lang = langOf(profile), t = tr(lang), L = t;
  const first = profile.full_name.split(' ')[0] || t('друг', 'досым');
  const pctOf = (id: string) => results.byTest.get(id)?.percent;
  // НЗМ: B открывается после A > 70%, C — после B > 70%
  const lockedBy = new Map<string, string>();
  for (const x of nisTests) { const p = nisLockedBy(byUnit.get(x.unit_id) ?? [], x.id, pctOf); if (p) lockedBy.set(x.id, p.title); }
  const next = tests.find((t) => !results.byTest.has(t.id) && !lockedBy.has(t.id));

  return (
    <Shell profile={profile} active="/g6">
      <InstallApp lang={lang} />
      <div className="head" style={{ alignItems: 'center' }}>
        <div><h1>{t('Привет', 'Сәлем')}, {first}!</h1><p className="muted">{profile.class_name ? `${profile.class_name} · ` : ''}{t('тесты по математике для 6 класса', '6-сыныпқа арналған математика тесттері')}</p></div>
        <div className="streak"><Icon name="fire" size={22} color="#C2410C" /><span>{st ? inARow(lang, st) : t('Начни серию сегодня', 'Серияны бүгін баста')}</span></div>
      </div>

      <div className="row">
        <section className="card hero-card" style={{ flex: '2 1 480px', padding: 32, display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', overflow: 'hidden' }}>
          <span className="g6-deco">6</span>
          <span className="eyebrow" style={{ color: '#C7D2FE' }}>{next ? t('Следующий тест', 'Келесі тест') : t('Тесты 6 класса', '6-сынып тесттері')}</span>
          <h2 style={{ fontSize: 28, fontWeight: 800, maxWidth: 460 }}>{next ? next.title : tests.length ? t('Все тесты решены! 🎉', 'Барлық тест шешілді! 🎉') : t('Тесты скоро появятся', 'Тесттер жақында шығады')}</h2>
          <p style={{ opacity: .8, maxWidth: 440 }}>{next ? `${next.question_count} ${t('вопросов · результат сразу после ответа', 'сұрақ · нәтиже бірден көрінеді')}` : tests.length ? t('Отличная работа! Можно пересдать любой тест и улучшить результат.', 'Керемет! Кез келген тестті қайта тапсырып, нәтижеңді жақсарта аласың.') : t('Учитель скоро опубликует первые тесты. Загляни сюда позже!', 'Мұғалім жақында алғашқы тесттерді жариялайды. Кейінірек қайта кіріп көр!')}</p>
          {next && <StartTestLink className="btn white" href={`/test/${next.id}`} title={next.title} count={next.question_count} lang={lang} style={{ alignSelf: 'flex-start', marginTop: 8 }}>{t('Начать тест', 'Тестті бастау')} →</StartTestLink>}
        </section>
        <section style={{ flex: '1 1 260px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="card kpi"><p className="muted small">{t('Решено тестов', 'Шешілген тест')}</p><div className="v">{solved.length}<span className="muted" style={{ fontSize: 18 }}> / {tests.length}</span></div></div>
          <div className="card kpi"><p className="muted small">{t('Средний балл', 'Орташа балл')}</p><div className="v" style={avg !== null ? { color: avg >= 80 ? '#15803D' : avg >= 50 ? '#B45309' : '#B91C1C' } : undefined}>{avg === null ? '—' : avg + '%'}</div></div>
          <div className="card kpi" style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 34 }}>{avg === null ? '🚀' : avg >= 90 ? '🏆' : avg >= 70 ? '⭐' : '💪'}</span>
            <span className="muted">{avg === null ? t('Реши первый тест — и здесь появится твой результат.', 'Алғашқы тестті шеш — нәтижең осында шығады.') : avg >= 90 ? t('Ты в топе! Так держать.', 'Сен үздіктердің қатарындасың! Осылай жалғастыр.') : avg >= 70 ? t('Хороший уровень. Ещё немного — и будет отлично!', 'Жақсы деңгей. Тағы аздап — өте жақсы болады!') : t('Разбери ошибки в «Работе над ошибками» — так баллы вырастут.', 'Қателерді «Қатемен жұмыс» бөлімінде талда — балың өседі.')}</span>
          </div>
        </section>
      </div>

      {(own.length > 0 || nisTests.length === 0) && <h2 style={{ fontSize: 22, margin: '8px 0 16px' }}>{nisTests.length ? t('Тесты от учителя', 'Мұғалімнің тесттері') : t('Все тесты', 'Барлық тесттер')}</h2>}
      {tests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
          <div style={{ fontSize: 44 }}>📝</div>
          <h3 style={{ fontSize: 20, margin: '8px 0 4px' }}>{t('Пока тестов нет', 'Әзірге тест жоқ')}</h3>
          <p className="muted">{t('Как только учитель опубликует тест, он появится здесь.', 'Мұғалім тест жариялаған кезде, ол осында шығады.')}</p>
        </div>
      ) : (
        own.length > 0 && <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {own.map((t, i) => {
            const b = results.byTest.get(t.id);
            const dueMs = t.due_at ? new Date(t.due_at).getTime() : null;
            const late = !b && dueMs !== null && dueMs < Date.now();
            const soon = !b && dueMs !== null && !late && dueMs - Date.now() < 2 * 864e5;
            const [bg, fg] = TINTS[i % TINTS.length];
            const Tile = ({ children }: { children: React.ReactNode }) => b || late
              ? <Link href={`/test/${t.id}`} className="card test-tile">{children}</Link>
              : <StartTestLink href={`/test/${t.id}`} className="card test-tile" title={t.title} count={t.question_count} lang={lang}>{children}</StartTestLink>;
            return (
              <Tile key={t.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ width: 46, height: 46, borderRadius: 14, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="test" size={22} /></span>
                  {b ? <span className={'chip ' + scoreColor(b.percent)}>{b.score}/{b.max} · {b.percent}%</span> : <span className="chip orange">{L('Не решён', 'Шешілмеген')}</span>}
                </div>
                <h3 style={{ fontSize: 18, margin: '16px 0 4px' }}>{t.title}</h3>
                <p className="muted small">{t.question_count} {L('вопросов', 'сұрақ')}</p>
                {t.due_at && <p className={'small deadline' + (late ? ' late' : soon ? ' soon' : '')}>📅 {late ? L('Срок истёк', 'Мерзімі өтті') : L('Сдать до', 'Тапсыру мерзімі')}: <b>{fmtDateL(lang, t.due_at, true)}</b></p>}
                <span className="tile-cta">{b ? L('Посмотреть результат', 'Нәтижені көру') : L('Начать тест', 'Тестті бастау')} →</span>
              </Tile>
            );
          })}
        </div>
      )}

      {nisTests.length > 0 && (
        <>
          <h2 style={{ fontSize: 22, margin: '28px 0 4px' }}>{t('Подготовка к НИШ: темы 5–6 классов', 'НЗМ-ге дайындық: 5–6 сынып тақырыптары')}</h2>
          <p className="muted" style={{ marginBottom: 16 }}>{t(`По каждой теме 3 теста по 15 вопросов: A — базовый, B — средний, C — сложный. Следующий уровень откроется, когда предыдущий сдан больше чем на ${NIS_PASS}% (11 из 15).`, `Әр тақырып бойынша 15 сұрақтан 3 тест: A — базалық, B — орта, C — күрделі. Келесі деңгей алдыңғысынан ${NIS_PASS}%-дан көп (15-тен 11) жинағанда ашылады.`)}</p>
          {[5, 6].map((g) => {
            const secs = NIS.filter((s) => s.grade === g && s.topics.some((tp) => byUnit.has(tp.id)));
            if (!secs.length) return null;
            return (
              <div key={g} style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 18, margin: '0 0 10px' }}>{g}-{t('й класс', 'сынып')}</h3>
                <div className="grid" style={{ gap: 10 }}>
                  {secs.map((s) => {
                    const list = s.topics.flatMap((tp) => byUnit.get(tp.id) ?? []);
                    const done = list.filter((x) => results.byTest.has(x.id)).length;
                    return (
                      <details key={s.num} className="mist-group">
                        <summary>
                          <span className="dot">{s.num}</span>
                          <span style={{ flex: 1 }}>{s.name}</span>
                          <span className={'chip' + (done === list.length ? ' green' : '')}>{done}/{list.length}</span>
                        </summary>
                        <div className="nis-topics">
                          {s.topics.filter((tp) => byUnit.has(tp.id)).map((tp, j) => (
                            <div key={tp.id} className="nis-row">
                              <span className="nis-name"><span className="muted">{g}.{s.num}.{j + 1}</span> {tp.name}</span>
                              <span className="nis-lv">
                                {byUnit.get(tp.id)!.map((x, k) => {
                                  const b = results.byTest.get(x.id), lv0 = nisLevel(x.title), lv = lv0 === '?' ? 'ABC'[k] ?? String(k + 1) : lv0;
                                  const lk = lockedBy.get(x.id);
                                  if (!b && lk) {
                                    const plv = byUnit.get(tp.id)![k - 1] ? (nisLevel(lk) === '?' ? 'ABC'[k - 1] : nisLevel(lk)) : '';
                                    const tip = L(`Откроется, когда уровень ${plv} будет сдан больше чем на ${NIS_PASS}%`, `${plv} деңгейінен ${NIS_PASS}%-дан көп жинағанда ашылады`);
                                    return <span key={x.id} className="lv locked" title={tip} aria-disabled="true">🔒 {lv} <span className="hide-xs">{L(`нужно > ${NIS_PASS}% за ${plv}`, `${plv}: ${NIS_PASS}%-дан көп керек`)}</span></span>;
                                  }
                                  return b
                                    ? <Link key={x.id} href={`/test/${x.id}`} className={'lv ' + scoreColor(b.percent)} title={x.title}>{lv} · {b.percent}%</Link>
                                    : <StartTestLink key={x.id} href={`/test/${x.id}`} className="lv" title={x.title} count={x.question_count} lang={lang}>{lv} <span className="hide-xs">{L(lv === 'A' ? 'базовый' : lv === 'B' ? 'средний' : 'сложный', lv === 'A' ? 'базалық' : lv === 'B' ? 'орта' : 'күрделі')}</span></StartTestLink>;
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>
      )}
    </Shell>
  );
}
