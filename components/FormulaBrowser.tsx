'use client';

import { useEffect, useLayoutEffect, useMemo, useState } from 'react';

export type FGroupH = { title: string; tip?: string; rows: { label: string; html: string; text: string }[] };
export type FSheetH = { num: string; name: string; icon: string; groups: FGroupH[] };

/** Шпаргалки: разделы, поиск по названию формулы, формулы уже отрисованы KaTeX на сервере. */
export default function FormulaBrowser({ sheets, start, lang = 'ru' }: { sheets: FSheetH[]; start: string; lang?: 'ru' | 'kk' }) {
  const kk = lang === 'kk';
  const [sec, setSec] = useState(sheets.some((s) => s.num === start) ? start : sheets[0].num);
  const [q, setQ] = useState('');
  useEffect(() => { const u = new URL(location.href); u.searchParams.set('s', sec); history.replaceState(null, '', u); }, [sec]);
  const query = q.trim().toLowerCase();
  const found = useMemo(() => {
    if (!query) return null;
    const out: { sheet: FSheetH; group: FGroupH }[] = [];
    for (const s of sheets) for (const g of s.groups) {
      const hit = g.title.toLowerCase().includes(query) || s.name.toLowerCase().includes(query);
      const rows = hit ? g.rows : g.rows.filter((r) => r.text.toLowerCase().includes(query));
      if (rows.length) out.push({ sheet: s, group: { ...g, rows, tip: hit ? g.tip : undefined } });
    }
    return out;
  }, [query, sheets]);
  const cur = sheets.find((s) => s.num === sec)!;

  // длинная формула не влезает в экран телефона — немного уменьшаем её (не меньше 70%)
  useLayoutEffect(() => {
    const fit = () => document.querySelectorAll<HTMLElement>('.fx-f .katex-display').forEach((el) => {
      el.style.fontSize = '';
      const box = el.parentElement!.clientWidth, w = el.scrollWidth;
      if (w > box) el.style.fontSize = Math.max(0.7, (box - 2) / w) + 'em';
    });
    fit(); window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [sec, query]);

  return (
    <>
      <div className="fx-top">
        <input className="input fx-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={kk ? '🔍  Формуланы іздеу: бөлшек, пайыз, шеңбер…' : '🔍  Найти формулу: дискриминант, конус, логарифм…'} />
        {!query && (
          <div className="fx-tabs">
            {sheets.map((s) => (
              <button key={s.num} type="button" className={s.num === sec ? 'on' : ''} onClick={() => { setSec(s.num); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                <span className="fx-ic">{s.icon}</span>{s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {query ? (
        found!.length === 0 ? <div className="card" style={{ textAlign: 'center', padding: 40 }}><div style={{ fontSize: 40 }}>🔎</div><p className="muted">{kk ? `«${q}» бойынша ештеңе табылмады.` : `Ничего не нашлось по запросу «${q}».`}</p></div> : (
          <div className="fx-grid">{found!.map(({ sheet, group }) => <Group key={sheet.num + group.title} g={group} sub={sheet.name} />)}</div>
        )
      ) : (
        <>
          <h2 className="fx-h"><span className="fx-ic big">{cur.icon}</span>{cur.name}</h2>
          <div className="fx-grid">{cur.groups.map((g) => <Group key={g.title} g={g} />)}</div>
        </>
      )}
    </>
  );
}

function Group({ g, sub }: { g: FGroupH; sub?: string }) {
  return (
    <section className="card fx-card">
      {sub && <span className="fx-sub">{sub}</span>}
      <h3>{g.title}</h3>
      {g.rows.map((r, i) => (
        <div key={i} className="fx-row">
          {r.label && <div className="fx-label" dangerouslySetInnerHTML={{ __html: r.label }} />}
          <div className="fx-f" dangerouslySetInnerHTML={{ __html: r.html }} />
        </div>
      ))}
      {g.tip && <div className="fx-tip" dangerouslySetInnerHTML={{ __html: '💡 ' + g.tip }} />}
    </section>
  );
}
