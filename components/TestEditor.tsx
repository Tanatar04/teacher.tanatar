'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveTest } from '@/app/actions';
import { parseTestText } from '@/lib/parseTest';
import type { Question, QType } from '@/lib/tests';
import MathText from './MathText';

const LETTERS = 'ABCDEFGH';
const blank = (): Question => ({ type: 'choice', text: '', options: ['', '', '', ''], correct: 0 });
const SAMPLE = `Сколько будет 15% от 200?
A) 15
*B) 30
C) 20
D) 35

Решите уравнение: 3x − 7 = 11
Ответ: 6`;

// ISO → значение для <input type="datetime-local"> во времени браузера
// Даты — всегда по времени Казахстана (UTC+5), где бы ни был телефон учителя
const toLocal = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + 5 * 36e5).toISOString().slice(0, 16) : '');
const fromLocal = (v: string) => (v ? new Date(v + ':00+05:00').toISOString() : null);

export default function TestEditor({ init, track, unitId, backHref }: {
  init: { id?: string; title: string; questions: Question[]; published: boolean; opens_at?: string | null; due_at?: string | null; time_limit?: number | null };
  track: 'ent' | 'g6' | 'mock'; unitId: string; backHref: string;
}) {
  const [opens, setOpens] = useState(toLocal(init.opens_at));
  const [due, setDue] = useState(toLocal(init.due_at));
  const [limit, setLimit] = useState(init.time_limit ? String(init.time_limit) : '');
  const router = useRouter();
  const [title, setTitle] = useState(init.title);
  const [published, setPublished] = useState(init.published);
  const [qs, setQs] = useState<Question[]>(init.questions.length ? init.questions : [blank()]);
  const [paste, setPaste] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [pending, start] = useTransition();

  const upd = (i: number, patch: Partial<Question>) => setQs((a) => a.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: number) => setQs((a) => { const b = [...a]; const [x] = b.splice(i, 1); b.splice(i + d, 0, x); return b; });

  const importText = (mode: 'replace' | 'append') => {
    const { questions, errors } = parseTestText(paste ?? '');
    if (!questions.length) { setMsg({ err: errors[0] ?? 'Не нашёл ни одного вопроса.' }); return; }
    const keep = qs.filter((q) => q.text.trim());
    setQs(mode === 'append' ? [...keep, ...questions] : questions);
    setPaste(null);
    setMsg(errors.length ? { err: `Добавлено ${questions.length} вопросов. Проверьте: ${errors.join('; ')}` } : { ok: `Добавлено вопросов: ${questions.length}. Проверьте и нажмите «Сохранить».` });
  };

  const save = () => start(async () => {
    setMsg({});
    const r = await saveTest({ id: init.id, track, unit_id: unitId, title, questions: qs, published,
      opens_at: fromLocal(opens), due_at: fromLocal(due), time_limit: limit ? Number(limit) : null });
    if ('error' in r && r.error) { setMsg({ err: r.error }); return; }
    router.push(backHref);
    router.refresh();
  });

  return (
    <div className="grid" style={{ gap: 16, maxWidth: 900 }}>
      <div className="card">
        <div className="field"><label>Название теста</label><input className="input" style={{ fontSize: 17 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например: Квадратные уравнения — тест 1" /></div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} style={{ width: 18, height: 18 }} />
          <span><b>Опубликован</b> <span className="muted small">— ученики видят тест. Снимите галочку, чтобы сохранить черновик.</span></span>
        </label>
        <div className="field" style={{ margin: '16px 0 0', maxWidth: 360 }}>
          <label>⏱ Время на тест (минут)</label>
          <input className="input" type="number" inputMode="numeric" min={1} max={600} value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} placeholder="Без ограничения" />
          <span className="muted" style={{ fontSize: 12 }}>Пусто — без таймера. Например, 40. Когда время выйдет, тест сдастся сам.</span>
        </div>
        {track !== 'ent' && (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 16 }}>
            <div className="field" style={{ margin: 0 }}><label>Откроется у учеников</label><input className="input" type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} /><span className="muted" style={{ fontSize: 12 }}>Пусто — сразу после сохранения</span></div>
            <div className="field" style={{ margin: 0 }}><label>📅 Дедлайн — сдать до</label><input className="input" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /><span className="muted" style={{ fontSize: 12 }}>Пусто — без срока. После дедлайна сдать нельзя (можно дать личный срок по заявке).</span></div>
          </div>
        )}
      </div>

      <div className="card" style={{ background: 'var(--accent-soft)', boxShadow: 'none', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}><b>Есть тест в Word?</b> <span className="muted">Скопируйте вопросы и вставьте текстом — сайт сам разложит их по вариантам.</span></div>
        <button className="btn white" type="button" onClick={() => setPaste(paste === null ? '' : null)}>{paste === null ? '📋 Вставить текстом' : 'Закрыть'}</button>
      </div>

      {paste !== null && (
        <div className="card">
          <p className="small muted" style={{ marginBottom: 10 }}>
            Каждый вопрос — с новой строки, между вопросами пустая строка. Варианты: <b>A)</b> <b>B)</b> <b>C)</b>… Правильный отметьте звёздочкой <b>*</b> в начале.
            Для вопроса без вариантов напишите строку <b>Ответ: …</b>
          </p>
          <textarea className="input" rows={12} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={SAMPLE} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 14 }} />
          <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <button className="btn" type="button" onClick={() => importText('append')}>Добавить к вопросам</button>
            <button className="btn ghost" type="button" onClick={() => importText('replace')}>Заменить все вопросы</button>
            <button className="btn ghost" type="button" onClick={() => setPaste(SAMPLE)}>Показать пример</button>
          </div>
        </div>
      )}

      {msg.ok && <div className="alert ok">{msg.ok}</div>}
      {msg.err && <div className="alert err">{msg.err}</div>}

      {qs.map((q, i) => (
        <div key={i} className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <span className="chip">Вопрос {i + 1}</span>
            <div className="seg">
              {([['choice', 'Один ответ'], ['multi', 'Несколько'], ['match', 'Соответствие'], ['input', 'Ввести ответ']] as [QType, string][]).map(([ty, label]) => (
                <button key={ty} type="button" className={q.type === ty ? 'on' : ''} onClick={() => upd(i, {
                  type: ty, options: q.options?.length ? q.options : ['', '', '', ''],
                  correct: ty === 'multi' ? (Array.isArray(q.correct) ? q.correct : [q.correct ?? 0]) : ty === 'match' ? (q.rows ?? ['', '']).map(() => 0) : ty === 'choice' ? (Array.isArray(q.correct) ? q.correct[0] ?? 0 : q.correct ?? 0) : q.correct,
                  rows: ty === 'match' ? q.rows ?? ['', ''] : q.rows, answer: q.answer ?? '' })}>{label}</button>
              ))}
            </div>
            <span style={{ flex: 1 }} />
            <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} title="Выше">↑</button>
            <button type="button" className="icon-btn" disabled={i === qs.length - 1} onClick={() => move(i, 1)} title="Ниже">↓</button>
            <button type="button" className="icon-btn danger" onClick={() => setQs((a) => a.filter((_, j) => j !== i))} title="Удалить вопрос">✕</button>
          </div>
          <textarea className="input" rows={2} value={q.text} onChange={(e) => upd(i, { text: e.target.value })} placeholder="Текст вопроса (формулы — между знаками $…$, например $\\sqrt{x}$)" style={{ fontSize: 16, marginBottom: 12 }} />
          {q.text.includes('$') && <div className="small" style={{ background: '#F8F9FD', borderRadius: 10, padding: '8px 12px', marginBottom: 12 }}><span className="muted">Как увидит ученик: </span><MathText text={q.text} /></div>}
          {q.context && <div className="q-ctx" style={{ marginBottom: 12 }}>📄 Доп. материал{q.context.title ? `: «${q.context.title}»` : ''} <button type="button" className="link" style={{ border: 0, background: 'none', cursor: 'pointer', color: 'var(--red)' }} onClick={() => upd(i, { context: undefined })}>убрать</button></div>}
          {q.figure && <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}><img src={q.figure} alt="" style={{ maxHeight: 90, borderRadius: 8, border: '1px solid var(--line)' }} /><button type="button" className="btn sm danger" onClick={() => upd(i, { figure: undefined })}>Убрать рисунок</button></div>}
          {q.type === 'input' ? (
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Правильный ответ <span style={{ fontWeight: 400 }}>(если подходит несколько записей — через точку с запятой: 0,5; 1/2)</span></label>
              <input className="input" value={q.answer ?? ''} onChange={(e) => upd(i, { answer: e.target.value })} placeholder="Например: 6" />
            </div>
          ) : (
            <div className="grid" style={{ gap: 8 }}>
              {q.type === 'match' && <>
                <span className="muted small">Строки соответствия и правильный ответ для каждой</span>
                {(q.rows ?? []).map((r, k) => (
                  <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <b style={{ width: 22 }}>{LETTERS[k]}</b>
                    <input className="input" value={r} onChange={(e) => upd(i, { rows: q.rows!.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={`Строка ${LETTERS[k]}`} />
                    <select className="input" style={{ width: 150 }} value={(q.correct as number[] | undefined)?.[k] ?? 0} onChange={(e) => upd(i, { correct: (q.rows ?? []).map((_, m) => (m === k ? Number(e.target.value) : ((q.correct as number[] | undefined)?.[m] ?? 0))) })}>
                      {(q.options ?? []).map((o, j) => <option key={j} value={j}>{LETTERS[j]}) {o.replace(/\$/g, '')}</option>)}
                    </select>
                  </div>
                ))}
                <span className="muted small" style={{ marginTop: 6 }}>Варианты ответа (общие для всех строк)</span>
              </>}
              {q.type !== 'match' && <span className="muted small">{q.type === 'multi' ? 'Отметьте от 1 до 3 правильных ответов' : 'Нажмите на букву, чтобы отметить правильный ответ'}</span>}
              {(q.options ?? []).map((o, j) => {
                const on = q.type === 'multi' ? (q.correct as number[] | undefined)?.includes(j) : q.type === 'choice' && q.correct === j;
                const mark = () => q.type === 'multi'
                  ? upd(i, { correct: on ? (q.correct as number[]).filter((x) => x !== j) : [...((q.correct as number[]) ?? []), j].slice(-3) })
                  : q.type === 'choice' && upd(i, { correct: j });
                return (
                  <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button type="button" className={'letter-btn' + (on ? ' on' : '')} onClick={mark} title="Правильный ответ">{on ? '✓' : LETTERS[j]}</button>
                    <input className="input" value={o} onChange={(e) => upd(i, { options: q.options!.map((x, k) => (k === j ? e.target.value : x)) })} placeholder={`Вариант ${LETTERS[j]}`} />
                    {(q.options?.length ?? 0) > 2 && <button type="button" className="icon-btn" onClick={() => upd(i, { options: q.options!.filter((_, k) => k !== j), correct: q.type === 'choice' ? ((q.correct as number) > j ? (q.correct as number) - 1 : (q.correct === j ? 0 : q.correct)) : q.type === 'multi' ? (q.correct as number[]).filter((x) => x !== j).map((x) => (x > j ? x - 1 : x)) : q.correct })}>✕</button>}
                  </div>
                );
              })}
              {q.options?.some((o) => o.includes('$')) && <div className="small" style={{ background: '#F8F9FD', borderRadius: 10, padding: '8px 12px', display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}><span className="muted">Варианты у ученика:</span>{q.options.map((o, j) => <span key={j}><b>{LETTERS[j]})</b> <MathText text={o} /></span>)}</div>}
              {(q.options?.length ?? 0) < 8 && <button type="button" className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => upd(i, { options: [...(q.options ?? []), ''] })}>+ Вариант</button>}
            </div>
          )}
        </div>
      ))}

      <button type="button" className="add-q" onClick={() => setQs((a) => [...a, blank()])}>+ Добавить вопрос</button>

      <div className="save-bar">
        <span className="muted">{qs.filter((q) => q.text.trim()).length} вопросов</span>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn ghost" onClick={() => router.push(backHref)}>Отмена</button>
          <button type="button" className="btn" disabled={pending} onClick={save}>{pending ? 'Сохраняем…' : 'Сохранить тест'}</button>
        </div>
      </div>
    </div>
  );
}
