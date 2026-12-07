import { requireTeacher } from '@/lib/auth';
import { SECTIONS, LESSONS } from '@/lib/course';
import { saveLessonContent } from '@/app/actions';
import Link from 'next/link';
import Shell from '@/components/Shell';

export default async function Content({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireTeacher();
  const [{ data }, { data: tdata }] = await Promise.all([supabase.from('lesson_content').select('*'), supabase.from('tests').select('unit_id').eq('track', 'ent')]);
  const testCount = new Map<string, number>();
  for (const t of tdata ?? []) testCount.set(t.unit_id, (testCount.get(t.unit_id) ?? 0) + 1);
  const byId = new Map((data ?? []).map((r) => [r.lesson_id as string, r]));
  const withVideo = (data ?? []).filter((r) => r.video_url).length;
  const sel = SECTIONS.find((s) => s.num === sp.s) ?? SECTIONS[0];

  return (
    <Shell profile={profile} active="/teacher/content">
      <div className="head">
        <div><p className="muted">Видео загружено: {withVideo} из {LESSONS.length}</p><h1>Видеоуроки</h1></div>
      </div>
      <div className="card" style={{ marginBottom: 16, background: 'var(--accent-soft)', boxShadow: 'none' }}>
        <b>Как добавить видео:</b> загрузите ролик на YouTube с доступом «<b>По ссылке</b>» (его не найдут в поиске), скопируйте ссылку и вставьте в нужный урок ниже. Подходят также ссылки Kinescope.
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {SECTIONS.map((s) => {
          const n = s.lessons.filter((l) => byId.get(l.id)?.video_url).length;
          return <Link key={s.num} href={`/teacher/content?s=${s.num}`} className={'btn sm ' + (s.num === sel.num ? '' : 'white')}>{s.num}. {s.name} <span style={{ opacity: .7 }}>{n}/{s.lessons.length}</span></Link>;
        })}
      </div>
      <div className="grid" style={{ gap: 16 }}>
        {sel.topics.map((t) => (
          <div key={t.num} className="card">
            <h3 style={{ fontSize: 18, marginBottom: 12 }}><span className="muted">Тема {t.num}.</span> {t.name}</h3>
            <div className="grid" style={{ gap: 10 }}>
              {t.lessons.map((l) => {
                const c = byId.get(l.id);
                return (
                  <details key={l.id} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: '12px 14px' }}>
                    <summary style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', listStyle: 'none' }}>
                      <span className={'dot' + (c?.video_url ? ' done' : '')}>{l.n}</span>
                      <span style={{ flex: 1, fontWeight: 500 }}>{l.name}</span>
                      {c?.video_url ? <span className="chip green">Видео есть · Изменить</span> : <span className="chip">+ Загрузить видео</span>}
                      {testCount.get(l.id) ? <span className="chip green">Тестов: {testCount.get(l.id)}</span> : <span className="chip dashed">Без теста</span>}
                    </summary>
                    <form action={saveLessonContent} style={{ marginTop: 14 }}>
                      <input type="hidden" name="lesson_id" value={l.id} />
                      <div className="field"><label>Ссылка на видео (YouTube или Kinescope)</label><input className="input" name="video_url" defaultValue={c?.video_url ?? ''} placeholder="https://youtu.be/..." /></div>
                      <div className="field"><label>Конспект / формулы (необязательно)</label><textarea className="input" name="notes" rows={4} defaultValue={c?.notes ?? ''} placeholder="D = b² − 4ac …" /></div>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button className="btn sm">Сохранить</button>
                        <Link className="btn sm ghost" href={`/lesson/${l.id}`}>Посмотреть урок</Link>
                        <Link className="btn sm ghost" href={`/teacher/tests/edit?track=ent&unit=${l.id}`}>+ Добавить тест</Link>
                      </div>
                    </form>
                  </details>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
