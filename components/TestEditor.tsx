'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveTest } from '@/app/actions';
import { parseTestText } from '@/lib/parseTest';
import type { Question } from '@/lib/tests';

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
const toLocal = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

export default function TestEditor({ init, track, unitId, backHref }: {
  init: { id?: string; title: string; questions: Question[]; published: boolean; opens_at?: string | null; due_at?: string | null };
  track: 'ent' | 'g6' | 'mock'; unitId: string; backHref: string;
}) {
  const [opens, setOpens] = useState(toLocal(init.opens_at));
  const [due, setDue] = useState(toLocal(init.due_at));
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
      opens_at: opens ? new Date(opens).toISOString() : null, due_at: due ? new Date(due).toISOString() : null });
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
        {track === 'mock' && (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 16 }}>
            <div className="field" style={{ margin: 0 }}><label>Откроется у учеников</label><input className="input" type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} /><span className="muted" style={{ fontSize: 12 }}>Пусто — сразу после сохранения</span></div>
            <div className="field" style={{ margin: 0 }}><label>Сдать до</label><input className="input" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /><span className="muted" style={{ fontSize: 12 }}>Пусто — без срока</span></div>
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
              <button type="button" className={q.type === 'choice' ? 'on' : ''} onClick={() => upd(i, { type: 'choice', options: q.options?.length ? q.options : ['', '', '', ''], correct: q.correct ?? 0 })}>Варианты ответа</button>
              <button type="button" className={q.type === 'input' ? 'on' : ''} onClick={() => upd(i, { type: 'input', answer: q.answer ?? '' })}>Ввести ответ</button>
            </div>
            <span style={{ flex: 1 }} />
            <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} title="Выше">↑</button>
            <button type="button" className="icon-btn" disabled={i === qs.length - 1} onClick={() => move(i, 1)} title="Ниже">↓</button>
            <button type="button" className="icon-btn danger" onClick={() => setQs((a) => a.filter((_, j) => j !== i))} title="Удалить вопрос">✕</button>
          </div>
          <textarea className="input" rows={2} value={q.text} onChange={(e) => upd(i, { text: e.target.value })} placeholder="Текст вопроса" style={{ fontSize: 16, marginBottom: 12 }} />
          {q.type === 'input' ? (
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Правильный ответ <span style={{ fontWeight: 400 }}>(если подходит несколько записей — через точку с запятой: 0,5; 1/2)</span></label>
              <input className="input" value={q.answer ?? ''} onChange={(e) => upd(i, { answer: e.target.value })} placeholder="Например: 6" />
            </div>
          ) : (
            <div className="grid" style={{ gap: 8 }}>
              <span className="muted small">Нажмите на букву, чтобы отметить правильный ответ</span>
              {(q.options ?? []).map((o, j) => (
                <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button type="button" className={'letter-btn' + (q.correct === j ? ' on' : '')} onClick={() => upd(i, { correct: j })} title="Правильный ответ">{q.correct === j ? '✓' : LETTERS[j]}</button>
                  <input className="input" value={o} onChange={(e) => upd(i, { options: q.options!.map((x, k) => (k === j ? e.target.value : x)) })} placeholder={`Вариант ${LETTERS[j]}`} />
                  {(q.options?.length ?? 0) > 2 && <button type="button" className="icon-btn" onClick={() => upd(i, { options: q.options!.filter((_, k) => k !== j), correct: (q.correct ?? 0) > j ? (q.correct ?? 0) - 1 : (q.correct === j ? 0 : q.correct) })}>✕</button>}
                </div>
              ))}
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
