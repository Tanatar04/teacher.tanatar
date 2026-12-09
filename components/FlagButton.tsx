'use client';

import { useState, useTransition } from 'react';
import { flagQuestion } from '@/app/actions';
import { tr, errL, type Lang } from '@/lib/i18n';

export type FlagState = { resolved: boolean; note?: string } | null;

/** «Не понял задачу» — ученик отмечает задание, учитель разберёт его на уроке. */
export default function FlagButton({ testId, idx, initial = null, lang = 'ru' }: { testId: string; idx: number; initial?: FlagState; lang?: Lang }) {
  const t = tr(lang);
  const [state, setState] = useState<FlagState>(initial);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();

  const send = (on: boolean) => start(async () => {
    setErr('');
    const r = await flagQuestion(testId, idx, note, on);
    if ('error' in r && r.error) { setErr(errL(lang, r.error)); return; }
    setState(on ? { resolved: false, note } : null); setOpen(false); setNote('');
  });

  if (state && state.resolved) {
    return (
      <div className="flag done">
        <span>{t('✅ Учитель разобрал эту задачу', '✅ Мұғалім бұл есепті түсіндірді')}</span>
        <button type="button" className="flag-link" disabled={pending} onClick={() => { setState(null); setOpen(true); }}>{t('Всё ещё непонятно', 'Әлі түсініксіз')}</button>
      </div>
    );
  }
  if (state) {
    return (
      <div className="flag on">
        <span>{t('🙋 Вы отметили: «Не понял». Учитель увидит и разберёт задачу.', '🙋 Сен «Түсінбедім» деп белгіледің. Мұғалім көріп, есепті түсіндіреді.')}{state.note ? <i> «{state.note}»</i> : null}</span>
        <button type="button" className="flag-link" disabled={pending} onClick={() => send(false)}>{t('Отменить', 'Болдырмау')}</button>
        {err && <div className="flag-err">{err}</div>}
      </div>
    );
  }
  return (
    <div className="flag">
      {!open ? (
        <button type="button" className="flag-btn" onClick={() => setOpen(true)}>{t('🤔 Не понял задачу', '🤔 Есепті түсінбедім')}</button>
      ) : (
        <div className="flag-form">
          <textarea className="input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Что именно непонятно? (можно не писать)', 'Нақты не түсініксіз? (жазбасаң да болады)')} autoFocus />
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn sm" disabled={pending} onClick={() => send(true)}>{pending ? t('Отправляем…', 'Жіберілуде…') : t('Отправить учителю', 'Мұғалімге жіберу')}</button>
            <button type="button" className="btn sm ghost" disabled={pending} onClick={() => { setOpen(false); setErr(''); }}>{t('Отмена', 'Бас тарту')}</button>
          </div>
        </div>
      )}
      {err && <div className="flag-err">{err}</div>}
    </div>
  );
}
