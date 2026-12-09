'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { signIn, signUp } from '@/app/actions';
import type { Group } from '@/lib/groups';

type State = { error?: string; ok?: string } | undefined;

export default function AuthForm({ mode, compact = false, groups = [] }: { mode: 'login' | 'register'; compact?: boolean; groups?: Group[] }) {
  const [state, action, pending] = useActionState<State, FormData>(mode === 'login' ? signIn : signUp, undefined);
  const [track, setTrack] = useState<'ent' | 'g6'>('ent');
  const [group, setGroup] = useState('');
  const list = groups.filter((g) => g.track === track);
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
              <button type="button" className={track === 'ent' ? 'on' : ''} onClick={() => { setTrack('ent'); setGroup(''); }}><b>11 класс</b><span>Подготовка к ЕНТ</span></button>
              <button type="button" className={track === 'g6' ? 'on' : ''} onClick={() => { setTrack('g6'); setGroup(''); }}><b>6 класс</b><span>Тесттер · қазақша</span></button>
            </div>
          </div>
          {list.length ? (
            <div className="field">
              <label>Группа</label>
              <input type="hidden" name="class_name" value={group} />
              <div className="group-pick">
                {list.map((g) => <button key={g.id} type="button" className={group === g.name ? 'on' : ''} onClick={() => setGroup(g.name)}>{g.name}</button>)}
              </div>
            </div>
          ) : track === 'ent' ? (
            <div className="field"><label>Класс</label><input className="input" name="class_name" placeholder="Например, 11А" /></div>
          ) : null}
        </>
      )}
      <div className="field"><label>Email</label><input className="input" name="email" type="email" placeholder="you@mail.kz" required /></div>
      <div className="field"><label>Пароль</label><input className="input" name="password" type="password" minLength={6} placeholder="Не менее 6 символов" required /></div>
      <button className="btn block" disabled={pending || (mode === 'register' && list.length > 0 && !group)} style={{ padding: 14 }}>{pending ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Отправить заявку'}</button>
      {mode === 'register' && <p className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 12 }}>После регистрации учитель подтвердит ваш доступ.</p>}
      {!compact && (
        <p className="muted small" style={{ textAlign: 'center', marginTop: 14 }}>
          {mode === 'login' ? <>Нет аккаунта? <Link href="/register" className="link">Зарегистрироваться</Link></> : <>Уже есть аккаунт? <Link href="/login" className="link">Войти</Link></>}
        </p>
      )}
    </form>
  );
}
