import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { getMocks, fmtDate } from '@/lib/mock';
import { scoreColor } from '@/lib/tests';
import Shell from '@/components/Shell';
import StartTestLink from '@/components/StartTestLink';
import Icon from '@/components/Icon';

export default async function Mock() {
  const { supabase, user, profile } = await requireStudent('ent');
  const { tests, stat, my } = await getMocks(supabase, user.id);
  const now = Date.now();
  const latest = tests[tests.length - 1];
  const open = [...tests].reverse().find((t) => !my.has(t.id) && (!t.due_at || new Date(t.due_at).getTime() > now));
  const hero = open ?? latest;
  const taken = tests.filter((t) => my.has(t.id));
  const pcts = taken.map((t) => { const r = my.get(t.id)!; return { t, r, p: r.max_score ? Math.round((r.score / r.max_score) * 100) : 0 }; });
  const best = pcts.length ? pcts.reduce((a, b) => (b.p > a.p ? b : a)) : null;
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b.p, 0) / pcts.length) : null;
  const growth = pcts.length > 1 ? pcts[pcts.length - 1].p - pcts[0].p : null;
  const lastPlace = [...taken].reverse().map((t) => ({ place: stat.get(t.id)?.my_place, n: stat.get(t.id)?.takers })).find((x) => x.place);
  const chart = pcts.slice(-8);

  return (
    <Shell profile={profile} active="/mock">
      <div className="head"><div><h1>Пробные ЕНТ</h1><p className="muted">Каждую неделю — новый вариант. Следите за ростом баллов.</p></div></div>

      {!hero ? (
        <div className="card" style={{ textAlign: 'center', padding: 56, border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
          <div style={{ fontSize: 48 }}>🏆</div>
          <h2 style={{ fontSize: 22, margin: '8px 0 6px' }}>Первый пробный ЕНТ скоро</h2>
          <p className="muted">Учитель опубликует вариант — он появится здесь с меткой NEW.</p>
        </div>
      ) : <>
        <div className="mock-hero">
          <div style={{ flex: '1 1 420px', position: 'relative' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
              <span className="eyebrow" style={{ color: '#C7D2FE' }}>Вариант недели</span>
              {open && <span className="badge">NEW</span>}
            </div>
            <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{hero.title}</h2>
            <p style={{ color: '#C7CAE8', marginBottom: 22 }}>
              {hero.question_count} заданий{hero.opens_at ? ` · с ${fmtDate(hero.opens_at)}` : ''}{hero.due_at ? ` · сдать до ${fmtDate(hero.due_at, true)}` : ''}
            </p>
            {my.has(hero.id)
              ? <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><span className="chip green" style={{ fontSize: 14, padding: '8px 12px' }}>Сдан: {my.get(hero.id)!.score} из {my.get(hero.id)!.max_score}</span><Link className="btn white" href={`/mock/${hero.id}`}>Смотреть разбор</Link></div>
              : <StartTestLink className="btn white" href={`/test/${hero.id}`} title={hero.title} count={hero.question_count} style={{ padding: '14px 26px' }}>Начать вариант →</StartTestLink>}
          </div>
          <div className="mock-hero-side">
            <Icon name="clock" size={22} color="#FCD34D" />
            <div><b>Один шанс</b><span>Вариант сдаётся один раз — как на настоящем ЕНТ</span></div>
          </div>
        </div>

        <div className="row">
          <section className="card" style={{ flex: '2 1 520px' }}>
            <h2 style={{ fontSize: 18, marginBottom: 4 }}>Мой рост по неделям</h2>
            <p className="muted small" style={{ marginBottom: 18 }}>Процент верных ответов в каждом варианте</p>
            {chart.length === 0 ? <p className="muted" style={{ padding: '30px 0', textAlign: 'center' }}>Сдайте первый вариант — здесь появится график.</p> : (
              <div className="bars">
                {chart.map(({ t, r, p }) => (
                  <div key={t.id} className="bar-col">
                    <span className="bar-val">{r.score}</span>
                    <div className="bar-track"><span style={{ height: Math.max(p, 4) + '%', background: t.id === chart[chart.length - 1].t.id ? 'var(--accent)' : '#C7D2FE' }} /></div>
                    <span className="bar-lbl" title={t.title}>{t.title.replace(/пробный\s*ент\s*[·:—-]?\s*/i, '').slice(0, 14)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section style={{ flex: '1 1 260px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignContent: 'start' }}>
            <div className="card kpi"><p className="muted small">Лучший результат</p><div className="v">{best ? `${best.r.score}` : '—'}{best && <span className="muted" style={{ fontSize: 16 }}> / {best.r.max_score}</span>}</div></div>
            <div className="card kpi"><p className="muted small">Средний</p><div className="v">{avg === null ? '—' : avg + '%'}</div></div>
            <div className="card kpi"><p className="muted small">Рост</p><div className="v" style={growth !== null ? { color: growth >= 0 ? '#15803D' : '#B91C1C' } : undefined}>{growth === null ? '—' : (growth >= 0 ? '+' : '') + growth + '%'}</div></div>
            <div className="card kpi"><p className="muted small">Место в классе</p><div className="v">{lastPlace ? lastPlace.place : '—'}{lastPlace && <span className="muted" style={{ fontSize: 16 }}> из {lastPlace.n}</span>}</div></div>
          </section>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Все варианты</h2>
          {[...tests].reverse().map((t) => {
            const r = my.get(t.id), s = stat.get(t.id);
            const late = !r && t.due_at && new Date(t.due_at).getTime() < now;
            const p = r && r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
            return (
              <div key={t.id} className="archive-row">
                <span className="sec-num" style={{ width: 44, height: 44 }}><Icon name="trophy" size={20} /></span>
                <span style={{ flex: 1, minWidth: 180 }}><b style={{ display: 'block' }}>{t.title}</b><span className="muted small">{fmtDate(t.opens_at ?? t.created_at)} · {t.question_count} заданий{s ? ` · средний по классу ${s.avg_score}` : ''}</span></span>
                {r ? <span className={'chip ' + scoreColor(p)}>{r.score} из {r.max_score}</span> : late ? <span className="chip red">Срок истёк</span> : <span className="chip orange">до {fmtDate(t.due_at, true) || '—'}</span>}
                {r ? <Link className="btn sm ghost" href={`/mock/${t.id}`}>Разбор</Link> : !late && <StartTestLink className="btn sm" href={`/test/${t.id}`} title={t.title} count={t.question_count}>Начать</StartTestLink>}
              </div>
            );
          })}
        </div>
      </>}
    </Shell>
  );
}
