import { SUPABASE_READY, SUPABASE_URL, SUPABASE_KEY } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default function Setup() {
  const row = (ok: boolean, name: string) => (
    <li style={{ margin: '6px 0' }}>{ok ? '✅' : '❌'} <code>{name}</code> — {ok ? 'найден' : 'не найден'}</li>
  );
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 560, padding: 32 }}>
        <h1 style={{ fontSize: 24, marginBottom: 10 }}>{SUPABASE_READY ? 'Всё подключено ✅' : 'Сайт ещё не подключён к базе'}</h1>
        {SUPABASE_READY ? <a className="btn" href="/">На главную</a> : <>
          <p className="muted" style={{ marginBottom: 12 }}>Добавьте ключи Supabase в Vercel → Settings → Environment Variables, затем Deployments → ⋯ → Redeploy.</p>
          <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
            {row(/^https:\/\/.+/.test(SUPABASE_URL), 'NEXT_PUBLIC_SUPABASE_URL')}
            {row(SUPABASE_KEY.length > 10, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (или _ANON_KEY)')}
          </ul>
        </>}
      </div>
    </div>
  );
}
