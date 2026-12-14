import Link from 'next/link';
import { requireTeacher } from '@/lib/auth';
import { getFeed, seenAt } from '@/lib/feed';
import Shell from '@/components/Shell';
import { EnableNotifications, MarkSeen } from '@/components/TeacherPulse';

const TZ = 'Asia/Almaty';
const day = (iso: string) => new Date(iso).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', weekday: 'long' });
const time = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const color = (p: number) => (p >= 80 ? 'green' : p >= 50 ? 'orange' : 'red');

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const seen = await seenAt(profile);
  const all = await getFeed(supabase, profile.id, { limit: 300 });
  const groups = [...new Set(all.map((i) => i.group).filter(Boolean))].sort();
  const items = sp.g ? all.filter((i) => i.group === sp.g) : all;
  const fresh = items.filter((i) => i.created_at > seen).length;
  const days: [string, typeof items][] = [];
  for (const i of items) {
    const d = day(i.created_at);
    if (!days.length || days[days.length - 1][0] !== d) days.push([d, []]);
    days[days.length - 1][1].push(i);
  }
  return (
    <Shell profile={profile} active="/teacher/feed">
      <MarkSeen />
      <div className="head" style={{ alignItems: 'center' }}>
        <div><h1>Сдачи тестов</h1><p className="muted">{fresh ? <>Новых с прошлого просмотра: <b style={{ color: '#C2410C' }}>{fresh}</b> (выделены жёлтым)</> : 'Новых сдач нет'} · последние {items.length}</p></div>
        <EnableNotifications />
      </div>
      {groups.length > 0 && (
        <div className="group-filter">
          <span className="muted small">Группа:</span>
          <Link href="/teacher/feed" className={!sp.g ? 'on' : ''}>Все</Link>
          {groups.map((g) => <Link key={g} href={'/teacher/feed?g=' + encodeURIComponent(g)} className={sp.g === g ? 'on' : ''}>{g}</Link>)}
        </div>
      )}
      <section className="card">
        {items.length === 0 ? <p className="muted" style={{ padding: '24px 0' }}>Пока никто не сдавал тесты.</p> : days.map(([d, list]) => (
          <div key={d}>
            <p className="feed-day">{d}</p>
            {list.map((i) => (
              <div key={i.id} className={'feed-row' + (i.created_at > seen ? ' new' : '')}>
                <span className="muted small" style={{ width: 44, flex: 'none' }}>{time(i.created_at)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <Link href={`/teacher/student/${i.user_id}`} style={{ fontWeight: 700 }}>{i.name}</Link>
                  {i.group && <span className="muted small"> · {i.group}</span>}
                  <span className="small" style={{ display: 'block' }}>
                    {i.test_id ? <Link href={`/teacher/tests/results/${i.test_id}`} style={{ color: 'var(--accent-ink)' }}>{i.title}</Link> : i.title}
                  </span>
                </span>
                <span className="muted small" style={{ flex: 'none' }}>{i.score}/{i.max}</span>
                <span className={'chip ' + color(i.pct)} style={{ flex: 'none', minWidth: 52, justifyContent: 'center' }}>{i.pct}%</span>
              </div>
            ))}
          </div>
        ))}
      </section>
    </Shell>
  );
}
