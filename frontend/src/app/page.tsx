'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { profile as profileApi } from '@/lib/api';

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.replace('/login'); return; }

    profileApi.get()
      .then(() => router.replace('/feed'))
      .catch(() => router.replace('/onboarding'));
  }, [user, isLoading, router]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#FAFAF9' }}>
      <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 13, color: '#A8A7A2' }}>Loading…</div>
    </div>
  );
}
