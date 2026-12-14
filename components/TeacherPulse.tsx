'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { markResultsSeen, pollResults } from '@/app/actions';

type Item = { id: string; name: string; group: string; title: string; pct: number; score: number; max: number; created_at: string };

/** Пока у учителя открыт сайт: раз в 30 секунд проверяет новые сдачи тестов, показывает всплывашку и системное уведомление. */
export default function TeacherPulse() {
  const router = useRouter();
  const since = useRef(new Date().toISOString());
  const seen = useRef(new Set<string>());
  const [toasts, setToasts] = useState<Item[]>([]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (stop || document.hidden && !('Notification' in window && Notification.permission === 'granted')) return;
      try {
        const items = (await pollResults(since.current)).filter((i) => !seen.current.has(i.id));
        if (!items.length) return;
        items.forEach((i) => seen.current.add(i.id));
        since.current = items.reduce((m, i) => (i.created_at > m ? i.created_at : m), since.current);
        setToasts((t) => [...items.reverse(), ...t].slice(0, 4));
        if ('Notification' in window && Notification.permission === 'granted') {
          for (const i of items.slice(0, 3)) {
            const n = new Notification(`${i.name} сдал(а) тест`, { body: `${i.title} — ${i.pct}% (${i.score}/${i.max})`, icon: '/icon.png', tag: 'res-' + i.id });
            n.onclick = () => { window.focus(); router.push('/teacher/feed'); };
          }
        }
        router.refresh(); // обновить красный счётчик в меню
      } catch { /* нет сети — попробуем в следующий раз */ }
    };
    const id = setInterval(tick, 30000);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { stop = true; clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [router]);

  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => setToasts((t) => t.slice(0, -1)), 12000);
    return () => clearTimeout(id);
  }, [toasts]);

  if (!toasts.length) return null;
  return (
    <div className="pulse-toasts" role="status">
      {toasts.map((i) => (
        <a key={i.id} href="/teacher/feed" className="pulse-toast" onClick={() => setToasts((t) => t.filter((x) => x.id !== i.id))}>
          <span className={'chip ' + (i.pct >= 80 ? 'green' : i.pct >= 50 ? 'orange' : 'red')}>{i.pct}%</span>
          <span style={{ minWidth: 0 }}><b>{i.name}</b>{i.group ? <span className="muted small"> · {i.group}</span> : null}<span className="muted small" style={{ display: 'block' }}>сдал(а): {i.title}</span></span>
        </a>
      ))}
    </div>
  );
}

/** Кнопка «Включить уведомления на этом устройстве». */
export function EnableNotifications() {
  const [st, setSt] = useState<string>('');
  useEffect(() => { setSt('Notification' in window ? Notification.permission : 'unsupported'); }, []);
  if (!st) return null;
  if (st === 'unsupported') return <p className="muted small">Этот браузер не поддерживает уведомления. Счётчик в меню и всплывающие сообщения всё равно работают.</p>;
  if (st === 'granted') return <p className="small" style={{ color: 'var(--green-ink)' }}>🔔 Уведомления на этом устройстве включены</p>;
  if (st === 'denied') return <p className="muted small">Уведомления запрещены в настройках браузера для этого сайта. Разрешите их там, чтобы получать оповещения.</p>;
  return <button className="btn white outline" onClick={async () => setSt(await Notification.requestPermission())}>🔔 Включить уведомления на этом устройстве</button>;
}

/** Отмечает сдачи просмотренными при открытии страницы. */
export function MarkSeen() {
  useEffect(() => { markResultsSeen().catch(() => {}); }, []);
  return null;
}
