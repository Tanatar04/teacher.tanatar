import type { Question } from './tests';

/**
 * Разбирает тест, вставленный текстом. Вопросы разделяются пустой строкой.
 *   Сколько будет 2+2?
 *   A) 3
 *   *B) 4        ← звёздочка = правильный ответ
 *   C) 5
 *
 *   Решите: x + 3 = 5
 *   Ответ: 2     ← вопрос с вводом ответа
 */
export function parseTestText(text: string): { questions: Question[]; errors: string[] } {
  const blocks = text.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const questions: Question[] = [];
  const errors: string[] = [];
  const OPT = /^(\*|\+)?\s*([A-ZА-Яa-zа-я]|\d{1,2})[).]\s+(.*?)\s*(\*|\+)?$/;
  blocks.forEach((block, bi) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const qText: string[] = [];
    const options: string[] = [];
    let correct = -1;
    let answer: string | null = null;
    for (const line of lines) {
      const ans = line.match(/^(ответ|жауап|answer)\s*[:：]\s*(.+)$/i);
      if (ans) { answer = ans[2].trim(); continue; }
      const m = options.length || qText.length ? line.match(OPT) : null;
      if (m && !(options.length === 0 && /^\d/.test(m[2]) && qText.length === 0)) {
        if (m[1] || m[4]) correct = options.length;
        options.push(m[3]);
      } else if (options.length === 0) {
        qText.push(line.replace(/^\d{1,3}[).]\s*/, qText.length ? '' : '').trim());
      } else {
        options[options.length - 1] += ' ' + line;
      }
    }
    const textQ = qText.join('\n').replace(/^\d{1,3}[).]\s*/, '');
    if (!textQ) { errors.push(`Блок ${bi + 1}: нет текста вопроса`); return; }
    if (answer !== null && options.length === 0) { questions.push({ type: 'input', text: textQ, answer }); return; }
    if (options.length < 2) { errors.push(`Вопрос ${bi + 1} («${textQ.slice(0, 30)}…»): нужно минимум 2 варианта или строка «Ответ: …»`); return; }
    if (correct < 0) {
      // правильный можно указать и строкой «Ответ: B»
      const letter = answer?.trim().toUpperCase();
      const idx = letter ? Math.max('ABCDEFGH'.indexOf(letter[0]), 'АБВГДЕЖЗ'.indexOf(letter[0]), /^\d$/.test(letter[0]) ? Number(letter[0]) - 1 : -1) : -1;
      if (idx >= 0 && idx < options.length) correct = idx;
      else { errors.push(`Вопрос ${bi + 1} («${textQ.slice(0, 30)}…»): отметьте правильный вариант звёздочкой *`); correct = 0; }
    }
    questions.push({ type: 'choice', text: textQ, options, correct });
  });
  return { questions, errors };
}
