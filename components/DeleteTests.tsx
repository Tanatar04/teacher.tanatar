'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteTests } from '@/app/actions';

/** Кнопка 🗑: удалить тест (или сразу несколько) после подтверждения. */
export default function DeleteTests({ ids, what, label, className }: { ids: string[]; what: string; label?: string; className?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const go = () => {
    const n = ids.length;
    const msg = n === 1
      ? `Удалить тест «${what}»?\n\nРезультаты учеников по нему тоже удалятся. Отменить нельзя.`
      : `Удалить ${what} — ${n} тестов?\n\nРезультаты учеников по ним тоже удалятся. Отменить нельзя.`;
    if (!confirm(msg)) return;
    start(async () => {
      const r = await deleteTests(ids);
      if (r.error) alert(r.error); else router.refresh();
    });
  };
  return label
    ? <button type="button" className={className ?? 'btn sm danger'} disabled={pending} onClick={go}>{pending ? 'Удаляю…' : label}</button>
    : <button type="button" className="icon-btn danger" title="Удалить тест" aria-label="Удалить тест" disabled={pending} onClick={go}>{pending ? '…' : '🗑'}</button>;
}
