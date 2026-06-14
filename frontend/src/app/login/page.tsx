'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo, Btn } from '@/components/ui';
import { auth as authApi, profile as profileApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Mode = 'login' | 'register';

const inputStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box',
  padding: '11px 14px', border: '1px solid #E8E7E4', borderRadius: 8,
  fontSize: 14, fontFamily: 'DM Sans, sans-serif', color: '#0F0F0E',
  outline: 'none', background: '#fff', transition: 'border-color 0.15s',
};

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fn = mode === 'login' ? authApi.login : authApi.register;
      const { access_token } = await fn(email, password);
      await login(access_token);

      // After login: check if profile exists → onboarding or feed
      if (mode === 'register') {
        router.push('/onboarding');
      } else {
        try {
          await profileApi.get();
          router.push('/feed');
        } catch {
          router.push('/onboarding');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAF9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <Logo size="lg" />
          </div>
          <p style={{ fontSize: 14, color: '#6B6A65', margin: 0 }}>
            Technical intelligence feed for developers
          </p>
        </div>

        <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 14, padding: '32px 28px' }}>
          {/* Tabs */}
          <div style={{ display: 'flex', marginBottom: 28, background: '#F4F4F2', borderRadius: 8, padding: 3 }}>
            {(['login', 'register'] as Mode[]).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }} style={{
                flex: 1, padding: '8px', border: 'none', borderRadius: 6, cursor: 'pointer',
                fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 14,
                background: mode === m ? '#fff' : 'transparent',
                color: mode === m ? '#0F0F0E' : '#6B6A65',
                boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s',
              }}>
                {m === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#0F0F0E', marginBottom: 6, fontFamily: 'DM Sans, sans-serif' }}>Email</label>
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'oklch(0.42 0.13 222)')}
                onBlur={e => (e.target.style.borderColor = '#E8E7E4')}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#0F0F0E', marginBottom: 6, fontFamily: 'DM Sans, sans-serif' }}>Password</label>
              <input
                type="password" required value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" style={inputStyle} minLength={8}
                onFocus={e => (e.target.style.borderColor = 'oklch(0.42 0.13 222)')}
                onBlur={e => (e.target.style.borderColor = '#E8E7E4')}
              />
              {mode === 'register' && (
                <div style={{ fontSize: 12, color: '#A8A7A2', marginTop: 5, fontFamily: 'DM Sans, sans-serif' }}>Minimum 8 characters</div>
              )}
            </div>

            {error && (
              <div style={{ padding: '10px 14px', background: '#FFF0F0', border: '1px solid #FFC9C9', borderRadius: 8, fontSize: 13, color: '#C92A2A', fontFamily: 'DM Sans, sans-serif' }}>
                {error}
              </div>
            )}

            <Btn variant="primary" size="lg" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </Btn>
          </form>

          {mode === 'register' && (
            <p style={{ fontSize: 12, color: '#A8A7A2', textAlign: 'center', marginTop: 20, marginBottom: 0, lineHeight: 1.6, fontFamily: 'DM Sans, sans-serif' }}>
              After creating your account you&apos;ll complete a 3-minute onboarding to set your domain profile.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
