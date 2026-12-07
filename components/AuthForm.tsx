'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { signIn, signUp } from '@/app/actions';

type State = { error?: string; ok?: string } | undefined;

export default function AuthForm({ mode, compact = false }: { mode: 'login' | 'register'; compact?: boolean }) {
  const [state, action, pending] = useActionState<State, FormData>(mode === 'login' ? signIn : signUp, undefined);
  const [track, setTrack] = useState<'ent' | 'g6'>('ent');
  return (
    <form action={action}>
      {state?.error && <div className="alert err">{state.error}</div>}
      {state?.ok && <div className="alert ok">{state.ok}</div>}
      {mode === 'register' && (
        <>
          <div className="field"><label>Имя и фамилия</label><input className="input" name="full_name" placeholder="Алина Смирнова" required /></div>
          <div className="field">
            <label>Я учусь в</label>
            <input type="hidden" name="track" value={track} />
            <div className="track-pick">
              <button type="button" className={track === 'ent' ? 'on' : ''} onClick={() => setTrack('ent')}><b>11 класс</b><span>Подготовка к ЕНТ</span></button>
              <button type="button" className={track === 'g6' ? 'on' : ''} onClick={() => setTrack('g6')}><b>6 класс</b><span>Тесты</span></button>
            </div>
          </div>
          <div className="field"><label>Класс</label><input className="input" name="class_name" placeholder={track === 'g6' ? 'Например, 6Б' : 'Например, 11А'} /></div>
        </>
      )}
      <div className="field"><label>Email</label><input className="input" name="email" type="email" placeholder="you@mail.kz" required /></div>
      <div className="field"><label>Пароль</label><input className="input" name="password" type="password" minLength={6} placeholder="Не менее 6 символов" required /></div>
      <button className="btn block" disabled={pending} style={{ padding: 14 }}>{pending ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Отправить заявку'}</button>
      {mode === 'register' && <p className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 12 }}>После регистрации учитель подтвердит ваш доступ.</p>}
      {!compact && (
        <p className="muted small" style={{ textAlign: 'center', marginTop: 14 }}>
          {mode === 'login' ? <>Нет аккаунта? <Link href="/register" className="link">Зарегистрироваться</Link></> : <>Уже есть аккаунт? <Link href="/login" className="link">Войти</Link></>}
        </p>
      )}
    </form>
  );
}
