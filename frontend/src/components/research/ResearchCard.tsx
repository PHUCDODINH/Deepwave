'use client';

import { Icon, SourceBadge } from '@/components/ui';
import { type ContentItem } from '@/lib/api';

const ACCENT = 'oklch(0.42 0.13 222)';
const SOURCE_LABELS: Record<string, string> = { arxiv: 'arXiv', github: 'GitHub', hackernews: 'HN', hn: 'HN', devto: 'Dev.to', blogs: 'Blogs' };
const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

export default function ResearchCard({ item, onOpen }: { item: ContentItem; onOpen: () => void }) {
  const text = item.summary ?? item.abstract ?? '';
  return (
    <div onClick={onOpen}
      style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '16px 18px', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
        <SourceBadge sourceId={item.source} label={SOURCE_LABELS[item.source] ?? item.source} />
        {typeof item.similarity === 'number' && (
          <span style={{ fontSize: 11, color: ACCENT, background: 'oklch(0.94 0.04 222)', padding: '2px 7px', borderRadius: 4, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>
            {Math.round(item.similarity * 100)}% match
          </span>
        )}
        {typeof item.citation_count === 'number' && (
          <span style={{ fontSize: 11, color: '#A05C00', background: '#FFF8EC', padding: '2px 7px', borderRadius: 4, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>
            {item.citation_count} cites
          </span>
        )}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{fmtDate(item.published_at)}</span>
      </div>
      <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 14.5, color: '#0F0F0E', lineHeight: 1.45, marginBottom: 6, letterSpacing: '-0.01em' }}>{item.title}</div>
      {item.authors && item.authors.length > 0 && (
        <div style={{ fontSize: 12, color: '#A8A7A2', marginBottom: 8 }}>{item.authors.slice(0, 4).join(', ')}{item.authors.length > 4 ? ' et al.' : ''}</div>
      )}
      {text && <div style={{ fontSize: 13, color: '#6B6A65', lineHeight: 1.6 }}>{text.slice(0, 180)}{text.length > 180 ? '…' : ''}</div>}
      <div style={{ marginTop: 10, fontSize: 12, color: ACCENT, display: 'flex', alignItems: 'center', gap: 5, fontWeight: 500 }}>
        <Icon name="ask" size={12} color={ACCENT} /> Open · ask · cite · save
      </div>
    </div>
  );
}
