'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@/components/ui';
import { digests as digestsApi, type Digest } from '@/lib/api';

const DigestReader = ({ digest, allDigests, onSelect, onBack }: { digest: Digest; allDigests: Digest[]; onSelect: (d: Digest) => void; onBack: () => void }) => {
  const [showNav, setShowNav] = useState(false);

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 32px 64px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, color: '#6B6A65', fontSize: 13, fontFamily: 'DM Sans, sans-serif', padding: 0 }}>
          <Icon name="chevronLeft" size={14} color="#6B6A65" /> Digest Archive
        </button>
        <span style={{ color: '#E8E7E4' }}>/</span>
        <span style={{ fontSize: 13, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{digest.week_of}</span>
        <span style={{ flex: 1 }} />
        {allDigests.length > 1 && (
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowNav(v => !v)} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 7, padding: '5px 12px', fontSize: 12, color: '#6B6A65', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', display: 'flex', alignItems: 'center', gap: 4 }}>
              Browse digests <Icon name="chevronDown" size={12} color="#6B6A65" />
            </button>
            {showNav && (
              <div style={{ position: 'absolute', right: 0, top: '110%', background: '#fff', border: '1px solid #E8E7E4', borderRadius: 10, padding: 6, minWidth: 260, zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}>
                {allDigests.map(d => (
                  <button key={d.id} onClick={() => { onSelect(d); setShowNav(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', borderRadius: 7, background: d.id === digest.id ? 'oklch(0.94 0.04 222)' : 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
                    <div style={{ fontSize: 12, fontFamily: 'DM Mono, monospace', color: '#A8A7A2' }}>{d.week_of}</div>
                    <div style={{ fontSize: 13, color: '#0F0F0E', fontWeight: 500, marginTop: 1 }}>{d.subject.slice(0, 48)}{d.subject.length > 48 ? '…' : ''}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 8, letterSpacing: '0.06em' }}>
          {digest.week_of.toUpperCase()} · {digest.sent_at ? `SENT ${new Date(digest.sent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'NOT YET SENT'}
        </div>
        <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 24, fontWeight: 700, color: '#0F0F0E', margin: '0 0 16px', lineHeight: 1.3, letterSpacing: '-0.03em' }}>{digest.subject}</h1>
        <div style={{ display: 'flex', gap: 20, padding: '12px 0', borderTop: '1px solid #E8E7E4', borderBottom: '1px solid #E8E7E4' }}>
          {[{ label: 'Items covered', value: digest.item_count }, { label: 'Items filtered', value: digest.filtered_count }].map(stat => (
            <div key={stat.label}>
              <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 18, fontWeight: 700, color: '#0F0F0E' }}>{stat.value}</div>
              <div style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {digest.opening && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', letterSpacing: '0.08em', marginBottom: 12 }}>THIS WEEK IN BRIEF</div>
          <p style={{ fontSize: 15, color: '#2A2A28', lineHeight: 1.75, margin: 0, borderLeft: '3px solid oklch(0.42 0.13 222)', paddingLeft: 16 }}>{digest.opening}</p>
        </div>
      )}

      {digest.body_html ? (
        <div
          style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, lineHeight: 1.7, color: '#2A2A28' }}
          dangerouslySetInnerHTML={{ __html: digest.body_html }}
        />
      ) : (
        <div style={{ padding: '24px', background: '#F4F4F2', borderRadius: 10, fontSize: 14, color: '#6B6A65', fontFamily: 'DM Sans, sans-serif' }}>
          Digest content not available.
        </div>
      )}
    </div>
  );
};

export default function DigestPage() {
  const [digests, setDigests] = useState<Digest[]>([]);
  const [selected, setSelected] = useState<Digest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    digestsApi.list()
      .then(ds => setDigests(ds))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (selected) {
    return (
      <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
        <DigestReader digest={selected} allDigests={digests} onSelect={setSelected} onBack={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 32px' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Digest Archive</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>All past digests, in order.</div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2].map(i => <div key={i} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '18px 22px', height: 80, opacity: 0.5 }} />)}
          </div>
        ) : digests.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '40px 32px', textAlign: 'center' }}>
            <div style={{ fontSize: 14, color: '#6B6A65', fontFamily: 'DM Sans, sans-serif', marginBottom: 6 }}>No digests yet</div>
            <div style={{ fontSize: 13, color: '#A8A7A2' }}>Your first digest will arrive on Sunday at 8am.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {digests.map((d, i) => (
              <div key={d.id} onClick={() => setSelected(d)} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '18px 22px', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)')}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2' }}>{d.week_of}</span>
                  {i === 0 && <span style={{ fontSize: 10, background: 'oklch(0.94 0.04 222)', color: 'oklch(0.42 0.13 222)', padding: '2px 7px', borderRadius: 999, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>LATEST</span>}
                </div>
                <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', marginBottom: 6, letterSpacing: '-0.01em' }}>{d.subject}</div>
                <div style={{ fontSize: 13, color: '#6B6A65' }}>
                  {d.item_count} items · {d.sent_at ? `Sent ${new Date(d.sent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'Not yet sent'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
