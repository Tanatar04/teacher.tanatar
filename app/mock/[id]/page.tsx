import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getMocks, fmtDate } from '@/lib/mock';
import Shell from '@/components/Shell';
import { Review } from '@/components/TestRunner';
import { getMyFlags, flagsOf, type PublicQ } from '@/lib/tests';
import RetakeAsk, { type RetakeReq } from '@/components/RetakeAsk';

type D = { ok: boolean; given: string | null; right: string; pts?: number; max?: number };

export default async function MockReview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ f?: string; retake?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const onlyWrong = sp.f === 'wrong';
  const { supabase, user, profile } = await requireStudent('ent');
  const [{ data: test }, { data: res }, { stat }, { data: req }] = await Promise.all([
    supabase.rpc('get_test', { p_id: id }),
    supabase.from('test_results').select('score, max_score, details, created_at').eq('user_id', user.id).eq('test_id', id).order('created_at').limit(1).maybeSingle(),
    getMocks(supabase, user.id),
    supabase.from('retake_requests').select('status, reason, created_at, decided_at').eq('user_id', user.id).eq('test_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!test) notFound();
  if (!res) redirect(`/test/${id}`);
  const qs = (test.questions ?? []) as PublicQ[];
  const fl = flagsOf(await getMyFlags(supabase, user.id, id), id);
  const det = (res.details ?? []) as D[];
  const s = stat.get(id);
  const wrong = det.filter((d) => !d.ok).length;
  const p = res.max_score ? Math.round((res.score / res.max_score) * 100) : 0;

  return (
    <Shell profile={profile} active="/mock">
      <div className="crumbs"><Link href="/mock">← Пробные ЕНТ</Link><span>·</span><span>сдан {fmtDate(res.created_at, true)}</span></div>
      <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 20 }}>Разбор: {test.title}</h1>
      <div className="grid kpis" style={{ marginBottom: 20 }}>
        <div className="card kpi hero-card"><p className="small" style={{ opacity: .8 }}>Мой результат</p><div className="v">{res.score} <span style={{ fontSize: 18, opacity: .7 }}>из {res.max_score} б.</span></div></div>
        <div className="card kpi"><p className="muted small">Процент</p><div className="v">{p}%</div></div>
        <div className="card kpi"><p className="muted small">Средний по классу</p><div className="v">{s ? s.avg_score : '—'}</div></div>
        <div className="card kpi"><p className="muted small">Место</p><div className="v">{s?.my_place ?? '—'}{s && <span className="muted" style={{ fontSize: 16 }}> из {s.takers}</span>}</div></div>
      </div>
      {sp.retake === 'sent' && <div className="alert ok" style={{ maxWidth: 860 }}>✓ Заявка отправлена учителю.</div>}
      <RetakeAsk testId={id} back={`/mock/${id}`} last={req as RetakeReq | null} flash={sp.retake} />
      <div className="tabs">
        <Link href={`/mock/${id}`} className={!onlyWrong ? 'on' : ''}>Все задания <span>{qs.length}</span></Link>
        <Link href={`/mock/${id}?f=wrong`} className={onlyWrong ? 'on' : ''}>Только ошибки <span>{wrong}</span></Link>
      </div>
      <div className="grid" style={{ gap: 14, maxWidth: 860 }}>
        {qs.map((q, i) => {
          const d = det[i];
          if (onlyWrong && d?.ok) return null;
          return <Review key={i} n={i + 1} q={q} d={d} testId={id} flag={fl[i] ?? null} />;
        })}
      </div>
    </Shell>
  );
}
