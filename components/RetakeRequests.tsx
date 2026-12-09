import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fmtDate } from '@/lib/mock';
import { resetResult, extendDue, rejectRetake } from '@/app/actions';

type Req = { id: number; user_id: string; test_id: string; reason: string; created_at: string; profiles: { full_name: string; class_name: string | null } | null; tests: { title: string; due_at: string | null; track: string } | null };
const localInput = (ms: number) => new Date(ms + 5 * 36e5).toISOString().slice(0, 16);
/** Срок по умолчанию для пересдачи: через 3 дня в 23:59 (или общий срок, если он позже). */
const defaultDue = (due: string | null) => {
  const d = new Date(Date.now() + 5 * 36e5 + 3 * 864e5); d.setUTCHours(23, 59, 0, 0);
  const ms = Math.max(d.getTime() - 5 * 36e5, due ? new Date(due).getTime() : 0);
  return localInput(ms);
};

/** Сообщения после действий учителя с заявками. */
export function RetakeFlash({ sp }: { sp: { reset?: string; ext?: string; rej?: string; err?: string } }) {
  return <>
    {sp.reset && <div className="alert ok">✓ Результат обнулён — ученик может сдать тест заново.</div>}
    {sp.ext && <div className="alert ok">✓ Ученику дан личный срок.</div>}
    {sp.rej && <div className="alert ok">Заявка отклонена.</div>}
    {sp.err && <div className="alert err">Не получилось: {sp.err}{sp.err.includes('function') ? ' — выполните SQL-файлы обновления в Supabase.' : ''}</div>}
  </>;
}

/** Заявки учеников на пересдачу: mock — пробные ЕНТ, иначе — обычные тесты 6 и 11 класса. */
export default async function RetakeRequests({ supabase, mock = false, back }: { supabase: SupabaseClient; mock?: boolean; back: string }) {
  const { data } = await supabase.from('retake_requests').select('id, user_id, test_id, reason, created_at, profiles(full_name, class_name), tests(title, due_at, track)').eq('status', 'pending').order('created_at');
  const reqs = ((data ?? []) as unknown as Req[]).filter((r) => (r.tests?.track === 'mock') === mock);
  if (!reqs.length) return null;
  const { data: res } = await supabase.from('test_results').select('user_id, test_id, score, max_score').in('test_id', [...new Set(reqs.map((r) => r.test_id))]);
  const resOf = (r: Req) => (res ?? []).find((x) => x.user_id === r.user_id && x.test_id === r.test_id);
  return (
    <div className="card" style={{ marginBottom: 24, borderLeft: '5px solid #F59E0B' }}>
      <h2 style={{ fontSize: 18 }}>🙋 Заявки на пересдачу <span className="badge red" style={{ verticalAlign: 'middle' }}>{reqs.length}</span></h2>
      <p className="muted small" style={{ marginBottom: 8 }}>Каждый тест сдаётся один раз. «Обнулить и разрешить» — старый результат удаляется, ученик сдаёт тест заново.</p>
      {reqs.map((r) => {
        const rr = resOf(r);
        const needDue = !!r.tests?.due_at;
        const g6 = r.tests?.track === 'g6';
        return (
          <div key={r.id} className="req-row">
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <Link href={`/teacher/student/${r.user_id}`} style={{ fontWeight: 700 }}>{r.profiles?.full_name ?? 'Ученик'}</Link> <span className="muted small">{r.profiles?.class_name}{g6 ? ' · 6 класс' : r.tests?.track === 'ent' ? ' · 11 класс' : ''}</span>
              <div className="small">{mock ? <Link className="link" href={`/teacher/mock/${r.test_id}`}>{r.tests?.title}</Link> : <b>{r.tests?.title}</b>} · {rr ? <>сдал(а): <b>{rr.score}/{rr.max_score}</b></> : <span style={{ color: 'var(--red)' }}>не успел(а) сдать</span>}</div>
              {r.reason && <div className="small" style={{ marginTop: 4 }}>«{r.reason}»</div>}
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{fmtDate(r.created_at, true)}</div>
            </div>
            <div className="req-actions">
              <form action={rr ? resetResult : extendDue} className="req-actions">
                <input type="hidden" name="user_id" value={r.user_id} /><input type="hidden" name="test_id" value={r.test_id} /><input type="hidden" name="back" value={back} />
                {needDue && <label className="muted small" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>до <input className="input" type="datetime-local" name="due" defaultValue={defaultDue(r.tests!.due_at)} required /></label>}
                <button className="btn sm green">{rr ? 'Обнулить и разрешить' : 'Дать срок'}</button>
              </form>
              <form action={rejectRetake}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /><button className="btn sm ghost">Отклонить</button></form>
            </div>
          </div>
        );
      })}
    </div>
  );
}
