'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { startTest, submitTest } from '@/app/actions';
import MathText from './MathText';
import FlagButton, { type FlagState } from './FlagButton';
import QuestionBody from './QuestionBody';
import { LETTERS, fmtGiven, qPoints, type PublicQ } from '@/lib/tests';

type D = { ok: boolean; given: string | null; right: string; pts?: number; max?: number };
type Result = { score: number; max: number; details: D[] };

const isAnswered = (q: PublicQ, a: string | null) => {
  if (a == null || a === '') return false;
  if (q.type === 'match') return a.split(',').every((x) => x !== '');
  return true;
};

const fmtLeft = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
};

export default function TestRunner({ id, title, questions, backHref, backLabel, once = false, timeLimit = null, startedAt = null, serverNow, flags = {} }: {
  id: string; title: string; questions: PublicQ[]; backHref: string; backLabel: string; once?: boolean;
  timeLimit?: number | null; startedAt?: string | null; serverNow?: string; flags?: Record<number, FlagState>;
}) {
  const key = 'test-answers:' + id;
  // разница часов телефона и сервера, чтобы таймер был точным
  const [offset, setOffset] = useState(() => (serverNow ? new Date(serverNow).getTime() - Date.now() : 0));
  const [started, setStarted] = useState<string | null>(startedAt);
  const [now, setNow] = useState(() => Date.now());
  const autoSent = useRef(false);
  const [starting, startStart] = useTransition();
  const [answers, setAnswers] = useState<(string | null)[]>(() => questions.map(() => null));
  const [cur, setCur] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const strip = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  // Ответы сохраняются в телефоне: случайно закрыли страницу — ничего не потерялось
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (Array.isArray(s) && s.length === questions.length) setAnswers(s); } catch {}
  }, [key, questions.length]);
  useEffect(() => { if (!result) try { localStorage.setItem(key, JSON.stringify(answers)); } catch {} }, [answers, key, result]);
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('.qnum.cur')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [cur]);

  const set = (i: number, v: string | null) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
  const answered = questions.filter((q, i) => isAnswered(q, answers[i])).length;
  const go = (i: number) => { setCur(i); top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  const send = () => start(async () => {
    const r = await submitTest(id, answers);
    if ('error' in r) { setError('Не удалось отправить: ' + r.error); autoSent.current = false; }
    else { try { localStorage.removeItem(key); } catch {} setResult(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  // таймер: тикает раз в секунду, по нулю тест сдаётся сам
  const deadline = timeLimit && started ? new Date(started).getTime() + timeLimit * 60000 : null;
  const left = deadline ? deadline - (now + offset) : null;
  useEffect(() => {
    if (!deadline || result) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline, result]);
  useEffect(() => {
    if (left !== null && left <= 0 && !result && !pending && !autoSent.current) { autoSent.current = true; send(); }
  });
  const begin = () => startStart(async () => {
    const r = await startTest(id);
    if ('error' in r) { setError(r.error ?? 'Не удалось начать'); return; }
    setOffset(new Date(r.now).getTime() - Date.now()); setNow(Date.now()); setStarted(r.started_at);
    autoSent.current = false;
  });
  const finish = () => {
    const missed = questions.map((q, i) => (isAnswered(q, answers[i]) ? 0 : i + 1)).filter(Boolean);
    if (missed.length && !confirm(`Не отмечены задания: ${missed.join(', ')}.\nВы ответили на ${answered} из ${questions.length}. Всё равно завершить тест?`)) return;
    send();
  };

  if (result) {
    const p = result.max ? Math.round((result.score / result.max) * 100) : 0;
    const [emoji, msg] = p >= 90 ? ['🏆', 'Превосходно!'] : p >= 70 ? ['🎉', 'Отличный результат!'] : p >= 50 ? ['💪', 'Неплохо, но можно лучше'] : ['📚', 'Повтори тему и попробуй снова'];
    return (
      <div className="grid" style={{ gap: 16, maxWidth: 820 }}>
        <div className="card hero-card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <div style={{ fontSize: 56 }}>{emoji}</div>
          <h2 style={{ fontSize: 26, margin: '8px 0 4px' }}>{msg}</h2>
          <p style={{ opacity: .8, marginBottom: 18 }}>{title}</p>
          <div style={{ fontFamily: 'Manrope', fontSize: 54, fontWeight: 800, lineHeight: 1 }}>{result.score} <span style={{ fontSize: 24, opacity: .7 }}>из {result.max} баллов</span></div>
          <div className="bar" style={{ maxWidth: 320, margin: '18px auto 22px', background: 'rgba(255,255,255,.2)', height: 10 }}><span style={{ width: p + '%', background: '#fff' }} /></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!once && <button className="btn white" onClick={() => { setResult(null); setAnswers(questions.map(() => null)); setCur(0); setError(''); if (timeLimit) setStarted(null); }}>↻ Пройти ещё раз</button>}
            <Link className="btn" style={{ background: 'rgba(255,255,255,.15)' }} href={backHref}>{backLabel}</Link>
          </div>
        </div>
        <h3 style={{ fontSize: 20, marginTop: 8 }}>Разбор ответов</h3>
        {questions.map((q, i) => <Review key={i} n={i + 1} q={q} d={result.details[i]} testId={id} flag={flags[i] ?? null} />)}
      </div>
    );
  }

  if (timeLimit && !started) {
    return (
      <div className="card start-card">
        <div className="start-clock">⏱</div>
        <h2>На этот тест даётся {timeLimit} мин.</h2>
        <p className="muted">{questions.length} {questions.length % 10 === 1 && questions.length % 100 !== 11 ? 'задание' : [2, 3, 4].includes(questions.length % 10) && ![12, 13, 14].includes(questions.length % 100) ? 'задания' : 'заданий'}. Таймер запустится, когда вы нажмёте «Начать». Когда время закончится, тест сдастся автоматически — с теми ответами, которые вы успели отметить.</p>
        <ul className="start-rules">
          <li>Отвечать можно в любом порядке, ответы сохраняются сами.</li>
          <li>Если закроете страницу, таймер не остановится.</li>
        </ul>
        <button className="btn green" style={{ padding: '14px 30px', fontSize: 16 }} disabled={starting} onClick={begin}>{starting ? 'Запускаем…' : 'Начать тест'}</button>
        {error && <div className="alert err" style={{ marginTop: 16 }}>{error}</div>}
      </div>
    );
  }

  const timer = left !== null && (
    <span className={'timer' + (left <= 5 * 60000 ? ' low' : '')} title="Осталось времени">⏱ {fmtLeft(left)}</span>
  );
  if (left !== null && left <= 0) {
    return (
      <div className="card start-card">
        <div className="start-clock">⏰</div>
        <h2>Время вышло</h2>
        <p className="muted">{pending ? 'Отправляем ваши ответы…' : 'Ответы отправляются автоматически.'}</p>
        {error && <><div className="alert err" style={{ marginTop: 16 }}>{error}</div><button className="btn" onClick={send} disabled={pending}>Отправить ещё раз</button></>}
      </div>
    );
  }

  const q = questions[cur];
  const last = cur === questions.length - 1;
  return (
    <div className={'runner' + (once ? ' mock' : '')} ref={top}>
      <div className="runner-main">
        <div className="runner-head">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span className="chip">Задание {cur + 1} из {questions.length}{qPoints(q) > 1 ? ` · ${qPoints(q)} балла` : ''}</span>
            {timer || <span className="muted small">Отвечено: <b>{answered}</b>/{questions.length}</span>}
          </div>
          <div className="bar" style={{ height: 6, marginTop: 10 }}><span style={{ width: (answered / questions.length) * 100 + '%' }} /></div>
          {once && <div className="qlegend sm"><span><i className="done" />Отмечено · {answered}</span><span><i className="empty" />Не отмечено · {questions.length - answered}</span></div>}
          <div className="qstrip" ref={strip}>
            {questions.map((qq, i) => (
              <button key={i} type="button" className={'qnum' + (isAnswered(qq, answers[i]) ? ' done' : ' empty') + (i === cur ? ' cur' : '')} onClick={() => go(i)}>{i + 1}</button>
            ))}
          </div>
        </div>

        <div className="card q-card">
          <QuestionBody q={q} />
          <Answer q={q} value={answers[cur]} onChange={(v) => set(cur, v)} onEnter={() => !last && go(cur + 1)} />
          {error && <div className="alert err" style={{ marginTop: 16 }}>{error}</div>}
        </div>

        <div className="runner-nav">
          <button className="btn ghost" disabled={cur === 0} onClick={() => go(cur - 1)}>←<span className="hide-xs"> Назад</span></button>
          {last
            ? <button className="btn green" style={{ flex: 1 }} disabled={pending} onClick={finish}>{pending ? 'Проверяем…' : 'Завершить тест ✓'}</button>
            : <button className="btn" style={{ flex: 1 }} onClick={() => go(cur + 1)}>Дальше →</button>}
        </div>
      </div>

      <aside className="card runner-side">
        {timer && <div style={{ marginBottom: 14 }}>{timer}<span className="muted small" style={{ marginLeft: 8 }}>Отвечено: {answered}/{questions.length}</span></div>}
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>Задания</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {questions.map((qq, i) => (
            <button key={i} type="button" className={'qnum' + (isAnswered(qq, answers[i]) ? ' done' : ' empty') + (i === cur ? ' cur' : '')} onClick={() => go(i)}>{i + 1}</button>
          ))}
        </div>
        {once && <div className="qlegend"><span><i className="done" />Отмечено · {answered}</span><span><i className="empty" />Не отмечено · {questions.length - answered}</span></div>}
        <button className="btn green block" style={{ marginTop: 18 }} disabled={pending} onClick={finish}>{pending ? 'Проверяем…' : 'Завершить тест'}</button>
        <p className="muted small" style={{ marginTop: 10 }}>Ответы сохраняются автоматически — можно вернуться к любому заданию.</p>
      </aside>
    </div>
  );
}

export function Answer({ q, value, onChange, onEnter }: { q: PublicQ; value: string | null; onChange: (v: string | null) => void; onEnter: () => void }) {
  if (q.type === 'input') {
    return <input className="input" style={{ fontSize: 18, padding: 16 }} placeholder="Введите ответ" inputMode="decimal" value={value ?? ''} onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') onEnter(); }} />;
  }
  if (q.type === 'multi') {
    const sel = (value ?? '').split(',').filter(Boolean).map(Number);
    const toggle = (j: number) => {
      const next = sel.includes(j) ? sel.filter((x) => x !== j) : sel.length >= 3 ? sel : [...sel, j];
      onChange(next.length ? next.sort((a, b) => a - b).join(',') : null);
    };
    return (
      <div className="grid" style={{ gap: 10 }}>
        <div className="hint">Один или несколько правильных ответов — выберите <b>не более трёх</b>. Выбрано: {sel.length}/3</div>
        {q.options.map((o, j) => (
          <button key={j} type="button" className={'option multi' + (sel.includes(j) ? ' on' : '')} onClick={() => toggle(j)} disabled={!sel.includes(j) && sel.length >= 3}>
            <span className="letter">{sel.includes(j) ? '✓' : LETTERS[j]}</span><MathText text={o} />
          </button>
        ))}
      </div>
    );
  }
  if (q.type === 'match') {
    const rows = q.rows ?? [];
    const parts = (value ?? rows.map(() => '').join(',')).split(',');
    const pick = (k: number, j: number) => { const p = rows.map((_, r) => parts[r] ?? ''); p[k] = p[k] === String(j) ? '' : String(j); onChange(p.some(Boolean) ? p.join(',') : null); };
    return (
      <div className="grid" style={{ gap: 14 }}>
        <div className="hint">Установите соответствие: для каждой строки выберите ответ</div>
        {rows.map((r, k) => (
          <div key={k} className="match-row">
            <div className="match-q"><span className="letter">{LETTERS[k]}</span><MathText text={r} /></div>
            <div className="match-opts">
              {q.options.map((o, j) => (
                <button key={j} type="button" className={'pill' + (parts[k] === String(j) ? ' on' : '')} onClick={() => pick(k, j)}><MathText text={o} /></button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid" style={{ gap: 10 }}>
      {q.options.map((o, j) => (
        <button key={j} type="button" className={'option' + (value === String(j) ? ' on' : '')} onClick={() => onChange(String(j))}>
          <span className="letter">{LETTERS[j]}</span><MathText text={o} />
        </button>
      ))}
    </div>
  );
}

export function Review({ n, q, d, testId, flag = null }: { n: number; q: PublicQ; d?: D; testId?: string; flag?: FlagState }) {
  const max = d?.max ?? qPoints(q), pts = d?.pts ?? (d?.ok ? max : 0);
  const cls = d?.ok ? 'green' : pts > 0 ? 'orange' : 'red';
  return (
    <div className="card review" style={{ borderLeft: `5px solid var(--${cls === 'orange' ? 'orange' : cls})` }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <span className="chip">№{n}</span>
        <span className={'chip ' + cls}>{d?.ok ? '✓ Верно' : pts > 0 ? 'Частично' : '✗ Ошибка'}{max > 1 ? ` · ${pts} из ${max} б.` : ''}</span>
      </div>
      <QuestionBody q={q} big={false} ctxOpen={false} />
      {!d?.ok && (
        <div className="review-ans">
          <div>Ваш ответ: <MathText className="muted" text={fmtGiven(q, d?.given)} /></div>
          <div>Правильный ответ: <MathText className="right" text={d?.right ?? ''} /></div>
        </div>
      )}
      {testId && <FlagButton testId={testId} idx={n - 1} initial={flag} />}
    </div>
  );
}
