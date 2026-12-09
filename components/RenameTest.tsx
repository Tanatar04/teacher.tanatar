'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { renameTest } from '@/app/actions';

/** Кнопка ✏️: быстро изменить название теста прямо в списке. */
export default function RenameTest({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(title);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  const save = () => start(async () => {
    const r = await renameTest(id, val);
    if (r.error) { setErr(r.error); return; }
    setOpen(false); setErr(''); router.refresh();
  });
  if (!open) return <button type="button" className="icon-btn" title="Изменить название" aria-label="Изменить название" onClick={() => { setVal(title); setOpen(true); }}>✏️</button>;
  return (
    <div className="rename-box">
      <input className="input" autoFocus value={val} maxLength={200} onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setOpen(false); }} />
      <button type="button" className="btn sm" disabled={pending} onClick={save}>{pending ? '…' : 'Сохранить'}</button>
      <button type="button" className="btn sm white" onClick={() => setOpen(false)}>Отмена</button>
      {err && <div className="small" style={{ color: 'var(--red)', width: '100%' }}>{err}</div>}
    </div>
  );
}
