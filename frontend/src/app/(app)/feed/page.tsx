'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, SourceBadge, RelevanceScore, Tag, TypeIcon, EmptyState } from '@/components/ui';
import { feed as feedApi, digests as digestsApi, type ContentItem, type Digest } from '@/lib/api';

const SOURCE_LABELS: Record<string, string> = { arxiv: 'arXiv', github: 'GitHub', hn: 'HN', devto: 'Dev.to', blogs: 'Blogs' };

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

const FeedCard = ({ item }: { item: ContentItem }) => {
  const [expanded, setExpanded] = useState(false);
  const text = item.summary ?? item.abstract ?? '';
  return (
    <div
      style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '18px 20px', transition: 'box-shadow 0.15s', cursor: 'pointer' }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <SourceBadge sourceId={item.source} label={SOURCE_LABELS[item.source] ?? item.source} />
        <TypeIcon type={item.content_type} />
        <span style={{ flex: 1 }} />
        <RelevanceScore score={Math.round((item.relevance_score ?? 0) * 100)} />
        <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{fmtDate(item.published_at)}</span>
      </div>
      <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', lineHeight: 1.45, marginBottom: 10, letterSpacing: '-0.01em' }}>
        {item.title}
      </div>
      {text && (
        <div style={{ fontSize: 13.5, color: '#4A4A48', lineHeight: 1.65, marginBottom: 12 }}>
          {expanded ? text : text.slice(0, 160) + (text.length > 160 ? '…' : '')}
          {text.length > 160 && (
            <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }} style={{ marginLeft: 4, fontSize: 12, color: 'oklch(0.42 0.13 222)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', padding: 0, fontWeight: 500 }}>
              {expanded ? 'less' : 'more'}
            </button>
          )}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {item.tags.map(t => <Tag key={t} label={t} />)}
        <span style={{ flex: 1 }} />
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
            style={{ fontSize: 12, color: '#A8A7A2', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'DM Sans, sans-serif', textDecoration: 'none' }}>
            <Icon name="external" size={12} color="#A8A7A2" /> View source
          </a>
        )}
      </div>
    </div>
  );
};

const FilterBar = ({ sourceFilter, onSource, typeFilter, onType }: { sourceFilter: string; onSource: (v: string) => void; typeFilter: string; onType: (v: string) => void }) => {
  const sources = [{ id: 'all', label: 'All sources' }, { id: 'arxiv', label: 'arXiv' }, { id: 'github', label: 'GitHub' }, { id: 'hn', label: 'HN' }, { id: 'devto', label: 'Dev.to' }, { id: 'blogs', label: 'Blogs' }];
  const types = [{ id: 'all', label: 'All types' }, { id: 'paper', label: 'Papers' }, { id: 'release', label: 'Releases' }, { id: 'discussion', label: 'Discussions' }, { id: 'post', label: 'Posts' }];
  const btn = (id: string, label: string, active: boolean, onClick: () => void, dark?: boolean) => (
    <button key={id} onClick={onClick} style={{ fontSize: 12, padding: '4px 12px', borderRadius: 999, border: '1px solid', borderColor: active ? (dark ? '#0F0F0E' : 'oklch(0.42 0.13 222)') : '#E8E7E4', background: active ? (dark ? '#0F0F0E' : 'oklch(0.94 0.04 222)') : '#fff', color: active ? (dark ? '#fff' : 'oklch(0.42 0.13 222)') : '#6B6A65', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: active ? 600 : 400, transition: 'all 0.12s' }}>{label}</button>
  );
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18, alignItems: 'center' }}>
      <Icon name="filter" size={14} color="#A8A7A2" />
      {sources.map(f => btn(f.id, f.label, sourceFilter === f.id, () => onSource(f.id)))}
      <div style={{ width: 1, height: 16, background: '#E8E7E4', margin: '0 2px' }} />
      {types.map(f => btn(f.id, f.label, typeFilter === f.id, () => onType(f.id), true))}
    </div>
  );
};

const DigestBanner = ({ digest, onView }: { digest: Digest; onView: () => void }) => (
  <div style={{ background: 'linear-gradient(135deg, oklch(0.42 0.13 222) 0%, oklch(0.35 0.15 235) 100%)', borderRadius: 12, padding: '20px 24px', marginBottom: 24, color: '#fff', display: 'flex', alignItems: 'center', gap: 16 }}>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', opacity: 0.7, marginBottom: 4, letterSpacing: '0.06em' }}>
        LATEST DIGEST · {digest.sent_at ? new Date(digest.sent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : digest.week_of}
      </div>
      <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '-0.01em', marginBottom: 4 }}>{digest.subject}</div>
      <div style={{ fontSize: 13, opacity: 0.75 }}>{digest.item_count} items · {digest.filtered_count} filtered out</div>
    </div>
    <button onClick={onView} style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8, color: '#fff', padding: '8px 16px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, transition: 'background 0.15s', whiteSpace: 'nowrap' }}
      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.25)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.15)')}>
      <Icon name="digest" size={14} color="#fff" /> Read digest
    </button>
  </div>
);

export default function FeedPage() {
  const router = useRouter();
  const [sourceFilter, setSourceFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [items, setItems] = useState<ContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [latestDigest, setLatestDigest] = useState<Digest | null>(null);

  const fetchFeed = useCallback(async (source: string, type: string) => {
    setLoading(true);
    try {
      const data = await feedApi.get({
        source: source !== 'all' ? source : undefined,
        content_type: type !== 'all' ? type : undefined,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeed(sourceFilter, typeFilter); }, [sourceFilter, typeFilter, fetchFeed]);

  useEffect(() => {
    digestsApi.list().then(ds => { if (ds.length > 0) setLatestDigest(ds[0]); }).catch(() => {});
  }, []);

  const handleSource = (v: string) => setSourceFilter(v);
  const handleType = (v: string) => setTypeFilter(v);

  return (
    <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 32px' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Your Feed</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>
            {loading ? (
              <span style={{ fontFamily: 'DM Mono, monospace', color: '#A8A7A2' }}>Loading…</span>
            ) : (
              <span style={{ fontFamily: 'DM Mono, monospace' }}>{total} items</span>
            )} scored against your domain profile
          </div>
        </div>
        {latestDigest && <DigestBanner digest={latestDigest} onView={() => router.push('/digest')} />}
        <FilterBar sourceFilter={sourceFilter} onSource={handleSource} typeFilter={typeFilter} onType={handleType} />
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '18px 20px', height: 120, opacity: 0.5 }} />
            ))}
          </div>
        ) : items.length > 0
          ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{items.map(item => <FeedCard key={item.id} item={item} />)}</div>
          : <EmptyState icon="feed" title="No items yet" sub="DeepWave runs the ingestion pipeline every 6 hours. Check back soon — or adjust your source and filter settings." />
        }
      </div>
    </div>
  );
}
