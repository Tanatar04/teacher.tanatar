import Link from 'next/link';
import { requireTeacher, type Profile } from '@/lib/auth';
import { LESSONS } from '@/lib/course';
import { pct } from '@/lib/progress';
import { setStudentStatus } from '@/app/actions';
import Shell from '@/components/Shell';

function StatusButtons({ id, status }: { id: string; status: string }) {
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
      {status !== 'approved' && <form action={setStudentStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="approved" /><button className="btn sm green">Одобрить</button></form>}
      {status !== 'rejected' && <form action={setStudentStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="rejected" /><button className="btn sm danger">{status === 'approved' ? 'Закрыть доступ' : 'Отклонить'}</button></form>}
    </div>
  );
}

const date = (s: string) => new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export default async function TeacherHome() {
  const { supabase, profile } = await requireTeacher();
  const [{ data: people }, { data: progress }] = await Promise.all([
    supabase.from('profiles').select('*').eq('role', 'student').order('created_at', { ascending: false }),
    supabase.from('lesson_progress').select('user_id, completed_at'),
  ]);
  const students = (people ?? []) as Profile[];
  const pending = students.filter((s) => s.status === 'pending');
  const approved = students.filter((s) => s.status === 'approved');
  const rejected = students.filter((s) => s.status === 'rejected');

  const count = new Map<string, number>(), last = new Map<string, string>();
  for (const r of progress ?? []) {
    count.set(r.user_id, (count.get(r.user_id) ?? 0) + 1);
    if (!last.has(r.user_id) || r.completed_at > last.get(r.user_id)!) last.set(r.user_id, r.completed_at);
  }
  const week = Date.now() - 7 * 864e5;
  const active = approved.filter((s) => last.has(s.id) && new Date(last.get(s.id)!).getTime() > week).length;
  const avg = approved.length ? Math.round(approved.reduce((a, s) => a + pct(count.get(s.id) ?? 0, LESSONS.length), 0) / approved.length) : 0;

  return (
    <Shell profile={profile} active="/teacher">
      <div className="head"><div><p className="muted">Панель учителя</p><h1>Ученики и заявки</h1></div></div>

      <div className="grid kpis" style={{ marginBottom: 16 }}>
        {[['Учеников', approved.length, ''], ['Средний прогресс', avg + '%', ''], ['Активны за неделю', active, ''], ['Новых заявок', pending.length, pending.length ? 'var(--orange)' : '']].map(([k, v, c]) => (
          <div key={k as string} className="card kpi"><p className="muted small">{k}</p><div className="v" style={c ? { color: c as string } : undefined}>{v}</div></div>
        ))}
      </div>

      {pending.length > 0 && (
        <div className="card" style={{ marginBottom: 16, border: '2px solid #FDE68A' }}>
          <h3 style={{ fontSize: 18, marginBottom: 12 }}>Заявки на доступ · {pending.length}</h3>
          <table className="table"><tbody>
            {pending.map((s) => (
              <tr key={s.id}>
                <td><b>{s.full_name || 'Без имени'}</b><div className="muted small">{[s.class_name, s.phone].filter(Boolean).join(' · ') || '—'}</div></td>
                <td className="muted small">{date(s.created_at)}</td>
                <td><StatusButtons id={s.id} status={s.status} /></td>
              </tr>
            ))}
          </tbody></table>
        </div>
      )}

      <div className="card">
        <h3 style={{ fontSize: 18, marginBottom: 4 }}>Мои ученики</h3>
        <p className="muted small" style={{ marginBottom: 12 }}>Нажмите на имя, чтобы открыть успеваемость по разделам и темам.</p>
        {approved.length === 0 ? <p className="muted" style={{ padding: '20px 0' }}>Пока нет одобренных учеников. Отправьте ученикам ссылку на сайт — их заявки появятся здесь.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Ученик</th><th>Класс</th><th style={{ width: 260 }}>Прогресс</th><th>Последняя активность</th><th></th></tr></thead>
              <tbody>
                {approved.map((s) => {
                  const p = pct(count.get(s.id) ?? 0, LESSONS.length);
                  return (
                    <tr key={s.id}>
                      <td><Link href={`/teacher/student/${s.id}`} style={{ fontWeight: 600, color: 'var(--accent-ink)' }}>{s.full_name || 'Без имени'}</Link></td>
                      <td className="muted">{s.class_name || '—'}</td>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="bar" style={{ flex: 1 }}><span className={p === 100 ? 'full' : ''} style={{ width: p + '%' }} /></div><b className="small">{count.get(s.id) ?? 0}/{LESSONS.length}</b></div></td>
                      <td className="muted small">{last.has(s.id) ? date(last.get(s.id)!) : 'ещё не начинал'}</td>
                      <td><StatusButtons id={s.id} status={s.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rejected.length > 0 && (
        <details className="card" style={{ marginTop: 16 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Отклонённые и закрытые · {rejected.length}</summary>
          <table className="table" style={{ marginTop: 10 }}><tbody>
            {rejected.map((s) => <tr key={s.id}><td>{s.full_name || 'Без имени'} <span className="muted small">{s.class_name}</span></td><td><StatusButtons id={s.id} status={s.status} /></td></tr>)}
          </tbody></table>
        </details>
      )}
    </Shell>
  );
}
