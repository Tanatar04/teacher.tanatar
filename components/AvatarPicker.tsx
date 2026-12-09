'use client';

import { useRef, useState, useTransition } from 'react';
import { setAvatar, uploadAvatar } from '@/app/actions';
import Avatar, { PRESETS, emojiOf, isPhoto } from './Avatar';
import { tr, errL, type Lang } from '@/lib/i18n';

/** Сжимаем фото в браузере: квадрат 320×320, webp — быстро грузится даже на мобильном интернете. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight), S = 320;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, S, S);
    const webp = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.85));
    return webp && webp.type === 'image/webp' ? webp : await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

export default function AvatarPicker({ avatar, name, lang = 'ru' }: { avatar: string | null; name: string; lang?: Lang }) {
  const t = tr(lang);
  const [cur, setCur] = useState(avatar);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  const pick = (v: string | null) => start(async () => {
    setMsg(''); const prev = cur; setCur(v);
    const r = await setAvatar(v);
    if ('error' in r && r.error) { setCur(prev); setMsg(errL(lang, r.error)); }
  });
  const upload = (f: File) => start(async () => {
    setMsg('');
    if (!f.type.startsWith('image/')) { setMsg(t('Выберите картинку', 'Сурет таңда')); return; }
    try {
      const b = await shrink(f);
      const fd = new FormData(); fd.append('file', new File([b], 'a.' + (b.type === 'image/webp' ? 'webp' : 'jpg'), { type: b.type }));
      const r = await uploadAvatar(fd);
      if ('error' in r && r.error) setMsg(errL(lang, r.error)); else if ('url' in r && r.url) { setCur(r.url); setOpen(false); }
    } catch { setMsg(t('Не получилось открыть фото. Попробуйте другое.', 'Фотоны ашу мүмкін болмады. Басқасын байқап көр.')); }
  });

  return (
    <>
      <button type="button" className="pf-av" onClick={() => setOpen((o) => !o)} aria-label={t('Сменить аватар', 'Аватарды ауыстыру')}>
        <Avatar avatar={cur} name={name} size={112} ring />
        <span className="pf-cam">{pending ? '…' : '📷'}</span>
      </button>
      {open && (
        <div className="pf-pick">
          <p className="muted small">{t('Своё фото или персонаж', 'Өз фотоң немесе кейіпкер')}</p>
          <div className="pf-pick-grid">
            <button type="button" className="pf-up" disabled={pending} onClick={() => file.current?.click()} title={t('Загрузить фото', 'Фото жүктеу')}>📷<span>Фото</span></button>
            {PRESETS.map((e) => (
              <button type="button" key={e} className={'pf-opt' + (emojiOf(cur) === e ? ' on' : '')} disabled={pending} onClick={() => pick('emoji:' + e)}>
                <Avatar avatar={'emoji:' + e} size={44} />
              </button>
            ))}
          </div>
          {(isPhoto(cur) || emojiOf(cur)) && <button type="button" className="link small" style={{ border: 0, background: 'none', marginTop: 10, cursor: 'pointer', color: 'var(--muted)' }} disabled={pending} onClick={() => pick(null)}>{t('Убрать аватар', 'Аватарды алып тастау')}</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        </div>
      )}
      {msg && <div className="alert err" style={{ marginTop: 12, textAlign: 'left' }}>{msg}</div>}
    </>
  );
}
