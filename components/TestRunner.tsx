'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { startTest, submitTest } from '@/app/actions';
import MathText from './MathText';
import FlagButton, { type FlagState } from './FlagButton';
import QuestionBody from './QuestionBody';
import { LETTERS, fmtGiven, qPoints, type PublicQ } from '@/lib/tests';
import { tr, errL, type Lang } from '@/lib/i18n';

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

export default function TestRunner({ id, title, questions, backHref, backLabel, once = false, timeLimit = null, startedAt = null, serverNow, flags = {}, lang = 'ru', confirmed = false }: {
  id: string; title: string; questions: PublicQ[]; backHref: string; backLabel: string; once?: boolean; confirmed?: boolean;
  timeLimit?: number | null; startedAt?: string | null; serverNow?: string; flags?: Record<number, FlagState>; lang?: Lang;
}) {
  const t = tr(lang);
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
  // «Начать тест?» — для тестов без таймера (с таймером спрашивает экран запуска)
  // confirmed — ученик уже ответил «Да, начать» в окне на кнопке «Начать тест»
  const [ready, setReady] = useState(confirmed);
  useEffect(() => {
    if (confirmed) try { window.history.replaceState(null, '', window.location.pathname); } catch {}
  }, [confirmed]);
  // окно завершения: пример «сумма цифр», без правильного ответа тест не сдаётся
  const [gate, setGate] = useState<{ num: number; val: string; wrong: boolean } | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  // Ответы сохраняются в телефоне: случайно закрыли страницу — ничего не потерялось
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (Array.isArray(s) && s.length === questions.length) { setAnswers(s); if (s.some((x) => x !== null)) setReady(true); } } catch {}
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
    if ('error' in r) { setError(t('Не удалось отправить: ' + r.error, 'Жіберу мүмкін болмады: ' + errL(lang, r.error))); autoSent.current = false; }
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
    if ('error' in r) { setError(lang === 'kk' ? errL(lang, r.error ?? '') : r.error ?? 'Не удалось начать'); return; }
    setOffset(new Date(r.now).getTime() - Date.now()); setNow(Date.now()); setStarted(r.started_at);
    autoSent.current = false;
  });
  const newNum = () => 100 + Math.floor(Math.random() * 900);
  const finish = () => setGate({ num: newNum(), val: '', wrong: false });
  const digitSum = (n: number) => String(n).split('').reduce((a, d) => a + Number(d), 0);
  const confirmGate = () => {
    if (!gate) return;
    if (Number(gate.val.trim()) === digitSum(gate.num)) { setGate(null); send(); }
    else setGate({ num: newNum(), val: '', wrong: true });
  };
  const missed = questions.map((q, i) => (isAnswered(q, answers[i]) ? 0 : i + 1)).filter(Boolean);

  if (result) {
    const p = result.max ? Math.round((result.score / result.max) * 100) : 0;
    const [emoji, msg] = p >= 90 ? ['🏆', t('Превосходно!', 'Керемет!')] : p >= 70 ? ['🎉', t('Отличный результат!', 'Өте жақсы нәтиже!')] : p >= 50 ? ['💪', t('Неплохо, но можно лучше', 'Жаман емес, бірақ одан да жақсы болады')] : ['📚', t('Повтори тему и попробуй снова', 'Тақырыпты қайталап, қайта байқап көр')];
    return (
      <div className="grid" style={{ gap: 16, maxWidth: 820 }}>
        <div className="card hero-card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <div style={{ fontSize: 56 }}>{emoji}</div>
          <h2 style={{ fontSize: 26, margin: '8px 0 4px' }}>{msg}</h2>
          <p style={{ opacity: .8, marginBottom: 18 }}>{title}</p>
          <div style={{ fontFamily: 'Manrope', fontSize: 54, fontWeight: 800, lineHeight: 1 }}>{result.score} <span style={{ fontSize: 24, opacity: .7 }}>{t(`из ${result.max} баллов`, `/ ${result.max} балл`)}</span></div>
          <div className="bar" style={{ maxWidth: 320, margin: '18px auto 22px', background: 'rgba(255,255,255,.2)', height: 10 }}><span style={{ width: p + '%', background: '#fff' }} /></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!once && <button className="btn white" onClick={() => { setResult(null); setAnswers(questions.map(() => null)); setCur(0); setError(''); if (timeLimit) setStarted(null); }}>↻ {t('Пройти ещё раз', 'Қайта тапсыру')}</button>}
            <Link className="btn" style={{ background: 'rgba(255,255,255,.15)' }} href={backHref}>{backLabel}</Link>
          </div>
          {once && <p style={{ opacity: .85, marginTop: 16, fontSize: 14 }}>{t('Тест сдаётся один раз. Хотите пересдать — ', 'Тест бір рет тапсырылады. Қайта тапсырғың келсе — ')}<a href={`/test/${id}`} style={{ color: '#fff', textDecoration: 'underline' }}>{t('отправьте заявку учителю', 'мұғалімге өтінім жібер')}</a>.</p>}
        </div>
        <h3 style={{ fontSize: 20, marginTop: 8 }}>{t('Разбор ответов', 'Жауаптарды талдау')}</h3>
        {questions.map((q, i) => <Review key={i} n={i + 1} q={q} d={result.details[i]} testId={id} flag={flags[i] ?? null} lang={lang} />)}
      </div>
    );
  }

  if (timeLimit && !started) {
    return (
      <div className="card start-card">
        <div className="start-clock">⏱</div>
        <h2>{t(`На этот тест даётся ${timeLimit} мин.`, `Бұл тестке ${timeLimit} минут беріледі.`)}</h2>
        <p style={{ fontWeight: 700, marginBottom: 8 }}>{t('Вы точно готовы начать тест?', 'Тестті бастауға дайынсың ба?')}</p>
        <p className="muted">{lang === 'kk' ? `${questions.length} тапсырма. «Тестті бастау» батырмасын басқанда таймер қосылады. Уақыт біткенде тест үлгерген жауаптарыңмен өзі тапсырылады.` : <>{questions.length} {questions.length % 10 === 1 && questions.length % 100 !== 11 ? 'задание' : [2, 3, 4].includes(questions.length % 10) && ![12, 13, 14].includes(questions.length % 100) ? 'задания' : 'заданий'}. Таймер запустится, когда вы нажмёте «Начать». Когда время закончится, тест сдастся автоматически — с теми ответами, которые вы успели отметить.</>}</p>
        <ul className="start-rules">
          <li>{t('Отвечать можно в любом порядке, ответы сохраняются сами.', 'Кез келген ретпен жауап беруге болады, жауаптар өзі сақталады.')}</li>
          <li>{t('Если закроете страницу, таймер не остановится.', 'Бетті жапсаң да, таймер тоқтамайды.')}</li>
        </ul>
        <button className="btn green" style={{ padding: '14px 30px', fontSize: 16 }} disabled={starting} onClick={begin}>{starting ? t('Запускаем…', 'Қосылуда…') : t('Да, начать тест', 'Иә, тестті бастау')}</button>
        <div style={{ marginTop: 12 }}><Link className="btn ghost" href={backHref}>{t('Нет, позже', 'Жоқ, кейінірек')}</Link></div>
        {error && <div className="alert err" style={{ marginTop: 16 }}>{error}</div>}
      </div>
    );
  }

  if (!timeLimit && !ready) {
    return (
      <div className="card start-card">
        <div className="start-clock">📝</div>
        <h2>{t('Начать тест?', 'Тестті бастайсың ба?')}</h2>
        <p className="muted">{t(`${title} · заданий: ${questions.length}`, `${title} · тапсырма саны: ${questions.length}`)}</p>
        <ul className="start-rules">
          <li>{t('Отвечать можно в любом порядке, ответы сохраняются сами.', 'Кез келген ретпен жауап беруге болады, жауаптар өзі сақталады.')}</li>
          <li>{t('Чтобы завершить тест, нужно будет решить маленький пример.', 'Тестті аяқтау үшін кішкентай мысал шешу керек болады.')}</li>
        </ul>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn green" style={{ padding: '14px 30px', fontSize: 16 }} onClick={() => setReady(true)}>{t('Да, начать', 'Иә, бастау')}</button>
          <Link className="btn ghost" style={{ padding: '14px 24px', fontSize: 16 }} href={backHref}>{t('Нет, позже', 'Жоқ, кейінірек')}</Link>
        </div>
      </div>
    );
  }

  const timer = left !== null && (
    <span className={'timer' + (left <= 5 * 60000 ? ' low' : '')} title={t('Осталось времени', 'Қалған уақыт')}>⏱ {fmtLeft(left)}</span>
  );
  if (left !== null && left <= 0) {
    return (
      <div className="card start-card">
        <div className="start-clock">⏰</div>
        <h2>{t('Время вышло', 'Уақыт бітті')}</h2>
        <p className="muted">{pending ? t('Отправляем ваши ответы…', 'Жауаптарың жіберілуде…') : t('Ответы отправляются автоматически.', 'Жауаптар автоматты түрде жіберіледі.')}</p>
        {error && <><div className="alert err" style={{ marginTop: 16 }}>{error}</div><button className="btn" onClick={send} disabled={pending}>{t('Отправить ещё раз', 'Қайта жіберу')}</button></>}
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
            <span className="chip">{t('Задание', 'Тапсырма')} {cur + 1} {t('из', '/')} {questions.length}{qPoints(q) > 1 ? ` · ${qPoints(q)} ${t('балла', 'балл')}` : ''}</span>
            {timer || <span className="muted small">{t('Отвечено', 'Жауап берілді')}: <b>{answered}</b>/{questions.length}</span>}
          </div>
          <div className="bar" style={{ height: 6, marginTop: 10 }}><span style={{ width: (answered / questions.length) * 100 + '%' }} /></div>
          {once && <div className="qlegend sm"><span><i className="done" />{t('Отмечено', 'Белгіленді')} · {answered}</span><span><i className="empty" />{t('Не отмечено', 'Белгіленбеді')} · {questions.length - answered}</span></div>}
          <div className="qstrip" ref={strip}>
            {questions.map((qq, i) => (
              <button key={i} type="button" className={'qnum' + (isAnswered(qq, answers[i]) ? ' done' : ' empty') + (i === cur ? ' cur' : '')} onClick={() => go(i)}>{i + 1}</button>
            ))}
          </div>
        </div>

        <div className="card q-card">
          <QuestionBody q={q} lang={lang} />
          <Answer key={cur} q={q} value={answers[cur]} onChange={(v) => set(cur, v)} onEnter={() => !last && go(cur + 1)} lang={lang} />
          {error && <div className="alert err" style={{ marginTop: 16 }}>{error}</div>}
        </div>

        <div className="runner-nav">
          <button className="btn ghost" disabled={cur === 0} onClick={() => go(cur - 1)}>←<span className="hide-xs"> {t('Назад', 'Артқа')}</span></button>
          {last
            ? <button className="btn green" style={{ flex: 1 }} disabled={pending} onClick={finish}>{pending ? t('Проверяем…', 'Тексерілуде…') : t('Завершить тест ✓', 'Тестті аяқтау ✓')}</button>
            : <button className="btn" style={{ flex: 1 }} onClick={() => go(cur + 1)}>{t('Дальше →', 'Келесі →')}</button>}
        </div>
      </div>

      {gate && (
        <div className="gate-bg" onClick={() => setGate(null)}>
          <div className="card gate" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{t('Завершить тест?', 'Тестті аяқтайсың ба?')}</h3>
            {missed.length > 0
              ? <div className="alert err" style={{ margin: '10px 0' }}>{t(`Не отмечены задания: ${missed.join(', ')}. Отвечено ${answered} из ${questions.length}.`, `Жауап берілмеген тапсырмалар: ${missed.join(', ')}. Жауап берілгені: ${answered} / ${questions.length}.`)}</div>
              : <p className="muted" style={{ margin: '8px 0' }}>{t('Все задания отмечены. После завершения ответы изменить нельзя.', 'Барлық тапсырмаға жауап берілді. Аяқтаған соң жауаптарды өзгерту мүмкін емес.')}</p>}
            <p style={{ marginTop: 8 }}>{t('Чтобы подтвердить, найдите сумму цифр числа', 'Растау үшін санның цифрларының қосындысын тап')}:</p>
            <div className="gate-num">{gate.num}</div>
            <input className="input" style={{ fontSize: 20, textAlign: 'center' }} inputMode="numeric" autoFocus placeholder={t('Сумма цифр', 'Цифрлар қосындысы')} value={gate.val}
              onChange={(e) => setGate({ ...gate, val: e.target.value.replace(/[^0-9]/g, '') })} onKeyDown={(e) => { if (e.key === 'Enter') confirmGate(); }} />
            {gate.wrong && <div className="small" style={{ color: 'var(--red)', marginTop: 8 }}>{t('Неверно. Вот новое число — попробуйте ещё раз.', 'Қате. Міне, жаңа сан — қайта байқап көр.')}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
              <button className="btn ghost" style={{ flex: '1 1 120px' }} onClick={() => setGate(null)}>{t('Нет, вернуться', 'Жоқ, қайту')}</button>
              <button className="btn green" style={{ flex: '1 1 160px' }} disabled={!gate.val || pending} onClick={confirmGate}>{t('Да, завершить', 'Иә, аяқтау')}</button>
            </div>
          </div>
        </div>
      )}

      <aside className="card runner-side">
        {timer && <div style={{ marginBottom: 14 }}>{timer}<span className="muted small" style={{ marginLeft: 8 }}>{t('Отвечено', 'Жауап берілді')}: {answered}/{questions.length}</span></div>}
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>{t('Задания', 'Тапсырмалар')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {questions.map((qq, i) => (
            <button key={i} type="button" className={'qnum' + (isAnswered(qq, answers[i]) ? ' done' : ' empty') + (i === cur ? ' cur' : '')} onClick={() => go(i)}>{i + 1}</button>
          ))}
        </div>
        {once && <div className="qlegend"><span><i className="done" />{t('Отмечено', 'Белгіленді')} · {answered}</span><span><i className="empty" />{t('Не отмечено', 'Белгіленбеді')} · {questions.length - answered}</span></div>}
        <button className="btn green block" style={{ marginTop: 18 }} disabled={pending} onClick={finish}>{pending ? t('Проверяем…', 'Тексерілуде…') : t('Завершить тест', 'Тестті аяқтау')}</button>
        <p className="muted small" style={{ marginTop: 10 }}>{t('Ответы сохраняются автоматически — можно вернуться к любому заданию.', 'Жауаптар автоматты түрде сақталады — кез келген тапсырмаға қайта оралуға болады.')}</p>
      </aside>
    </div>
  );
}

export function Answer({ q, value, onChange, onEnter, lang = 'ru' }: { q: PublicQ; value: string | null; onChange: (v: string | null) => void; onEnter: () => void; lang?: Lang }) {
  const t = tr(lang);
  if (q.type === 'input') {
    return <input className="input" style={{ fontSize: 18, padding: 16 }} placeholder={t('Введите ответ', 'Жауабыңды жаз')} inputMode="decimal" value={value ?? ''} onChange={(e) => onChange(e.target.value)}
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
        <div className="hint">{lang === 'kk' ? <>Бір немесе бірнеше дұрыс жауап — <b>үшеуден көп емес</b> таңда. Таңдалды: {sel.length}/3</> : <>Один или несколько правильных ответов — выберите <b>не более трёх</b>. Выбрано: {sel.length}/3</>}</div>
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
        <div className="hint">{t('Установите соответствие: для каждой строки выберите ответ', 'Сәйкестікті тап: әр жолға жауап таңда')}</div>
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

export function Review({ n, q, d, testId, flag = null, lang = 'ru' }: { n: number; q: PublicQ; d?: D; testId?: string; flag?: FlagState; lang?: Lang }) {
  const t = tr(lang);
  const max = d?.max ?? qPoints(q), pts = d?.pts ?? (d?.ok ? max : 0);
  const cls = d?.ok ? 'green' : pts > 0 ? 'orange' : 'red';
  return (
    <div className="card review" style={{ borderLeft: `5px solid var(--${cls === 'orange' ? 'orange' : cls})` }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <span className="chip">№{n}</span>
        <span className={'chip ' + cls}>{d?.ok ? t('✓ Верно', '✓ Дұрыс') : pts > 0 ? t('Частично', 'Жартылай') : t('✗ Ошибка', '✗ Қате')}{max > 1 ? ` · ${pts} ${t('из', '/')} ${max} б.` : ''}</span>
      </div>
      <QuestionBody q={q} big={false} ctxOpen={false} lang={lang} />
      {!d?.ok && (
        <div className="review-ans">
          <div>{t('Ваш ответ', 'Сенің жауабың')}: <MathText className="muted" text={fmtGiven(q, d?.given, lang)} /></div>
          <div>{t('Правильный ответ', 'Дұрыс жауап')}: <MathText className="right" text={d?.right ?? ''} /></div>
        </div>
      )}
      {testId && <FlagButton testId={testId} idx={n - 1} initial={flag} lang={lang} />}
    </div>
  );
}
