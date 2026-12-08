import MathText from './MathText';
import type { PublicQ } from '@/lib/tests';

/** Условие задания: общий материал (если есть), текст с формулами и рисунок. */
export default function QuestionBody({ q, big = true, ctxOpen = true }: { q: PublicQ; big?: boolean; ctxOpen?: boolean }) {
  return (
    <>
      {q.context && (
        <details className="q-ctx" open={ctxOpen}>
          <summary>📄 Дополнительный материал к заданию{q.context.title ? `: «${q.context.title}»` : ''}</summary>
          <MathText as="div" text={q.context.text} style={{ marginTop: 10 }} />
          {q.context.figures?.map((f) => <img key={f} src={f} alt="" className="q-fig" />)}
        </details>
      )}
      <MathText as={big ? 'h2' : 'b'} className={big ? 'q-text' : 'q-text sm'} text={q.text} />
      {q.figure && <img src={q.figure} alt="Рисунок к заданию" className="q-fig" />}
    </>
  );
}
