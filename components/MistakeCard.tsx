'use client';

import { useState, useTransition } from 'react';
import { checkMistake } from '@/app/actions';
import MathText from './MathText';
import QuestionBody from './QuestionBody';
import { Answer } from './TestRunner';
import FlagButton, { type FlagState } from './FlagButton';
import { fmtGiven, type PublicQ } from '@/lib/tests';
import { tr, errL, type Lang } from '@/lib/i18n';

export type Mistake = { test_id: string; title: string; track: string; idx: number; q: PublicQ; given: string | null; pts: number; max: number; at: string; fixed: boolean };

export default function MistakeCard({ m, flag = null, lang = 'ru' }: { m: Mistake; flag?: FlagState; lang?: Lang }) {
  const t = tr(lang);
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
    if ('error' in r) { setErr(lang === 'kk' ? errL(lang, r.error ?? '') : r.error ?? 'Ошибка'); return; }
    setRes(r); setTries((t) => t + 1);
  });

  return (
    <div className={'card mist-card' + (fixed ? ' fixed' : '')}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <span className="chip">№{m.idx + 1}</span>
        <span style={{ flex: 1 }} />
        {fixed ? <span className="chip green">{t('✓ Исправлено', '✓ Түзетілді')}</span> : m.pts > 0 ? <span className="chip orange">{t('Частично', 'Жартылай')} · {m.pts} {t('из', '/')} {m.max}</span> : <span className="chip red">{t('Ошибка', 'Қате')}</span>}
      </div>
      <QuestionBody q={m.q} big={false} ctxOpen={false} lang={lang} />
      <div className="review-ans" style={{ marginBottom: 14 }}>
        <div>{t('Ваш ответ на тесте', 'Тесттегі жауабың')}: <MathText className="muted" text={fmtGiven(m.q, m.given, lang)} /></div>
      </div>
      {m.fixed && !res ? null : res?.ok ? (
        <div className="mist-res ok">🎉 {t('Верно!', 'Дұрыс!')} {m.max > 1 ? `${res.pts} ${t('из', '/')} ${res.max} б. ` : ''}{t('Задание перенесено в «Исправленные».', 'Тапсырма «Түзетілгендерге» ауыстырылды.')}</div>
      ) : (
        <>
          <Answer q={m.q} value={value} onChange={(v) => { setValue(v); setRes(null); }} onEnter={check} lang={lang} />
          {res && !res.ok && <div className="mist-res bad">{t('Пока неверно', 'Әзірге қате')}{res.max > 1 ? ` (${res.pts} ${t('из', '/')} ${res.max} б.)` : ''}. {t('Подумайте ещё раз', 'Тағы ойланып көр')}{tries >= 2 ? t(' или посмотрите ответ', ' немесе жауабын қара') : ''}.</div>}
          {show && res && <div className="mist-res" style={{ background: '#F1F3FA' }}>{t('Правильный ответ', 'Дұрыс жауап')}: <MathText className="right" text={res.right} /></div>}
          {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn" disabled={pending || value == null || value === ''} onClick={check}>{pending ? t('Проверяем…', 'Тексерілуде…') : t('Проверить', 'Тексеру')}</button>
            {res && !res.ok && !show && <button className="btn ghost" onClick={() => setShow(true)}>{t('Показать ответ', 'Жауабын көрсету')}</button>}
          </div>
        </>
      )}
      <FlagButton testId={m.test_id} idx={m.idx} initial={flag} lang={lang} />
    </div>
  );
}
