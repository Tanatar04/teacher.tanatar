'use client';

import { useEffect, useState } from 'react';
import { tr, type Lang } from '@/lib/i18n';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Регистрирует сервис-воркер и предлагает установить сайт как приложение на телефон. */
export default function InstallApp({ lang = 'ru' }: { lang?: Lang }) {
  const t = tr(lang);
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [howto, setHowto] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    let hidden = false;
    try { hidden = Number(localStorage.getItem('install-hidden') ?? 0) > Date.now(); } catch {}
    if (standalone || hidden) return;
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
    if (isIos) { setIos(true); setShow(true); }
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIP); setShow(true); };
    window.addEventListener('beforeinstallprompt', on);
    const done = () => setShow(false);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done); };
  }, []);

  if (!show) return null;
  const close = () => { setShow(false); try { localStorage.setItem('install-hidden', String(Date.now() + 14 * 864e5)); } catch {} };
  const install = async () => {
    if (evt) { await evt.prompt(); const c = await evt.userChoice; if (c.outcome === 'accepted') setShow(false); setEvt(null); }
    else setHowto((h) => !h);
  };

  return (
    <div className="card install-card">
      <img src="/icons/icon-192.png" alt="" width={48} height={48} />
      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <b>{t('Установите приложение на телефон', 'Қосымшаны телефонға орнат')}</b>
        <p className="muted small">{t('Иконка на главном экране, открывается без браузера — удобно решать тесты.', 'Басты экранда белгіше пайда болады, браузерсіз ашылады — тест шешуге ыңғайлы.')}</p>
        {howto && ios && (lang === 'kk'
          ? <p className="small install-how">Safari төменгі жағындағы <b>«Бөлісу»</b> <span aria-hidden>⎋</span> батырмасын бас → <b>«Басты экранға»</b> → <b>«Қосу»</b>.</p>
          : <p className="small install-how">Нажмите <b>«Поделиться»</b> <span aria-hidden>⎋</span> внизу Safari → <b>«На экран Домой»</b> → <b>«Добавить»</b>.</p>)}
        {howto && !ios && (lang === 'kk'
          ? <p className="small install-how">Браузер мәзірін аш <b>⋮</b> → <b>«Қолданбаны орнату»</b> немесе <b>«Басты экранға қосу»</b>.</p>
          : <p className="small install-how">Откройте меню браузера <b>⋮</b> → <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</p>)}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button className="btn sm" onClick={install}>{evt ? t('Установить', 'Орнату') : t('Как установить', 'Қалай орнатамын')}</button>
        <button className="icon-btn" onClick={close} aria-label={t('Скрыть', 'Жасыру')} title={t('Скрыть', 'Жасыру')}>✕</button>
      </div>
    </div>
  );
}
