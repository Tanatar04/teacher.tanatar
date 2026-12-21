import Link from 'next/link';
import { requireTeacher } from '@/lib/auth';
import { SECTIONS } from '@/lib/course';
import Shell from '@/components/Shell';
import { fmtDate } from '@/lib/mock';
import RenameTest from '@/components/RenameTest';
import { byLevel } from '@/lib/tests';
import RetakeRequests, { RetakeFlash } from '@/components/RetakeRequests';

type Row = { id: string; track: string; unit_id: string; title: string; questions: unknown[]; published: boolean; created_at: string; due_at: string | null; opens_at: string | null };

export default async function TeacherTests({ searchParams }: { searchParams: Promise<{ t?: string; s?: string; reset?: string; ext?: string; rej?: string; err?: string }> }) {
  const sp = await searchParams;
  const track = sp.t === 'g6' ? 'g6' : 'ent';
  const { supabase, profile } = await requireTeacher();
  const [{ data }, { data: res }] = await Promise.all([
    supabase.from('tests').select('id, track, unit_id, title, questions, published, created_at, due_at, opens_at').order('created_at'),
    supabase.from('test_results').select('test_id, score, max_score'),
  ]);
  const all = (data ?? []) as Row[];
  const stats = new Map<string, { n: number; sum: number }>();
  for (const r of res ?? []) {
    if (!r.test_id) continue;
    const s = stats.get(r.test_id) ?? { n: 0, sum: 0 };
    s.n++; s.sum += r.max_score ? (r.score / r.max_score) * 100 : 0;
    stats.set(r.test_id, s);
  }
  const byUnit = new Map<string, Row[]>();
  for (const t of all.filter((t) => t.track === 'ent')) byUnit.set(t.unit_id, [...(byUnit.get(t.unit_id) ?? []), t]);
  for (const list of byUnit.values()) list.sort(byLevel);
  const g6 = all.filter((t) => t.track === 'g6').reverse();
  const sel = SECTIONS.find((s) => s.num === sp.s) ?? SECTIONS[0];
  const entCount = all.filter((t) => t.track === 'ent').length;

  const TestLine = ({ t }: { t: Row }) => {
    const st = stats.get(t.id);
    return (
      <div className="test-line-row">
      <Link href={`/teacher/tests/edit?id=${t.id}`} className="test-line">
        <span style={{ flex: 1, fontWeight: 600 }}>{t.title}</span>
        <span className="muted small">{t.questions.length} вопр.</span>
        {st ? <span className="chip">{st.n} {st.n === 1 ? 'попытка' : 'попыток'} · ср. {Math.round(st.sum / st.n)}%</span> : <span className="muted small">ещё не решали</span>}
        {t.opens_at && new Date(t.opens_at).getTime() > Date.now() && <span className="chip orange">откроется {fmtDate(t.opens_at, true)}</span>}
        {t.due_at && <span className={'chip' + (new Date(t.due_at).getTime() < Date.now() ? ' dashed' : '')}>📅 {new Date(t.due_at).getTime() < Date.now() ? 'срок истёк' : 'до'} {fmtDate(t.due_at, true)}</span>}
        {t.published ? <span className="chip green">Опубликован</span> : <span className="chip dashed">Черновик</span>}
        <span className="link">Изменить</span>
      </Link>
      <RenameTest id={t.id} title={t.title} />
      <Link className="xl-btn" href={`/teacher/tests/results/${t.id}`} title="Кто сдал, баллы, обнулить результаты">👥<span className="hide-xs"> Результаты</span></Link>
      {st && <a className="xl-btn" href={`/teacher/export?test=${t.id}`} title="Скачать результаты в Excel" download>📊<span className="hide-xs"> Excel</span></a>}
      </div>
    );
  };

  return (
    <Shell profile={profile} active="/teacher/tests">
      <div className="head">
        <div><p className="muted">Создавайте тесты прямо на сайте или вставляйте текстом из Word</p><h1>Тесты</h1></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn white outline" href={`/teacher/export?all=${track}`} download>📊 Все результаты в Excel</a>
          {track === 'g6' && <Link className="btn" href="/teacher/tests/edit?track=g6">+ Новый тест для 6 класса</Link>}
        </div>
      </div>
      <RetakeFlash sp={sp} />
      <RetakeRequests supabase={supabase} back={`/teacher/tests?t=${track}`} />
      <div className="tabs">
        <Link href="/teacher/tests?t=ent" className={track === 'ent' ? 'on' : ''}>ЕНТ · 11 класс <span>{entCount}</span></Link>
        <Link href="/teacher/tests?t=g6" className={track === 'g6' ? 'on' : ''}>6 класс <span>{g6.length}</span></Link>
      </div>

      {track === 'g6' ? (
        g6.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <div style={{ fontSize: 44 }}>📝</div>
            <h3 style={{ fontSize: 20, margin: '8px 0 6px' }}>Тестов для 6 класса пока нет</h3>
            <p className="muted" style={{ marginBottom: 18 }}>Создайте первый — ученики 6 класса сразу увидят его у себя.</p>
            <Link className="btn" href="/teacher/tests/edit?track=g6">+ Создать тест</Link>
          </div>
        ) : <div className="card" style={{ padding: 12 }}>{g6.map((t) => <TestLine key={t.id} t={t} />)}</div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {SECTIONS.map((s) => {
              const n = s.lessons.filter((l) => byUnit.has(l.id)).length;
              return <Link key={s.num} href={`/teacher/tests?t=ent&s=${s.num}`} className={'btn sm ' + (s.num === sel.num ? '' : 'white')}>{s.num}. {s.name} <span style={{ opacity: .7 }}>{n}/{s.lessons.length}</span></Link>;
            })}
          </div>
          <div className="grid" style={{ gap: 16 }}>
            {sel.topics.map((tp) => (
              <div key={tp.num} className="topic">
                <div className="topic-head"><span className="chip">Тема {tp.num}</span><h3>{tp.name}</h3></div>
                <div className="topic-body">
                  {tp.lessons.map((l) => (
                    <div key={l.id} style={{ padding: '10px 12px', borderBottom: '1px solid #F3F4F8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className="dot">{l.n}</span>
                        <span style={{ flex: 1, fontWeight: 500 }}>{l.name}</span>
                        <Link className="btn sm ghost" href={`/teacher/tests/edit?track=ent&unit=${l.id}`}>+ Добавить тест</Link>
                      </div>
                      {(byUnit.get(l.id) ?? []).map((t) => <div key={t.id} style={{ paddingLeft: 42 }}><TestLine t={t} /></div>)}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Shell>
  );
}
