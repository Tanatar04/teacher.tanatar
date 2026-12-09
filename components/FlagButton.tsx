'use client';

import { useState, useTransition } from 'react';
import { flagQuestion } from '@/app/actions';

export type FlagState = { resolved: boolean; note?: string } | null;

/** «Не понял задачу» — ученик отмечает задание, учитель разберёт его на уроке. */
export default function FlagButton({ testId, idx, initial = null }: { testId: string; idx: number; initial?: FlagState }) {
  const [state, setState] = useState<FlagState>(initial);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();

  const send = (on: boolean) => start(async () => {
    setErr('');
    const r = await flagQuestion(testId, idx, note, on);
    if ('error' in r && r.error) { setErr(r.error); return; }
    setState(on ? { resolved: false, note } : null); setOpen(false); setNote('');
  });

  if (state && state.resolved) {
    return (
      <div className="flag done">
        <span>✅ Учитель разобрал эту задачу</span>
        <button type="button" className="flag-link" disabled={pending} onClick={() => { setState(null); setOpen(true); }}>Всё ещё непонятно</button>
      </div>
    );
  }
  if (state) {
    return (
      <div className="flag on">
        <span>🙋 Вы отметили: «Не понял». Учитель увидит и разберёт задачу.{state.note ? <i> «{state.note}»</i> : null}</span>
        <button type="button" className="flag-link" disabled={pending} onClick={() => send(false)}>Отменить</button>
        {err && <div className="flag-err">{err}</div>}
      </div>
    );
  }
  return (
    <div className="flag">
      {!open ? (
        <button type="button" className="flag-btn" onClick={() => setOpen(true)}>🤔 Не понял задачу</button>
      ) : (
        <div className="flag-form">
          <textarea className="input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Что именно непонятно? (можно не писать)" autoFocus />
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn sm" disabled={pending} onClick={() => send(true)}>{pending ? 'Отправляем…' : 'Отправить учителю'}</button>
            <button type="button" className="btn sm ghost" disabled={pending} onClick={() => { setOpen(false); setErr(''); }}>Отмена</button>
          </div>
        </div>
      )}
      {err && <div className="flag-err">{err}</div>}
    </div>
  );
}
