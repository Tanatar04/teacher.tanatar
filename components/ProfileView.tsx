import Avatar from './Avatar';
import AvatarPicker from './AvatarPicker';
import type { Profile } from '@/lib/auth';
import type { ProfileStats } from '@/lib/profile';
import { days } from '@/lib/progress';
import { fmtDate } from '@/lib/mock';
import { tr, daysL, inARow, fmtDateL, locale, type Lang } from '@/lib/i18n';

const Delta = ({ v, suffix = '' }: { v: number | null; suffix?: string }) =>
  v === null ? null : v > 0 ? <span className="d u">▲ +{v}{suffix}</span> : v < 0 ? <span className="d n">▼ −{-v}{suffix}</span> : <span className="d z">= 0{suffix}</span>;

const HEAT = ['#EEF0F7', '#C7D2FE', '#818CF8', '#4F46E5', '#312E81'];
const heat = (n: number) => HEAT[n <= 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4];

function MockChart({ mocks }: { mocks: ProfileStats['mocks'] }) {
  const sameMax = mocks.every((m) => m.max === mocks[0].max);
  const val = (m: ProfileStats['mocks'][number]) => (sameMax ? m.score : m.percent);
  const top = sameMax ? mocks[0].max : 100;
  const W = 360, H = 170, L = 32, R = 14, T = 22, B = 30;
  const x = (i: number) => (mocks.length === 1 ? (L + W - R) / 2 : L + 12 + (i * (W - L - R - 24)) / (mocks.length - 1));
  const lo = Math.max(0, Math.floor((Math.min(...mocks.map(val)) - top * 0.15) / (top / 10)) * (top / 10));
  const y = (v: number) => T + (1 - (v - lo) / (top - lo || 1)) * (H - T - B);
  const ticks = [0, 1, 2, 3].map((k) => Math.round(lo + ((top - lo) * k) / 3));
  const pts = mocks.map((m, i) => `${x(i)},${y(val(m))}`).join(' ');
  const last = mocks[mocks.length - 1];
  const step = Math.ceil(mocks.length / 6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="pf-chart" role="img" aria-label="Баллы за пробные ЕНТ">
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#EEF0F7" /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#8A8FAD">{t}{sameMax ? '' : '%'}</text></g>)}
      {mocks.length > 1 && <path d={`M${x(0)},${y(val(mocks[0]))} L${pts.split(' ').slice(1).join(' L')} L${x(mocks.length - 1)},${H - B} L${x(0)},${H - B}Z`} fill="#4F46E5" opacity=".07" />}
      <polyline points={pts} fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinejoin="round" />
      {mocks.map((m, i) => (
        <g key={m.id} className="pf-pt">
          <circle cx={x(i)} cy={y(val(m))} r="14" fill="transparent" />
          <circle cx={x(i)} cy={y(val(m))} r={i === mocks.length - 1 ? 6 : 5} fill="#4F46E5" stroke="#fff" strokeWidth="2" />
          <title>{`${m.title}: ${m.score} из ${m.max} (${m.percent}%) · ${fmtDate(m.at)}`}</title>
          {(i % step === 0 || i === mocks.length - 1) && <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10" fill="#8A8FAD">№{i + 1}</text>}
        </g>
      ))}
      <text x={Math.min(x(mocks.length - 1), W - R)} y={y(val(last)) - 12} textAnchor={mocks.length === 1 ? 'middle' : 'end'} fontSize="12" fontWeight="700" fill="#1F2340">{val(last)}{sameMax ? '' : '%'}</text>
    </svg>
  );
}

export default function ProfileView({ p, s, own, lang = 'ru' }: { p: Profile & { avatar?: string | null }; s: ProfileStats; own: boolean; lang?: Lang }) {
  const t = tr(lang);
  const ent = (p.track ?? 'ent') !== 'g6';
  const got = s.achievements.filter((a) => a.done).length;
  const ringC = 2 * Math.PI * 48, ov = s.overall ?? 0;
  const mood = s.overall === null ? t('Начни с первого теста 🚀', 'Алғашқы тесттен баста 🚀') : s.monthDelta !== null && s.monthDelta > 0 ? t('Растёшь! 📈', 'Өсіп келесің! 📈') : s.overall >= 85 ? t('Отличный уровень! 🏆', 'Керемет деңгей! 🏆') : s.overall >= 65 ? t('Хороший уровень 💪', 'Жақсы деңгей 💪') : t('Есть куда расти 🎯', 'Әлі өсуге болады 🎯');
  return (
    <div className="pf">
      <div className="pf-cover"><span className="pf-deco">Σ</span></div>
      <section className="pf-me">
        {own ? <AvatarPicker avatar={p.avatar ?? null} name={p.full_name} lang={lang} /> : <span className="pf-av"><Avatar avatar={p.avatar} name={p.full_name} size={112} ring /></span>}
        <h1>{p.full_name || t('Без имени', 'Аты жоқ')}</h1>
        <div className="muted">{ent ? 'ЕНТ · 11 класс' : t('6 класс', '6-сынып')}{p.class_name ? ` · ${ent ? 'группа ' : ''}${p.class_name}` : ''}</div>
        <div className="pf-chips">
          <span className="pf-chip fire">🔥 {s.streak ? inARow(lang, s.streak) : t('Начни серию сегодня', 'Серияны бүгін баста')}</span>
          <span className="pf-chip gold">⭐ {t('Уровень', 'Деңгей')} {s.level.n} · {s.level.name}</span>
          <span className="pf-chip">{lang === 'kk' ? `Тіркелген: ${fmtDateL(lang, p.created_at)}` : `с ${fmtDate(p.created_at)}`}</span>
        </div>
        <div className="pf-lock">🔒 {own ? t('Твой профиль видишь только ты и учитель', 'Профиліңді тек сен және мұғалім көреді') : 'Профиль ученика — видят только он и вы'}</div>
        <div className="pf-level">
          <div className="bar" style={{ height: 8 }}><span style={{ width: (s.level.max ? 100 : Math.round((s.level.into / s.level.need) * 100)) + '%' }} /></div>
          <span className="muted" style={{ fontSize: 12 }}>{s.level.max ? t(`${s.level.xp} очков опыта — максимальный уровень!`, `${s.level.xp} тәжірибе ұпайы — ең жоғары деңгей!`) : t(`${s.level.into} / ${s.level.need} очков до уровня ${s.level.n + 1}`, `${s.level.n + 1}-деңгейге дейін: ${s.level.into} / ${s.level.need} ұпай`)}</span>
        </div>
      </section>

      <div className="pf-cols">
        <div className="pf-col">
          <section className="card pf-hero">
            <div className="pf-ring">
              <svg viewBox="0 0 112 112" width="112" height="112" aria-hidden="true"><circle cx="56" cy="56" r="48" fill="none" stroke="#EEF0F7" strokeWidth="11" />
                {s.overall !== null && <circle cx="56" cy="56" r="48" fill="none" stroke="#4F46E5" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(ov / 100) * ringC} ${ringC}`} transform="rotate(-90 56 56)" />}</svg>
              <b>{s.overall === null ? '—' : s.overall + '%'}<small>{t('общий балл', 'жалпы балл')}</small></b>
            </div>
            <div>
              <span className="pf-tag">{own ? t('Мой общий результат', 'Менің жалпы нәтижем') : 'Общий результат'}</span>
              <h2>{mood}</h2>
              {s.monthDelta !== null && s.monthDelta !== 0 ? <Delta v={s.monthDelta} suffix={t('% за месяц', '% бір айда')} /> : null}
              <p className="muted small" style={{ marginTop: 8 }}>{t('Средний лучший процент по всем тестам', 'Барлық тест бойынша орташа ең жақсы пайыз')}{ent ? ' и пробным ЕНТ' : ''}.{s.overallMonth !== null && s.monthDelta ? t(` Месяц назад было ${s.overallMonth}%.`, ` Бір ай бұрын ${s.overallMonth}% болды.`) : ''}</p>
            </div>
          </section>

          <div className="pf-kpis">
            <div className="card"><span>📝</span><b>{s.passed}</b><small>{t('тестов решено', 'тест шешілді')}</small></div>
            {ent ? <div className="card"><span>🎬</span><b>{s.lessons}<i> / {s.totalLessons}</i></b><small>уроков пройдено</small></div>
              : <div className="card"><span>📅</span><b>{s.activeDays}</b><small>{t('дней занятий за 12 недель', '12 аптадағы сабақ күні')}</small></div>}
            {ent ? <div className="card"><span>🏆</span><b>{s.bestMock ? <>{s.bestMock.score}<i> / {s.bestMock.max}</i></> : '—'}</b><small>лучший пробный ЕНТ</small></div>
              : <div className="card"><span>🏅</span><b>{got}<i> / {s.achievements.length}</i></b><small>{t('достижений', 'жетістік')}</small></div>}
            <div className="card"><span>🔁</span><b>{s.fixed}</b><small>{t('ошибок исправлено', 'қате түзетілді')}</small></div>
          </div>

          {ent && (
            <section className="card">
              <h2 className="pf-h">Пробные ЕНТ</h2>
              {s.mocks.length === 0 ? <p className="muted small">Пока не сдан ни один пробный ЕНТ. Здесь появится график баллов.</p> : <>
                <p className="muted small">Последний результат <b style={{ color: 'var(--ink)' }}>{s.mocks[s.mocks.length - 1].score} из {s.mocks[s.mocks.length - 1].max}</b> {s.mocks.length > 1 && <Delta v={s.mocks[s.mocks.length - 1].percent - s.mocks[s.mocks.length - 2].percent} suffix="%" />}</p>
                <MockChart mocks={s.mocks} />
                {s.mocks.length > 1 && <div className="pf-deltas">{s.mocks.slice(1).slice(-6).map((m, k, arr) => {
                  const i = s.mocks.length - arr.length + k;
                  const d = m.percent - s.mocks[i - 1].percent;
                  return <span key={m.id} className={'d ' + (d > 0 ? 'u' : d < 0 ? 'n' : 'z')} title={m.title}>{d > 0 ? '▲' : d < 0 ? '▼' : '='} №{i + 1}: {d > 0 ? '+' : d < 0 ? '−' : ''}{Math.abs(d)}%</span>;
                })}</div>}
              </>}
            </section>
          )}
        </div>

        <div className="pf-col">
          <section className="card">
            <h2 className="pf-h">{ent ? 'По разделам' : t('По тестам', 'Тесттер бойынша')}</h2>
            <p className="muted small">{t('Средний % и изменение за последние 2 недели', 'Орташа % және соңғы 2 аптадағы өзгеріс')}</p>
            {s.parts.length === 0 ? <p className="muted small" style={{ marginTop: 10 }}>{t('Реши первый тест — и здесь появится прогресс.', 'Алғашқы тестті шеш — прогресің осында шығады.')}</p> : (
              <div style={{ marginTop: 6 }}>
                {s.parts.map((x) => (
                  <div key={x.name} className="pf-sec">
                    <span className="pf-sec-n" title={x.name}>{x.name}</span>
                    <span className="bar" style={{ height: 8 }}><span style={{ width: x.percent + '%' }} /></span>
                    <b>{x.percent}%</b>
                    <span>{x.delta === null ? <span className="d z">{t('новое', 'жаңа')}</span> : <Delta v={x.delta} />}</span>
                  </div>
                ))}
              </div>
            )}
            {(s.strong.length > 0 || s.weak.length > 0) && (
              <div className="pf-two">
                <div className="pf-box s"><b>{t('💪 Сильные темы', '💪 Мықты тақырыптар')}</b>{s.strong.length ? s.strong.map((t) => <div key={t.name}>{t.name} · {t.percent}%</div>) : <div className="muted">{t('Появятся, когда наберёшь 75%+', '75%+ жинағанда шығады')}</div>}</div>
                <div className="pf-box w"><b>{t('🎯 Подтянуть', '🎯 Жақсарту керек')}</b>{s.weak.length ? s.weak.map((t) => <div key={t.name}>{t.name} · {t.percent}%</div>) : <div className="muted">{t('Слабых тем нет 🎉', 'Әлсіз тақырып жоқ 🎉')}</div>}</div>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="pf-h">{t('Активность', 'Белсенділік')}</h2>
            <p className="muted small">{t(`Последние 12 недель · ${days(s.activeDays)} с занятиями`, `Соңғы 12 апта · сабақ болған ${daysL(lang, s.activeDays)}`)}</p>
            <div className="pf-heat">
              {s.grid.map((g) => <i key={g.key} style={{ background: g.future ? 'transparent' : heat(g.n) }} title={g.future ? '' : `${new Date(g.key).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })}: ${g.n ? g.n + t(' (тесты и уроки)', ' (тест)') : t('нет занятий', 'сабақ жоқ')}`} />)}
            </div>
            <div className="pf-legend">{t('меньше', 'аз')} {HEAT.map((c) => <i key={c} style={{ background: c }} />)} {t('больше', 'көп')}</div>
          </section>

          <section className="card">
            <h2 className="pf-h">{t('Достижения', 'Жетістіктер')} <span className="muted" style={{ fontWeight: 500, fontSize: 14 }}>· {got} {t('из', '/')} {s.achievements.length}</span></h2>
            <div className="pf-ach">
              {s.achievements.map((a) => (
                <div key={a.title} className={a.done ? '' : 'off'} title={a.hint}>
                  <span>{a.icon}</span><b>{a.title}</b><small>{a.done ? t('получено', 'алынды') : a.hint}</small>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
