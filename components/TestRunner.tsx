'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { submitTest } from '@/app/actions';

type Q = { type: 'choice' | 'input'; text: string; options: string[] };
type Result = { score: number; max: number; details: { ok: boolean; given: string | null; right: string }[] };
const LETTERS = 'ABCDEFGH';

export default function TestRunner({ id, title, questions, backHref, backLabel, once = false }: { id: string; title: string; questions: Q[]; backHref: string; backLabel: string; once?: boolean }) {
  const [answers, setAnswers] = useState<(string | null)[]>(() => questions.map(() => null));
  const [cur, setCur] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const set = (i: number, v: string) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
  const answered = answers.filter((a) => a !== null && a !== '').length;

  const send = () => start(async () => {
    const r = await submitTest(id, answers);
    if ('error' in r) setError('Не удалось отправить: ' + r.error);
    else { setResult(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  if (result) {
    const p = result.max ? Math.round((result.score / result.max) * 100) : 0;
    const [emoji, msg] = p >= 90 ? ['🏆', 'Превосходно!'] : p >= 70 ? ['🎉', 'Отличный результат!'] : p >= 50 ? ['💪', 'Неплохо, но можно лучше'] : ['📚', 'Повтори тему и попробуй снова'];
    return (
      <div className="grid" style={{ gap: 16, maxWidth: 820 }}>
        <div className="card hero-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 56 }}>{emoji}</div>
          <h2 style={{ fontSize: 28, margin: '8px 0 4px' }}>{msg}</h2>
          <p style={{ opacity: .8, marginBottom: 18 }}>{title}</p>
          <div style={{ fontFamily: 'Manrope', fontSize: 54, fontWeight: 800, lineHeight: 1 }}>{result.score} <span style={{ fontSize: 28, opacity: .7 }}>из {result.max}</span></div>
          <div className="bar" style={{ maxWidth: 320, margin: '18px auto 22px', background: 'rgba(255,255,255,.2)', height: 10 }}><span style={{ width: p + '%', background: '#fff' }} /></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!once && <button className="btn white" onClick={() => { setResult(null); setAnswers(questions.map(() => null)); setCur(0); }}>↻ Пройти ещё раз</button>}
            <Link className="btn" style={{ background: 'rgba(255,255,255,.15)' }} href={backHref}>{backLabel}</Link>
          </div>
        </div>
        <h3 style={{ fontSize: 20, marginTop: 8 }}>Разбор ответов</h3>
        {questions.map((q, i) => {
          const d = result.details[i];
          const given = d?.given == null || d.given === '' ? '—' : q.type === 'choice' ? q.options[Number(d.given)] ?? '—' : d.given;
          return (
            <div key={i} className="card" style={{ borderLeft: `5px solid ${d?.ok ? 'var(--green)' : 'var(--red)'}` }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span className={'chip ' + (d?.ok ? 'green' : 'red')}>{d?.ok ? '✓ Верно' : '✗ Ошибка'}</span>
                <b style={{ flex: 1, whiteSpace: 'pre-wrap' }}>{i + 1}. {q.text}</b>
              </div>
              {!d?.ok && (
                <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
                  <div className="small">Ваш ответ: <s className="muted">{given}</s></div>
                  <div className="small">Правильный ответ: <b style={{ color: 'var(--green-ink)' }}>{d?.right}</b></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const q = questions[cur];
  return (
    <div className="grid two-col" style={{ gridTemplateColumns: '1fr 280px', alignItems: 'start' }}>
      <div className="card" style={{ padding: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="chip">Вопрос {cur + 1} из {questions.length}</span>
          <span className="muted small">Отвечено: {answered}/{questions.length}</span>
        </div>
        <div className="bar" style={{ marginBottom: 26, height: 6 }}><span style={{ width: ((cur + 1) / questions.length) * 100 + '%' }} /></div>
        <h2 style={{ fontSize: 22, lineHeight: 1.4, marginBottom: 24, whiteSpace: 'pre-wrap' }}>{q.text}</h2>
        {q.type === 'input' ? (
          <input className="input" style={{ fontSize: 18, padding: 16 }} placeholder="Введите ответ" value={answers[cur] ?? ''} onChange={(e) => set(cur, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && cur < questions.length - 1) setCur(cur + 1); }} autoFocus />
        ) : (
          <div className="grid" style={{ gap: 10 }}>
            {q.options.map((o, j) => {
              const on = answers[cur] === String(j);
              return (
                <button key={j} type="button" className={'option' + (on ? ' on' : '')} onClick={() => set(cur, String(j))}>
                  <span className="letter">{LETTERS[j]}</span><span style={{ whiteSpace: 'pre-wrap' }}>{o}</span>
                </button>
              );
            })}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, gap: 10 }}>
          <button className="btn ghost" disabled={cur === 0} style={{ visibility: cur === 0 ? 'hidden' : 'visible' }} onClick={() => setCur(cur - 1)}>← Назад</button>
          {cur < questions.length - 1
            ? <button className="btn" onClick={() => setCur(cur + 1)}>Дальше →</button>
            : <button className="btn green" disabled={pending} onClick={send}>{pending ? 'Проверяем…' : 'Завершить тест ✓'}</button>}
        </div>
        {error && <div className="alert err" style={{ marginTop: 16 }}>{error}</div>}
      </div>
      <div className="card" style={{ position: 'sticky', top: 20 }}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>Вопросы</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {questions.map((_, i) => {
            const done = answers[i] !== null && answers[i] !== '';
            return <button key={i} type="button" className={'qnum' + (i === cur ? ' cur' : done ? ' done' : '')} onClick={() => setCur(i)}>{i + 1}</button>;
          })}
        </div>
        <button className="btn green block" style={{ marginTop: 18 }} disabled={pending} onClick={() => {
          if (answered < questions.length && !confirm(`Вы ответили на ${answered} из ${questions.length}. Завершить тест?`)) return;
          send();
        }}>{pending ? 'Проверяем…' : 'Завершить тест'}</button>
      </div>
    </div>
  );
}
