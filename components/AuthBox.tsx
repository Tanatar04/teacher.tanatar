'use client';

import { useState } from 'react';
import AuthForm from './AuthForm';
import type { Group } from '@/lib/groups';

export default function AuthBox({ start = 'register', groups = [] }: { start?: 'login' | 'register'; groups?: Group[] }) {
  const [mode, setMode] = useState(start);
  return (
    <div className="auth-box">
      <div className="seg" style={{ display: 'flex', marginBottom: 22 }}>
        <button type="button" style={{ flex: 1, padding: 10 }} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Регистрация</button>
        <button type="button" style={{ flex: 1, padding: 10 }} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Вход</button>
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 16 }}>{mode === 'register' ? 'Создайте аккаунт' : 'С возвращением!'}</h2>
      <AuthForm key={mode} mode={mode} compact groups={groups} />
    </div>
  );
}
