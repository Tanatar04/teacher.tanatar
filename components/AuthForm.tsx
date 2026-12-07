'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { signIn, signUp } from '@/app/actions';

type State = { error?: string; ok?: string } | undefined;

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const [state, action, pending] = useActionState<State, FormData>(mode === 'login' ? signIn : signUp, undefined);
  return (
    <form action={action}>
      {state?.error && <div className="alert err">{state.error}</div>}
      {state?.ok && <div className="alert ok">{state.ok}</div>}
      {mode === 'register' && (
        <>
          <div className="field"><label>Имя и фамилия</label><input className="input" name="full_name" placeholder="Алина Смирнова" required /></div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field"><label>Класс</label><input className="input" name="class_name" placeholder="11А" /></div>
            <div className="field"><label>Телефон</label><input className="input" name="phone" placeholder="+7 7__ ___ __ __" /></div>
          </div>
        </>
      )}
      <div className="field"><label>Электронная почта</label><input className="input" name="email" type="email" placeholder="you@mail.kz" required /></div>
      <div className="field"><label>Пароль</label><input className="input" name="password" type="password" minLength={6} placeholder="не короче 6 символов" required /></div>
      <button className="btn block" disabled={pending}>{pending ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Отправить заявку'}</button>
      <p className="muted small" style={{ textAlign: 'center', marginTop: 14 }}>
        {mode === 'login' ? <>Нет аккаунта? <Link href="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>Зарегистрироваться</Link></> : <>Уже есть аккаунт? <Link href="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Войти</Link></>}
      </p>
    </form>
  );
}
