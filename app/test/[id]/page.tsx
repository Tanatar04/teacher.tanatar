import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { getLesson } from '@/lib/course';
import Shell from '@/components/Shell';
import TestRunner, { Review } from '@/components/TestRunner';
import { getMyFlags, flagsOf, listTests, type PublicQ } from '@/lib/tests';
import { isNis, nisLockedBy, NIS_PASS } from '@/lib/nis';
import { fmtDate } from '@/lib/mock';
import RetakeAsk, { type RetakeReq } from '@/components/RetakeAsk';
import { langOf, tr, fmtDateL } from '@/lib/i18n';

export default async function TestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ retake?: string; go?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const flash = sp.retake;
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase.rpc('get_test', { p_id: id });
  if (!data) notFound();
  const t = data as { id: string; track: 'ent' | 'g6' | 'mock'; due_at?: string | null; unit_id: string; title: string; questions: PublicQ[]; time_limit?: number | null; started_at?: string | null; now?: string };
  const myTrack = profile.track ?? 'ent';
  if (profile.role !== 'teacher' && !(t.track === myTrack || (t.track === 'mock' && myTrack === 'ent'))) notFound();
  if (t.track === 'mock' && profile.role !== 'teacher') {
    const { count } = await supabase.from('test_results').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).eq('test_id', id);
    if (count) redirect(`/mock/${id}`);
  }
  // Каждый тест сдаётся один раз: второй раз — только по заявке, которую одобрит учитель
  const { data: done } = profile.role !== 'teacher'
    ? await supabase.from('test_results').select('score, max_score, details, created_at').eq('user_id', profile.id).eq('test_id', id).order('created_at').limit(1).maybeSingle()
    : { data: null };
  // НЗМ: уровень B/C закрыт, пока предыдущий не сдан больше чем на 70%
  let locked: { id: string; title: string; pct?: number } | null = null;
  if (!done && profile.role !== 'teacher' && t.track === 'g6' && isNis(t.unit_id)) {
    const list = (await listTests(supabase, 'g6')).get(t.unit_id) ?? [];
    const i = list.findIndex((x) => x.id === id), prev = i > 0 ? list[i - 1] : null;
    if (prev) {
      const { data: rs } = await supabase.from('test_results').select('score, max_score').eq('user_id', profile.id).eq('test_id', prev.id);
      const pct = rs?.length ? Math.max(...rs.map((r) => r.max_score ? Math.round((r.score / r.max_score) * 100) : 0)) : undefined;
      if (nisLockedBy(list, id, () => pct)) locked = { id: prev.id, title: prev.title, pct };
    }
  }
  const late = !locked && !done && profile.role !== 'teacher' && !!t.due_at && new Date(t.due_at).getTime() < Date.now() && !t.started_at;
  const { data: req } = late || done ? await supabase.from('retake_requests').select('status, reason, created_at, decided_at').eq('user_id', profile.id).eq('test_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle() : { data: null };
  const myFlags = late && !done ? {} : flagsOf(await getMyFlags(supabase, profile.id, id), id);
  const lang = langOf(profile), L = tr(lang);
  const lesson = t.track === 'ent' ? getLesson(t.unit_id) : null;
  const backHref = lesson ? `/lesson/${lesson.id}` : t.track === 'mock' ? '/mock' : '/g6';
  const crumb = lesson ? `Тема ${lesson.topicNum} · ${lesson.name}` : t.track === 'mock' ? 'Пробный ЕНТ' + (t.due_at ? ' · сдать до ' + new Date(t.due_at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' }) : '') : L('6 класс', '6-сынып');

  return (
    <Shell profile={profile} active={t.track === 'g6' ? '/g6' : t.track === 'mock' ? '/mock' : '/course'}>
      <p className="muted small" style={{ marginBottom: 8 }}><Link href={backHref}>← {lesson ? 'К уроку' : t.track === 'mock' ? 'К пробным ЕНТ' : L('Ко всем тестам', 'Барлық тесттерге')}</Link> · {crumb}</p>
      <h1 style={{ fontSize: 28, marginBottom: 22 }}>{t.title}</h1>
      {done ? (<>
        <div className="card hero-card" style={{ textAlign: 'center', padding: '30px 20px', maxWidth: 820 }}>
          <div style={{ fontSize: 44 }}>✅</div>
          <h2 style={{ fontSize: 22, margin: '6px 0 4px' }}>{L('Тест уже сдан', 'Тест тапсырылды')}</h2>
          <p style={{ opacity: .85, marginBottom: 12 }}>{fmtDateL(lang, done.created_at, true)}</p>
          <div style={{ fontFamily: 'Manrope', fontSize: 46, fontWeight: 800, lineHeight: 1 }}>{done.score} <span style={{ fontSize: 22, opacity: .7 }}>{L(`из ${done.max_score} баллов`, `/ ${done.max_score} балл`)}</span></div>
          <p style={{ opacity: .85, marginTop: 14 }}>{L('Каждый тест можно сдать только один раз. Чтобы сдать ещё раз, отправьте заявку учителю.', 'Әр тестті бір рет қана тапсыруға болады. Қайта тапсыру үшін мұғалімге өтінім жібер.')}</p>
        </div>
        {flash === 'sent' && <div className="alert ok" style={{ maxWidth: 820, marginTop: 16 }}>{L('✓ Заявка отправлена учителю.', '✓ Өтінім мұғалімге жіберілді.')}</div>}
        <div style={{ marginTop: 16, maxWidth: 820 }}><RetakeAsk testId={id} back={`/test/${id}`} last={req as RetakeReq | null} flash={flash} lang={lang} /></div>
        <h3 style={{ fontSize: 20, margin: '20px 0 12px' }}>{L('Разбор ответов', 'Жауаптарды талдау')}</h3>
        <div className="grid" style={{ gap: 14, maxWidth: 820 }}>
          {t.questions.map((q, i) => <Review key={i} n={i + 1} q={q} d={(done.details ?? [])[i]} testId={id} flag={myFlags[i] ?? null} lang={lang} />)}
        </div>
      </>) : locked ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, maxWidth: 620 }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ fontSize: 22, margin: '8px 0 6px' }}>{L('Этот уровень пока закрыт', 'Бұл деңгей әзірге жабық')}</h2>
          <p className="muted" style={{ marginBottom: 18 }}>{L(`Сначала сдайте «${locked.title}» больше чем на ${NIS_PASS}% (11 из 15).`, `Алдымен «${locked.title}» тестінен ${NIS_PASS}%-дан көп (15-тен 11) жина.`)}{locked.pct !== undefined && <><br />{L(`Ваш результат: ${locked.pct}%. Можно попросить учителя о пересдаче.`, `Сенің нәтижең: ${locked.pct}%. Мұғалімнен қайта тапсыруды сұрауға болады.`)}</>}</p>
          <Link className="btn" href={`/test/${locked.id}`}>{locked.pct !== undefined ? L('Открыть предыдущий уровень', 'Алдыңғы деңгейді ашу') : L('Перейти к предыдущему уровню', 'Алдыңғы деңгейге өту')} →</Link>
        </div>
      ) : late ? (<>
        <div className="card" style={{ textAlign: 'center', padding: 40, maxWidth: 620 }}>
          <div style={{ fontSize: 48 }}>⏰</div>
          <h2 style={{ fontSize: 22, margin: '8px 0 6px' }}>{L('Срок сдачи истёк', 'Тапсыру мерзімі өтіп кетті')}</h2>
          <p className="muted" style={{ marginBottom: 18 }}>{lang === 'kk' ? `Тестті ${fmtDateL(lang, t.due_at, true)} дейін тапсыру керек еді. Қосымша уақыт керек болса, төменде мұғалімнен сұра — ол саған жеке мерзім бере алады.` : <>Вариант нужно было сдать до {fmtDate(t.due_at, true)}. Если нужно больше времени — попросите учителя ниже, он может дать вам личный срок.</>}</p>
          <Link className="btn" href={backHref}>{L('Назад', 'Артқа')}</Link>
        </div>
        {flash === 'sent' && <div className="alert ok" style={{ maxWidth: 620, marginTop: 16 }}>{L('✓ Заявка отправлена учителю.', '✓ Өтінім мұғалімге жіберілді.')}</div>}
        <div style={{ marginTop: 16, maxWidth: 620 }}><RetakeAsk testId={id} back={`/test/${id}`} last={req as RetakeReq | null} flash={flash} late lang={lang} /></div>
      </>) : <>
      {t.track === 'mock' && <div className="alert" style={{ background: '#FFF7E6', color: '#9A3412', maxWidth: 900 }}>⚠️ Пробный ЕНТ сдаётся <b>один раз</b>, как настоящий экзамен. Отвечайте внимательно и нажмите «Завершить тест» в конце.{t.due_at ? <> Сдать до <b>{fmtDate(t.due_at, true)}</b>.</> : null}</div>}
      {t.questions.length === 0 ? <div className="card">{L('В этом тесте пока нет вопросов.', 'Бұл тестте әзірге сұрақ жоқ.')}</div>
        : <TestRunner id={t.id} title={t.title} questions={t.questions} backHref={backHref} backLabel={lesson ? 'Вернуться к уроку' : t.track === 'mock' ? 'К пробным ЕНТ' : L('Ко всем тестам', 'Барлық тесттерге')} once={profile.role !== 'teacher' || t.track === 'mock'}
            timeLimit={profile.role === 'teacher' ? null : t.time_limit ?? null} startedAt={t.started_at ?? null} serverNow={t.now} flags={myFlags} lang={lang} confirmed={sp.go === '1'} />}
      </>}
    </Shell>
  );
}
