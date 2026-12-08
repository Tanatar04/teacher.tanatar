import Link from 'next/link';
import { requireTeacher, type Profile } from '@/lib/auth';
import { getGroups } from '@/lib/groups';
import { addGroup, deleteGroup } from '@/app/actions';
import Shell from '@/components/Shell';

export default async function Groups() {
  const { supabase, profile } = await requireTeacher();
  const [groups, { data: people }] = await Promise.all([
    getGroups(supabase),
    supabase.from('profiles').select('class_name, track').eq('role', 'student').eq('status', 'approved'),
  ]);
  const count = (track: string, name: string) => ((people ?? []) as Profile[]).filter((p) => (p.track ?? 'ent') === track && p.class_name === name).length;

  return (
    <Shell profile={profile} active="/teacher/groups">
      <div className="crumbs"><Link href="/teacher">← Ученики и заявки</Link></div>
      <div className="head"><div><h1>Группы</h1><p className="muted">Ученики 11 класса выбирают группу при регистрации. 6 классу группа не нужна.</p></div></div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {([['ent', 'ЕНТ · 11 класс']] as const).map(([track, label]) => {
          const list = groups.filter((g) => g.track === track);
          return (
            <section key={track} className="card" style={{ flex: '0 1 520px' }}>
              <h2 style={{ fontSize: 18, marginBottom: 4 }}>{label}</h2>
              <p className="muted small" style={{ marginBottom: 14 }}>{list.length ? 'Эти кнопки ученик увидит при регистрации' : 'Групп нет — ученик впишет класс сам'}</p>
              {list.map((g) => (
                <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid #F0F1F7' }}>
                  <span className="chip" style={{ fontSize: 15, padding: '6px 14px' }}>{g.name}</span>
                  <span className="muted small" style={{ flex: 1 }}>{count(track, g.name)} учеников</span>
                  <form action={deleteGroup}><input type="hidden" name="id" value={g.id} /><button className="btn sm danger">Удалить</button></form>
                </div>
              ))}
              <form action={addGroup} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <input type="hidden" name="track" value={track} />
                <input className="input" name="name" placeholder={track === 'ent' ? 'Например: МХБ' : 'Например: 6А'} maxLength={20} required />
                <button className="btn">Добавить</button>
              </form>
            </section>
          );
        })}
      </div>
      <p className="muted small">Если удалить группу, у учеников она останется записанной, но новые ученики выбрать её уже не смогут.</p>
    </Shell>
  );
}
