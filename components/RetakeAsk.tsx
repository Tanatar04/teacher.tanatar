import { requestRetake } from '@/app/actions';
import { tr, fmtDateL, type Lang } from '@/lib/i18n';

export type RetakeReq = { status: 'pending' | 'approved' | 'rejected'; reason: string; created_at: string; decided_at: string | null };

/** Блок «Попросить пересдачу» для ученика. */
export default function RetakeAsk({ testId, back, last, flash, late = false, lang = 'ru' }: { testId: string; back: string; last: RetakeReq | null; flash?: string; late?: boolean; lang?: Lang }) {
  const t = tr(lang);
  const fmtDate = (iso: string | null, wt: boolean) => fmtDateL(lang, iso, wt);
  if (last?.status === 'pending') {
    return (
      <div className="card retake-card pending">
        <b>{t('⏳ Заявка на пересдачу отправлена', '⏳ Қайта тапсыруға өтінім жіберілді')}</b>
        <p className="muted small">{fmtDate(last.created_at, true)}{last.reason ? ` · «${last.reason}»` : ''}. {t('Учитель увидит её на сайте. Когда он разрешит, здесь появится кнопка «Начать тест».', 'Мұғалім оны сайттан көреді. Рұқсат бергенде, осы жерде «Тестті бастау» батырмасы шығады.')}</p>
      </div>
    );
  }
  return (
    <details className="card retake-card" open={flash === 'err'}>
      <summary><b>{late ? t('🙋 Не успели? Попросите учителя дать ещё время', '🙋 Үлгермедің бе? Мұғалімнен қосымша уақыт сұра') : t('🙋 Хотите пересдать этот вариант?', '🙋 Бұл нұсқаны қайта тапсырғың келе ме?')}</b></summary>
      {last?.status === 'rejected' && <p className="small" style={{ color: 'var(--red)', marginTop: 8 }}>{t('Прошлую заявку учитель отклонил', 'Мұғалім алдыңғы өтінімді қабылдамады')} ({fmtDate(last.decided_at, true)}). {t('Можно написать ещё раз.', 'Қайта жазуға болады.')}</p>}
      <form action={requestRetake} style={{ marginTop: 12 }}>
        <input type="hidden" name="test_id" value={testId} /><input type="hidden" name="back" value={back} />
        <textarea className="input" name="reason" rows={2} maxLength={500} placeholder={t('Почему нужна пересдача? Например: болел, не успел, отключился интернет', 'Неге қайта тапсыру керек? Мысалы: ауырдым, үлгермедім, интернет өшіп қалды')} />
        {flash === 'err' && <div className="alert err" style={{ marginTop: 10 }}>{t('Не удалось отправить заявку. Попробуйте ещё раз.', 'Өтінімді жіберу мүмкін болмады. Қайта байқап көр.')}</div>}
        <button className="btn" style={{ marginTop: 10 }}>{t('Отправить учителю', 'Мұғалімге жіберу')}</button>
      </form>
    </details>
  );
}
