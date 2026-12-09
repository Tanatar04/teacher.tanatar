import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import Shell from '@/components/Shell';
import MistakeCard, { type Mistake } from '@/components/MistakeCard';
import { getMyFlags } from '@/lib/tests';
import { langOf, tr } from '@/lib/i18n';

export default async function Mistakes({ searchParams }: { searchParams: Promise<{ t?: string; f?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireStudent();
  const g6 = profile.role !== 'teacher' && profile.track === 'g6';
  const lang = langOf(profile), t = tr(lang);
  const [{ data, error }, flags] = await Promise.all([supabase.rpc('my_mistakes'), getMyFlags(supabase, profile.id)]);
  const all = ((data ?? []) as Mistake[]);
  const tab = g6 ? 'all' : sp.t === 'mock' ? 'mock' : sp.t === 'ent' ? 'ent' : 'all';
  const list = all.filter((m) => tab === 'all' || (tab === 'mock' ? m.track === 'mock' : m.track !== 'mock'));
  const open = list.filter((m) => !m.fixed), fixed = list.filter((m) => m.fixed);
  const showFixed = sp.f === '1';
  const shown = showFixed ? fixed : open;
  // группируем по тесту
  const groups = new Map<string, { title: string; items: Mistake[] }>();
  for (const m of shown) { const g = groups.get(m.test_id) ?? { title: m.title, items: [] }; g.items.push(m); groups.set(m.test_id, g); }
  const href = (t: string, f: boolean) => `/mistakes?${new URLSearchParams({ ...(t !== 'all' ? { t } : {}), ...(f ? { f: '1' } : {}) })}`;
  const openAll = all.filter((m) => !m.fixed).length, fixedAll = all.length - openAll;
  const pct = all.length ? Math.round((fixedAll / all.length) * 100) : 0;

  return (
    <Shell profile={profile} active="/mistakes">
      <div className="head">
        <div><h1>{t('Работа над ошибками', 'Қатемен жұмыс')}</h1><p className="muted">{t('Задания, в которых вы ошиблись на последней попытке. Решите их заново — правильно решённые уходят в «Исправленные».', 'Соңғы талпыныста қате жіберген тапсырмаларың. Оларды қайта шеш — дұрыс шешілгендері «Түзетілгендерге» ауысады.')}</p></div>
      </div>
      {error ? (
        <div className="alert err">{lang === 'kk' ? 'Бұл бөлім әлі қосылмаған — мұғалімге айт.' : <>Раздел ещё не подключён: учителю нужно выполнить файл <b>011_timer_mistakes.sql</b> в Supabase.</>}</div>
      ) : <>
        <div className="grid mist-kpis">
          <div className="card kpi"><p className="muted small">{t('Осталось исправить', 'Түзету керек')}</p><div className="v" style={{ color: openAll ? '#B91C1C' : '#15803D' }}>{openAll}</div></div>
          <div className="card kpi"><p className="muted small">{t('Исправлено', 'Түзетілді')}</p><div className="v" style={{ color: '#15803D' }}>{fixedAll}</div></div>
          <div className="card kpi"><p className="muted small">Прогресс</p><div className="v">{pct}%</div><div className="bar" style={{ marginTop: 8 }}><span style={{ width: pct + '%' }} /></div></div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          {!g6 && <div className="tabs" style={{ margin: 0 }}>
            {([['all', 'Все'], ['mock', 'Пробные ЕНТ'], ['ent', 'Тесты по темам']] as const).map(([k, l]) => (
              <Link key={k} href={href(k, showFixed)} className={tab === k ? 'on' : ''}>{l}</Link>
            ))}
          </div>}
          <div className="tabs" style={{ margin: 0 }}>
            <Link href={href(tab, false)} className={!showFixed ? 'on' : ''}>{t('Нужно исправить', 'Түзету керек')} · {open.length}</Link>
            <Link href={href(tab, true)} className={showFixed ? 'on' : ''}>{t('Исправленные', 'Түзетілгендер')} · {fixed.length}</Link>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, border: '2px dashed #C9CCE0', boxShadow: 'none', background: 'transparent' }}>
            <div style={{ fontSize: 44 }}>{showFixed ? '📭' : all.length ? '🏆' : '✨'}</div>
            <h3 style={{ fontSize: 20, margin: '8px 0 4px' }}>{showFixed ? t('Пока ничего не исправлено', 'Әзірге ештеңе түзетілмеген') : all.length ? t('Все ошибки исправлены!', 'Барлық қате түзетілді!') : t('Ошибок пока нет', 'Әзірге қате жоқ')}</h3>
            <p className="muted">{showFixed ? t('Решите задания из вкладки «Нужно исправить».', '«Түзету керек» бөліміндегі тапсырмаларды шеш.') : t('Когда вы решите тест, задания с ошибками появятся здесь.', 'Тест шешкеннен кейін қате жіберген тапсырмаларың осында шығады.')}</p>
          </div>
        ) : (
          <div className="grid" style={{ gap: 26, maxWidth: 860 }}>
            {[...groups.entries()].map(([id, g], k) => (
              <details key={id} className="mist-group" open={k === 0}>
                <summary><span style={{ flex: 1 }}>{g.title}</span><span className={'chip ' + (showFixed ? 'green' : 'red')}>{g.items.length}</span></summary>
                <div className="grid" style={{ gap: 12, marginTop: 12 }}>
                  {g.items.map((m) => <MistakeCard key={m.test_id + m.idx} m={m} flag={flags[`${m.test_id}:${m.idx}`] ?? null} lang={lang} />)}
                  <Link className="link small" href={`/test/${id}`}>{t('Открыть весь тест →', 'Бүкіл тестті ашу →')}</Link>
                </div>
              </details>
            ))}
          </div>
        )}
      </>}
    </Shell>
  );
}
