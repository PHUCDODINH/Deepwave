// DeepWave — Shared UI Components

const { useState, useEffect, useRef } = React;

// ── Icons (inline SVG, minimal) ──────────────────────────────────────────────
const Icon = ({ name, size = 16, color = 'currentColor' }) => {
  const paths = {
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
    sparkle: 'M5 3l1.5 3.5L10 8l-3.5 1.5L5 13l-1.5-3.5L0 8l3.5-1.5L5 3zM19 9l1 2.5 2.5 1-2.5 1L19 16l-1-2.5L15.5 12.5l2.5-1L19 9z',
    logout: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {(paths[name] || '').split('M').filter(Boolean).map((d, i) => (
        <path key={i} d={'M' + d} />
      ))}
    </svg>
  );
};

// ── Source Badge ─────────────────────────────────────────────────────────────
const sourceColors = {
  arxiv: { bg: '#F0F4FF', text: '#3B5BDB' },
  github: { bg: '#F0F0F0', text: '#444' },
  hn: { bg: '#FFF4F0', text: '#C1440E' },
  devto: { bg: '#F0FFF4', text: '#2D6A4F' },
  reddit: { bg: '#FFF8F0', text: '#B85C00' },
  blogs: { bg: '#F5F0FF', text: '#6741D9' },
};
const SourceBadge = ({ sourceId, label }) => {
  const c = sourceColors[sourceId] || { bg: '#F4F4F2', text: '#6B6A65' };
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 11, fontFamily: 'DM Mono, monospace', padding: '2px 7px', borderRadius: 4, fontWeight: 500, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>
      {label}
    </span>
  );
};

// ── Relevance Score ──────────────────────────────────────────────────────────
const RelevanceScore = ({ score }) => {
  const color = score >= 90 ? '#0F6B3B' : score >= 75 ? '#A05C00' : '#6B6A65';
  const bg = score >= 90 ? '#EDFBF4' : score >= 75 ? '#FFF8EC' : '#F4F4F2';
  return (
    <span style={{ background: bg, color, fontSize: 11, fontFamily: 'DM Mono, monospace', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
      {score}%
    </span>
  );
};

// ── Tag ──────────────────────────────────────────────────────────────────────
const Tag = ({ label, onRemove, onClick, active }) => (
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

// ── Logo ─────────────────────────────────────────────────────────────────────
const Logo = ({ size = 'md' }) => {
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

// ── Nav Sidebar ──────────────────────────────────────────────────────────────
const NavItem = ({ icon, label, active, onClick, badge }) => (
  <button onClick={onClick} style={{
    display: 'flex', alignItems: 'center', gap: 9,
    padding: '8px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left',
    background: active ? 'oklch(0.94 0.04 222)' : 'transparent',
    color: active ? 'oklch(0.42 0.13 222)' : '#6B6A65',
    fontFamily: 'DM Sans, sans-serif', fontWeight: active ? 600 : 400, fontSize: 14,
    transition: 'all 0.12s',
  }}>
    <Icon name={icon} size={16} color={active ? 'oklch(0.42 0.13 222)' : '#6B6A65'} />
    <span style={{ flex: 1 }}>{label}</span>
    {badge && <span style={{ background: 'oklch(0.42 0.13 222)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 999 }}>{badge}</span>}
  </button>
);

const Sidebar = ({ screen, onNav, profile }) => (
  <div style={{
    width: 220, flexShrink: 0, background: '#FAFAF9',
    borderRight: '1px solid #E8E7E4', padding: '20px 12px',
    display: 'flex', flexDirection: 'column', height: '100vh', boxSizing: 'border-box',
    position: 'sticky', top: 0,
  }}>
    <div style={{ marginBottom: 28, paddingLeft: 4 }}><Logo /></div>
    <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ fontSize: 10, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', padding: '0 12px 6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Intelligence</div>
      <NavItem icon="feed" label="Feed" active={screen === 'feed'} onClick={() => onNav('feed')} badge={screen !== 'feed' ? '7' : null} />
      <NavItem icon="digest" label="Digest Archive" active={screen === 'digest'} onClick={() => onNav('digest')} />
      <NavItem icon="search" label="Search" active={screen === 'search'} onClick={() => onNav('search')} />
      <div style={{ fontSize: 10, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', padding: '16px 12px 6px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Account</div>
      <NavItem icon="settings" label="Profile & Settings" active={screen === 'settings'} onClick={() => onNav('settings')} />
    </nav>
    <div style={{ borderTop: '1px solid #E8E7E4', paddingTop: 14, marginTop: 8 }}>
      <div style={{ padding: '0 12px', marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 2 }}>Tracking</div>
        <div style={{ fontSize: 13, color: '#0F0F0E', fontWeight: 500 }}>{profile.focusArea}</div>
      </div>
      <div style={{ padding: '4px 12px', background: '#F0F4FF', borderRadius: 8 }}>
        <div style={{ fontSize: 10, color: '#3B5BDB', fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>PRO</div>
        <div style={{ fontSize: 11, color: '#6B6A65' }}>Next digest: Sunday 8am</div>
      </div>
    </div>
  </div>
);

// ── Button ───────────────────────────────────────────────────────────────────
const Btn = ({ children, onClick, variant = 'primary', size = 'md', disabled, icon, style: extraStyle }) => {
  const sizes = { sm: { padding: '6px 14px', fontSize: 13 }, md: { padding: '9px 20px', fontSize: 14 }, lg: { padding: '12px 28px', fontSize: 15 } };
  const variants = {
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

// ── Empty State ──────────────────────────────────────────────────────────────
const EmptyState = ({ icon, title, sub, action }) => (
  <div style={{ textAlign: 'center', padding: '64px 24px', color: '#6B6A65' }}>
    <div style={{ width: 48, height: 48, background: '#F4F4F2', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
      <Icon name={icon} size={22} color="#A8A7A2" />
    </div>
    <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', marginBottom: 6 }}>{title}</div>
    <div style={{ fontSize: 13, color: '#6B6A65', maxWidth: 300, margin: '0 auto 20px', lineHeight: 1.6 }}>{sub}</div>
    {action}
  </div>
);

// ── Content Type Icon ────────────────────────────────────────────────────────
const TypeIcon = ({ type }) => {
  const map = { paper: { icon: '📄', label: 'Paper' }, release: { icon: '⚡', label: 'Release' }, discussion: { icon: '💬', label: 'Discussion' }, post: { icon: '✍️', label: 'Post' } };
  const t = map[type] || map.post;
  return <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{t.icon} {t.label}</span>;
};

Object.assign(window, { Icon, SourceBadge, RelevanceScore, Tag, Logo, Sidebar, Btn, EmptyState, TypeIcon, NavItem });
