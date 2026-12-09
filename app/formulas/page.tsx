import katex from 'katex';
import { requireStudent } from '@/lib/auth';
import { ENT_SHEETS, G6_SHEETS_KK, texFix, type FSheet } from '@/lib/formulas';
import { mathHtml } from '@/components/MathText';
import Shell from '@/components/Shell';
import FormulaBrowser, { type FSheetH } from '@/components/FormulaBrowser';

const render = (sheets: FSheet[]): FSheetH[] => sheets.map((s) => ({
  ...s,
  groups: s.groups.map((g) => ({
    title: g.title,
    tip: g.tip ? mathHtml(texFix(g.tip)) : undefined,
    rows: g.rows.map(([label, f]) => ({
      label: label ? mathHtml(texFix(label)) : '',
      // «A,\qquad B» — две формулы: на телефоне ставим их друг под другом
      html: (f.includes('\\begin') ? [texFix(f)] : texFix(f).split(/[,;]\s*\\q?quad\s*/)).map((part) => katex.renderToString(part, { displayMode: true, throwOnError: false, strict: false })).join(''),
      text: (g.title + ' ' + label.replace(/\$[^$]*\$/g, '')).trim(),
    })),
  })),
}));
const ENT = render(ENT_SHEETS), G6 = render(G6_SHEETS_KK); // 6 класс — на казахском

export default async function Formulas({ searchParams }: { searchParams: Promise<{ s?: string; t?: string }> }) {
  const sp = await searchParams;
  const { profile } = await requireStudent();
  const g6 = profile.role === 'teacher' ? sp.t === 'g6' : profile.track === 'g6';
  const sheets = g6 ? G6 : ENT;
  return (
    <Shell profile={profile} active="/formulas">
      <div className="head">
        <div><h1>{g6 ? 'Формулалар' : 'Шпаргалки'}</h1><p className="muted">{g6 ? '6-сыныптың барлық негізгі ережелері мен формулалары' : 'Все формулы ЕНТ по разделам курса — как в учебнике'}</p></div>
        {profile.role === 'teacher' && (
          <div className="tabs" style={{ margin: 0 }}>
            <a href="/formulas?t=ent" className={!g6 ? 'on' : ''}>ЕНТ</a><a href="/formulas?t=g6" className={g6 ? 'on' : ''}>6 класс</a>
          </div>
        )}
      </div>
      <FormulaBrowser sheets={sheets} start={sp.s ?? sheets[0].num} lang={g6 ? 'kk' : 'ru'} />
    </Shell>
  );
}
