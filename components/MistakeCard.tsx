'use client';

import { useState, useTransition } from 'react';
import { checkMistake } from '@/app/actions';
import MathText from './MathText';
import QuestionBody from './QuestionBody';
import { Answer } from './TestRunner';
import FlagButton, { type FlagState } from './FlagButton';
import { fmtGiven, type PublicQ } from '@/lib/tests';

export type Mistake = { test_id: string; title: string; track: string; idx: number; q: PublicQ; given: string | null; pts: number; max: number; at: string; fixed: boolean };

export default function MistakeCard({ m, flag = null }: { m: Mistake; flag?: FlagState }) {
  const [value, setValue] = useState<string | null>(null);
  const [res, setRes] = useState<{ ok: boolean; right: string; pts: number; max: number } | null>(null);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [tries, setTries] = useState(0);
  const [pending, start] = useTransition();
  const fixed = m.fixed || !!res?.ok;

  const check = () => start(async () => {
    setErr('');
    const r = await checkMistake(m.test_id, m.idx, value);
    if ('error' in r) { setErr(r.error ?? 'Ошибка'); return; }
    setRes(r); setTries((t) => t + 1);
  });

  return (
    <div className={'card mist-card' + (fixed ? ' fixed' : '')}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <span className="chip">№{m.idx + 1}</span>
        <span style={{ flex: 1 }} />
        {fixed ? <span className="chip green">✓ Исправлено</span> : m.pts > 0 ? <span className="chip orange">Частично · {m.pts} из {m.max}</span> : <span className="chip red">Ошибка</span>}
      </div>
      <QuestionBody q={m.q} big={false} ctxOpen={false} />
      <div className="review-ans" style={{ marginBottom: 14 }}>
        <div>Ваш ответ на тесте: <MathText className="muted" text={fmtGiven(m.q, m.given)} /></div>
      </div>
      {m.fixed && !res ? null : res?.ok ? (
        <div className="mist-res ok">🎉 Верно! {m.max > 1 ? `${res.pts} из ${res.max} б. ` : ''}Задание перенесено в «Исправленные».</div>
      ) : (
        <>
          <Answer q={m.q} value={value} onChange={(v) => { setValue(v); setRes(null); }} onEnter={check} />
          {res && !res.ok && <div className="mist-res bad">Пока неверно{res.max > 1 ? ` (${res.pts} из ${res.max} б.)` : ''}. Подумайте ещё раз{tries >= 2 ? ' или посмотрите ответ' : ''}.</div>}
          {show && res && <div className="mist-res" style={{ background: '#F1F3FA' }}>Правильный ответ: <MathText className="right" text={res.right} /></div>}
          {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn" disabled={pending || value == null || value === ''} onClick={check}>{pending ? 'Проверяем…' : 'Проверить'}</button>
            {res && !res.ok && !show && <button className="btn ghost" onClick={() => setShow(true)}>Показать ответ</button>}
          </div>
        </>
      )}
      <FlagButton testId={m.test_id} idx={m.idx} initial={flag} />
    </div>
  );
}
