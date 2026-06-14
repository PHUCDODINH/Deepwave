// DeepWave — Weekly Digest Reading View

const { useState } = React;

const DigestItemRow = ({ item, isHero, idx }) => (
  <div style={{
    ...(isHero ? {
      background: 'oklch(0.97 0.025 222)', border: '1.5px solid oklch(0.75 0.08 222)',
      borderRadius: 12, padding: '20px 22px', marginBottom: 10,
    } : {
      borderBottom: '1px solid #F0F0EE', padding: '18px 0', marginBottom: 0,
    })
  }}>
    {isHero && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <Icon name="star" size={13} color="oklch(0.42 0.13 222)" />
        <span style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: 'oklch(0.42 0.13 222)', fontWeight: 700, letterSpacing: '0.06em' }}>IF YOU READ ONE THING THIS WEEK</span>
      </div>
    )}
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      {!isHero && <span style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#C8C7C2', fontWeight: 700, minWidth: 20 }}>{String(idx).padStart(2, '0')}</span>}
      <SourceBadge sourceId={item.sourceId} label={item.source} />
      <TypeIcon type={item.type} />
      <span style={{ flex: 1 }} />
      <RelevanceScore score={item.relevance} />
    </div>
    <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: isHero ? 17 : 15, color: '#0F0F0E', lineHeight: 1.45, marginBottom: 10, letterSpacing: '-0.01em' }}>
      {item.title}
    </div>
    <div style={{ fontSize: 13.5, color: '#4A4A48', lineHeight: 1.7, marginBottom: 10 }}>
      {item.summary}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {item.tags.map(t => <Tag key={t} label={t} />)}
      <span style={{ flex: 1 }} />
      <button style={{ fontSize: 12, color: 'oklch(0.42 0.13 222)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'DM Sans, sans-serif', fontWeight: 500 }}>
        <Icon name="external" size={12} color="oklch(0.42 0.13 222)" /> Read original
      </button>
    </div>
  </div>
);

const DigestView = ({ digest, onBack, allDigests, onSelectDigest }) => {
  const [showNav, setShowNav] = useState(false);
  const heroItem = digest.items.find(i => i.id === digest.heroId);
  const otherItems = digest.items.filter(i => i.id !== digest.heroId);

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: '#F7F7F5' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 32px 64px' }}>

        {/* Breadcrumb nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, color: '#6B6A65', fontSize: 13, fontFamily: 'DM Sans, sans-serif', padding: 0 }}>
            <Icon name="chevronLeft" size={14} color="#6B6A65" /> Digest Archive
          </button>
          <span style={{ color: '#E8E7E4' }}>/</span>
          <span style={{ fontSize: 13, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{digest.weekShort}</span>

          {/* Digest switcher */}
          <span style={{ flex: 1 }} />
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowNav(v => !v)} style={{
              background: '#fff', border: '1px solid #E8E7E4', borderRadius: 7, padding: '5px 12px',
              fontSize: 12, color: '#6B6A65', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
              display: 'flex', alignItems: 'center', gap: 4,
            }}>
              Browse digests <Icon name="chevronDown" size={12} color="#6B6A65" />
            </button>
            {showNav && (
              <div style={{ position: 'absolute', right: 0, top: '110%', background: '#fff', border: '1px solid #E8E7E4', borderRadius: 10, padding: 6, minWidth: 260, zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}>
                {allDigests.map((d, i) => (
                  <button key={i} onClick={() => { onSelectDigest(d); setShowNav(false); }} style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', borderRadius: 7,
                    background: d.week === digest.week ? 'oklch(0.94 0.04 222)' : 'transparent',
                    border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
                  }}>
                    <div style={{ fontSize: 12, fontFamily: 'DM Mono, monospace', color: '#A8A7A2' }}>{d.week}</div>
                    <div style={{ fontSize: 13, color: '#0F0F0E', fontWeight: 500, marginTop: 1 }}>{d.subject.slice(0, 48)}…</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Digest header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 8, letterSpacing: '0.06em' }}>{digest.week.toUpperCase()} · SENT {digest.sentAt}</div>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 24, fontWeight: 700, color: '#0F0F0E', margin: '0 0 16px', lineHeight: 1.3, letterSpacing: '-0.03em' }}>
            {digest.subject}
          </h1>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 20, padding: '12px 0', borderTop: '1px solid #E8E7E4', borderBottom: '1px solid #E8E7E4' }}>
            {[
              { label: 'Items covered', value: digest.items.length },
              { label: 'Items filtered', value: digest.filteredCount },
              { label: 'Sources', value: [...new Set(digest.items.map(i => i.source))].length },
            ].map(stat => (
              <div key={stat.label}>
                <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 18, fontWeight: 700, color: '#0F0F0E' }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Opening synthesis */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', letterSpacing: '0.08em', marginBottom: 12 }}>THIS WEEK IN BRIEF</div>
          <p style={{ fontSize: 15, color: '#2A2A28', lineHeight: 1.75, margin: 0, borderLeft: '3px solid oklch(0.42 0.13 222)', paddingLeft: 16 }}>
            {digest.opening}
          </p>
        </div>

        {/* Hero item */}
        {heroItem && (
          <div style={{ marginBottom: 32 }}>
            <DigestItemRow item={heroItem} isHero={true} />
          </div>
        )}

        {/* Remaining items */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', letterSpacing: '0.08em', marginBottom: 16 }}>
            TOP {otherItems.length} THIS WEEK
          </div>
          {otherItems.map((item, i) => (
            <DigestItemRow key={item.id} item={item} isHero={false} idx={i + 1} />
          ))}
        </div>

        {/* What was filtered */}
        <div style={{ background: '#F4F4F2', borderRadius: 10, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', letterSpacing: '0.06em', marginBottom: 4 }}>NOISE FILTERED</div>
          <div style={{ fontSize: 13, color: '#6B6A65', lineHeight: 1.6 }}>{digest.filteredReason}</div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { DigestView });
