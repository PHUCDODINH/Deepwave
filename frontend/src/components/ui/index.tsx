'use client';

import React from 'react';

// ── Icons ─────────────────────────────────────────────────────────────────────
const PATHS: Record<string, string> = {
  feed: 'M3 5h18M3 10h18M3 15h12',
  digest: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  search: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  settings: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  chevronRight: 'M9 5l7 7-7 7',
  chevronLeft: 'M15 19l-7-7 7-7',
  chevronDown: 'M19 9l-7 7-7-7',
  check: 'M5 13l4 4L19 7',
  x: 'M6 18L18 6M6 6l12 12',
  star: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z',
  external: 'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14',
  wave: 'M2 12c1.5-3 3-4.5 4.5-4.5S9 9 10.5 12s3 4.5 4.5 4.5S18 15 19.5 12 21 7.5 22 7.5',
  plus: 'M12 5v14M5 12h14',
  arrowRight: 'M13 7l5 5m0 0l-5 5m5-5H6',
  filter: 'M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z',
  mail: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  logout: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  discover: 'M12 3v2m0 14v2m9-9h-2M5 12H3m14.95-4.95l-1.414 1.414M7.464 16.536l-1.414 1.414m12.9 0l-1.414-1.414M7.464 7.464L6.05 6.05 M12 8a4 4 0 100 8 4 4 0 000-8z',
  projects: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
  cite: 'M7 8h6M7 12h4m-4 8l-3 3V6a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H8l-1 2z',
  ask: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-3 3v-3z',
  extract: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  bookmark: 'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z',
  trash: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  link: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1',
};

export const Icon = ({ name, size = 16, color = 'currentColor' }: { name: string; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {(PATHS[name] || '').split('M').filter(Boolean).map((d, i) => (
      <path key={i} d={'M' + d} />
    ))}
  </svg>
);

// ── Source Badge ──────────────────────────────────────────────────────────────
const SOURCE_COLORS: Record<string, { bg: string; text: string }> = {
  arxiv: { bg: '#F0F4FF', text: '#3B5BDB' },
  github: { bg: '#F0F0F0', text: '#444' },
  hn: { bg: '#FFF4F0', text: '#C1440E' },
  devto: { bg: '#F0FFF4', text: '#2D6A4F' },
  reddit: { bg: '#FFF8F0', text: '#B85C00' },
  blogs: { bg: '#F5F0FF', text: '#6741D9' },
};

export const SourceBadge = ({ sourceId, label }: { sourceId: string; label: string }) => {
  const c = SOURCE_COLORS[sourceId] || { bg: '#F4F4F2', text: '#6B6A65' };
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 11, fontFamily: 'DM Mono, monospace', padding: '2px 7px', borderRadius: 4, fontWeight: 500, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>
      {label}
    </span>
  );
};

// ── Relevance Score ───────────────────────────────────────────────────────────
export const RelevanceScore = ({ score }: { score: number }) => {
  const color = score >= 90 ? '#0F6B3B' : score >= 75 ? '#A05C00' : '#6B6A65';
  const bg = score >= 90 ? '#EDFBF4' : score >= 75 ? '#FFF8EC' : '#F4F4F2';
  return (
    <span style={{ background: bg, color, fontSize: 11, fontFamily: 'DM Mono, monospace', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
      {score}%
    </span>
  );
};

// ── Tag ───────────────────────────────────────────────────────────────────────
export const Tag = ({ label, onRemove, onClick, active }: { label: string; onRemove?: () => void; onClick?: () => void; active?: boolean }) => (
  <span
    onClick={onClick}
    style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontSize: 12, padding: '3px 9px', borderRadius: 999,
      background: active ? 'oklch(0.42 0.13 222)' : '#F0F0EE',
      color: active ? '#fff' : '#444',
      cursor: onClick || onRemove ? 'pointer' : 'default',
      userSelect: 'none', transition: 'all 0.12s', fontFamily: 'DM Mono, monospace',
      border: active ? 'none' : '1px solid #E8E7E4',
    }}>
    {label}
    {onRemove && <span onClick={e => { e.stopPropagation(); onRemove(); }} style={{ opacity: 0.6, lineHeight: 1 }}>×</span>}
  </span>
);

// ── Logo ──────────────────────────────────────────────────────────────────────
export const Logo = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const s = size === 'sm' ? { text: 15, mark: 22 } : size === 'lg' ? { text: 22, mark: 32 } : { text: 18, mark: 26 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <svg width={s.mark} height={s.mark} viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="8" fill="oklch(0.42 0.13 222)" />
        <path d="M6 18c2-4 4-7 5.5-7S14 14 16 18s4 7 5.5 7S24 22 26 18" stroke="white" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M6 12c1.5-2 2.5-3 3.5-3S12 11 13.5 13" stroke="white" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.5" />
      </svg>
      <span style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: s.text, color: '#0F0F0E', letterSpacing: '-0.02em' }}>
        DeepWave
      </span>
    </div>
  );
};

// ── Button ────────────────────────────────────────────────────────────────────
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type BtnSize = 'sm' | 'md' | 'lg';

export const Btn = ({ children, onClick, variant = 'primary', size = 'md', disabled, icon, style: extraStyle }: {
  children: React.ReactNode; onClick?: () => void; variant?: BtnVariant; size?: BtnSize;
  disabled?: boolean; icon?: string; style?: React.CSSProperties;
}) => {
  const sizes: Record<BtnSize, React.CSSProperties> = { sm: { padding: '6px 14px', fontSize: 13 }, md: { padding: '9px 20px', fontSize: 14 }, lg: { padding: '12px 28px', fontSize: 15 } };
  const variants: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: 'oklch(0.42 0.13 222)', color: '#fff', border: 'none' },
    secondary: { background: '#fff', color: '#0F0F0E', border: '1px solid #E8E7E4' },
    ghost: { background: 'transparent', color: '#6B6A65', border: 'none' },
    danger: { background: '#FFF0F0', color: '#C92A2A', border: '1px solid #FFC9C9' },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      ...sizes[size], ...variants[variant],
      borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
      fontFamily: 'DM Sans, sans-serif', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
      transition: 'opacity 0.12s', ...extraStyle,
    }}>
      {icon && <Icon name={icon} size={14} color={variant === 'primary' ? '#fff' : 'currentColor'} />}
      {children}
    </button>
  );
};

// ── Empty State ───────────────────────────────────────────────────────────────
export const EmptyState = ({ icon, title, sub, action }: { icon: string; title: string; sub: string; action?: React.ReactNode }) => (
  <div style={{ textAlign: 'center', padding: '64px 24px', color: '#6B6A65' }}>
    <div style={{ width: 48, height: 48, background: '#F4F4F2', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
      <Icon name={icon} size={22} color="#A8A7A2" />
    </div>
    <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', marginBottom: 6 }}>{title}</div>
    <div style={{ fontSize: 13, color: '#6B6A65', maxWidth: 300, margin: '0 auto 20px', lineHeight: 1.6 }}>{sub}</div>
    {action}
  </div>
);

// ── Type Icon ─────────────────────────────────────────────────────────────────
export const TypeIcon = ({ type }: { type: string }) => {
  const map: Record<string, { icon: string; label: string }> = {
    paper: { icon: '📄', label: 'Paper' }, release: { icon: '⚡', label: 'Release' },
    discussion: { icon: '💬', label: 'Discussion' }, post: { icon: '✍️', label: 'Post' },
  };
  const t = map[type] || map.post;
  return <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{t.icon} {t.label}</span>;
};
