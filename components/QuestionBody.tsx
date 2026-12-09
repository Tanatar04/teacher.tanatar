import MathText from './MathText';
import type { PublicQ } from '@/lib/tests';
import type { Lang } from '@/lib/i18n';

/** Условие задания: общий материал (если есть), текст с формулами и рисунок. */
export default function QuestionBody({ q, big = true, ctxOpen = true, lang = 'ru' }: { q: PublicQ; big?: boolean; ctxOpen?: boolean; lang?: Lang }) {
  const kk = lang === 'kk';
  return (
    <>
      {q.context && (
        <details className="q-ctx" open={ctxOpen}>
          <summary>📄 {kk ? 'Тапсырмаға қосымша материал' : 'Дополнительный материал к заданию'}{q.context.title ? `: «${q.context.title}»` : ''}</summary>
          <MathText as="div" text={q.context.text} style={{ marginTop: 10 }} />
          {q.context.figures?.map((f) => <img key={f} src={f} alt="" className="q-fig" />)}
        </details>
      )}
      <MathText as={big ? 'h2' : 'b'} className={big ? 'q-text' : 'q-text sm'} text={q.text} />
      {q.figure && <img src={q.figure} alt={kk ? 'Тапсырма суреті' : 'Рисунок к заданию'} className="q-fig" />}
    </>
  );
}
