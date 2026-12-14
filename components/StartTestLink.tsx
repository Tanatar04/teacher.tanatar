'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tr, type Lang } from '@/lib/i18n';

/** Кнопка «Начать тест»: сначала окно «Вы точно хотите начать?», потом переход к тесту. */
export default function StartTestLink({ href, title, count, lang = 'ru', className, style, children }: {
  href: string; title: string; count?: number; lang?: Lang; className?: string; style?: React.CSSProperties; children: React.ReactNode;
}) {
  const t = tr(lang);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [going, setGoing] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const go = () => { setGoing(true); router.push(href + (href.includes('?') ? '&' : '?') + 'go=1'); };

  return (
    <>
      <a href={href} className={className} style={style} onClick={(e) => { e.preventDefault(); setOpen(true); }}>{children}</a>
      {open && (
        <div className="gate-bg" onClick={() => setOpen(false)}>
          <div className="card gate" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 40 }}>📝</div>
            <h3 style={{ margin: '6px 0 6px' }}>{t('Вы точно хотите начать тест?', 'Тестті бастауға сенімдісің бе?')}</h3>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>{title}</p>
            {count ? <p className="muted small" style={{ marginBottom: 10 }}>{t(`Заданий: ${count}`, `Тапсырма саны: ${count}`)}</p> : null}
            <p className="muted small" style={{ marginBottom: 16 }}>{t('Тест сдаётся один раз. Начинайте, только когда готовы.', 'Тест бір рет қана тапсырылады. Дайын болғанда ғана баста.')}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn green" style={{ flex: '1 1 150px' }} disabled={going} autoFocus onClick={go}>{going ? t('Открываем…', 'Ашылуда…') : t('Да, начать', 'Иә, бастау')}</button>
              <button className="btn ghost" style={{ flex: '1 1 110px' }} onClick={() => setOpen(false)}>{t('Отмена', 'Болдырмау')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
