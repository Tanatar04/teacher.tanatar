import katex from 'katex';

/** Текст с формулами: всё между $…$ рисуется как в учебнике (KaTeX). */
export function mathHtml(text: string) {
  return text.split(/(\$[^$]+\$)/g).map((part) => {
    if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
      try { return katex.renderToString(part.slice(1, -1), { throwOnError: false, strict: false }); } catch { return part; }
    }
    return part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
  }).join('');
}

export default function MathText({ text, as: Tag = 'span', className, style }: { text: string; as?: 'span' | 'div' | 'h2' | 'b'; className?: string; style?: React.CSSProperties }) {
  return <Tag className={'math ' + (className ?? '')} style={style} dangerouslySetInnerHTML={{ __html: mathHtml(text ?? '') }} />;
}
