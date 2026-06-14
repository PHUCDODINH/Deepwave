'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon, Logo } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { profile as profileApi } from '@/lib/api';

const NavItem = ({ icon, label, href, badge }: { icon: string; label: string; href: string; badge?: string }) => {
  const pathname = usePathname();
  const active = pathname === href || (href !== '/feed' && pathname.startsWith(href));
  return (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 9,
        padding: '8px 12px', borderRadius: 8, cursor: 'pointer',
        background: active ? 'oklch(0.94 0.04 222)' : 'transparent',
        color: active ? 'oklch(0.42 0.13 222)' : '#6B6A65',
        fontFamily: 'DM Sans, sans-serif', fontWeight: active ? 600 : 400, fontSize: 14,
        transition: 'all 0.12s',
      }}>
        <Icon name={icon} size={16} color={active ? 'oklch(0.42 0.13 222)' : '#6B6A65'} />
        <span style={{ flex: 1 }}>{label}</span>
        {badge && <span style={{ background: 'oklch(0.42 0.13 222)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 999 }}>{badge}</span>}
      </div>
    </Link>
  );
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [focusArea, setFocusArea] = useState('');
  const [tier, setTier] = useState('free');

  useEffect(() => {
    profileApi.get()
      .then(p => setFocusArea(p.focus_area))
      .catch(() => {});
    if (user) setTier(user.subscription_tier);
  }, [user]);

  const handleLogout = () => { logout(); router.push('/login'); };

  return (
    <div style={{ width: 220, flexShrink: 0, background: '#FAFAF9', borderRight: '1px solid #E8E7E4', padding: '20px 12px', display: 'flex', flexDirection: 'column', height: '100vh', boxSizing: 'border-box', position: 'sticky', top: 0 }}>
      <div style={{ marginBottom: 28, paddingLeft: 4 }}><Logo /></div>
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ fontSize: 10, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', padding: '0 12px 6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Intelligence</div>
        <NavItem icon="feed" label="Feed" href="/feed" />
        <NavItem icon="digest" label="Digest Archive" href="/digest" />
        <NavItem icon="search" label="Search" href="/search" />
        <div style={{ fontSize: 10, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', padding: '16px 12px 6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Research</div>
        <NavItem icon="discover" label="Discover" href="/discover" />
        <NavItem icon="projects" label="Projects" href="/projects" />
        <div style={{ fontSize: 10, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', padding: '16px 12px 6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Account</div>
        <NavItem icon="settings" label="Profile & Settings" href="/settings" />
      </nav>
      <div style={{ borderTop: '1px solid #E8E7E4', paddingTop: 14, marginTop: 8 }}>
        {focusArea && (
          <div style={{ padding: '0 12px', marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 2 }}>Tracking</div>
            <div style={{ fontSize: 13, color: '#0F0F0E', fontWeight: 500 }}>{focusArea}</div>
          </div>
        )}
        <div style={{ padding: '4px 12px', background: tier === 'pro' ? '#F0F4FF' : '#F4F4F2', borderRadius: 8, marginBottom: 8 }}>
          <div style={{ fontSize: 10, color: tier === 'pro' ? '#3B5BDB' : '#6B6A65', fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>{tier.toUpperCase()}</div>
          <div style={{ fontSize: 11, color: '#6B6A65' }}>Next digest: Sunday 8am</div>
        </div>
        {user && (
          <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '6px 12px', background: 'none', border: 'none', cursor: 'pointer', color: '#A8A7A2', fontSize: 12, fontFamily: 'DM Sans, sans-serif', width: '100%', borderRadius: 6 }}
            onMouseEnter={e => (e.currentTarget.style.background = '#F4F4F2')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
            <Icon name="logout" size={13} color="#A8A7A2" /> Sign out
          </button>
        )}
      </div>
    </div>
  );
}
