import { requestRetake } from '@/app/actions';
import { fmtDate } from '@/lib/mock';

export type RetakeReq = { status: 'pending' | 'approved' | 'rejected'; reason: string; created_at: string; decided_at: string | null };

/** Блок «Попросить пересдачу» для ученика. */
export default function RetakeAsk({ testId, back, last, flash, late = false }: { testId: string; back: string; last: RetakeReq | null; flash?: string; late?: boolean }) {
  if (last?.status === 'pending') {
    return (
      <div className="card retake-card pending">
        <b>⏳ Заявка на пересдачу отправлена</b>
        <p className="muted small">{fmtDate(last.created_at, true)}{last.reason ? ` · «${last.reason}»` : ''}. Учитель увидит её на сайте. Когда он разрешит, здесь появится кнопка «Начать тест».</p>
      </div>
    );
  }
  return (
    <details className="card retake-card" open={flash === 'err'}>
      <summary><b>{late ? '🙋 Не успели? Попросите учителя дать ещё время' : '🙋 Хотите пересдать этот вариант?'}</b></summary>
      {last?.status === 'rejected' && <p className="small" style={{ color: 'var(--red)', marginTop: 8 }}>Прошлую заявку учитель отклонил ({fmtDate(last.decided_at, true)}). Можно написать ещё раз.</p>}
      <form action={requestRetake} style={{ marginTop: 12 }}>
        <input type="hidden" name="test_id" value={testId} /><input type="hidden" name="back" value={back} />
        <textarea className="input" name="reason" rows={2} maxLength={500} placeholder="Почему нужна пересдача? Например: болел, не успел, отключился интернет" />
        {flash === 'err' && <div className="alert err" style={{ marginTop: 10 }}>Не удалось отправить заявку. Попробуйте ещё раз.</div>}
        <button className="btn" style={{ marginTop: 10 }}>Отправить учителю</button>
      </form>
    </details>
  );
}
