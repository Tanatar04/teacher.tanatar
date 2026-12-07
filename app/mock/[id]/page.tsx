import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getMocks, fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';

type Q = { type: 'choice' | 'input'; text: string; options: string[] };
type D = { ok: boolean; given: string | null; right: string };

export default async function MockReview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ f?: string }> }) {
  const { id } = await params;
  const onlyWrong = (await searchParams).f === 'wrong';
  const { supabase, user, profile } = await requireStudent('ent');
  const [{ data: test }, { data: res }, { stat }] = await Promise.all([
    supabase.rpc('get_test', { p_id: id }),
    supabase.from('test_results').select('score, max_score, details, created_at').eq('user_id', user.id).eq('test_id', id).order('created_at').limit(1).maybeSingle(),
    getMocks(supabase, user.id),
  ]);
  if (!test) notFound();
  if (!res) redirect(`/test/${id}`);
  const qs = (test.questions ?? []) as Q[];
  const det = (res.details ?? []) as D[];
  const s = stat.get(id);
  const wrong = det.filter((d) => !d.ok).length;
  const p = res.max_score ? Math.round((res.score / res.max_score) * 100) : 0;

  return (
    <Shell profile={profile} active="/mock">
      <div className="crumbs"><Link href="/mock">← Пробные ЕНТ</Link><span>·</span><span>сдан {fmtDate(res.created_at, true)}</span></div>
      <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 20 }}>Разбор: {test.title}</h1>
      <div className="grid kpis" style={{ marginBottom: 20 }}>
        <div className="card kpi hero-card"><p className="small" style={{ opacity: .8 }}>Мой результат</p><div className="v">{res.score} <span style={{ fontSize: 18, opacity: .7 }}>из {res.max_score}</span></div></div>
        <div className="card kpi"><p className="muted small">Процент</p><div className="v">{p}%</div></div>
        <div className="card kpi"><p className="muted small">Средний по классу</p><div className="v">{s ? s.avg_score : '—'}</div></div>
        <div className="card kpi"><p className="muted small">Место</p><div className="v">{s?.my_place ?? '—'}{s && <span className="muted" style={{ fontSize: 16 }}> из {s.takers}</span>}</div></div>
      </div>
      <div className="tabs">
        <Link href={`/mock/${id}`} className={!onlyWrong ? 'on' : ''}>Все задания <span>{qs.length}</span></Link>
        <Link href={`/mock/${id}?f=wrong`} className={onlyWrong ? 'on' : ''}>Только ошибки <span>{wrong}</span></Link>
      </div>
      <div className="grid" style={{ gap: 14, maxWidth: 900 }}>
        {qs.map((q, i) => {
          const d = det[i];
          if (onlyWrong && d?.ok) return null;
          const given = d?.given == null || d.given === '' ? 'нет ответа' : q.type === 'choice' ? q.options[Number(d.given)] ?? '—' : d.given;
          return (
            <div key={i} className="card" style={{ borderLeft: `5px solid ${d?.ok ? 'var(--green)' : 'var(--red)'}` }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span className={'chip ' + (d?.ok ? 'green' : 'red')}>№{i + 1} {d?.ok ? '✓' : '✗'}</span>
                <b style={{ flex: 1, whiteSpace: 'pre-wrap' }}>{q.text}</b>
              </div>
              {!d?.ok && (
                <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
                  <div className="small">Ваш ответ: <s className="muted">{given}</s></div>
                  <div className="small">Правильный ответ: <b style={{ color: 'var(--green-ink)' }}>{d?.right}</b></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
