// DeepWave — Dashboard / Feed View

const { useState } = React;

const FeedCard = ({ item, onOpen }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      style={{
        background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12,
        padding: '18px 20px', transition: 'box-shadow 0.15s',
        cursor: 'pointer',
      }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <SourceBadge sourceId={item.sourceId} label={item.source} />
        <TypeIcon type={item.type} />
        <span style={{ flex: 1 }} />
        <RelevanceScore score={item.relevance} />
        <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{item.date}</span>
      </div>

      {/* Title */}
      <div
        onClick={() => onOpen(item)}
        style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', lineHeight: 1.45, marginBottom: 10, letterSpacing: '-0.01em' }}
      >
        {item.title}
      </div>

      {/* AI Summary */}
      <div style={{ fontSize: 13.5, color: '#4A4A48', lineHeight: 1.65, marginBottom: 12 }}>
        {expanded ? item.summary : item.summary.slice(0, 160) + (item.summary.length > 160 ? '…' : '')}
        {item.summary.length > 160 && (
          <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }} style={{ marginLeft: 4, fontSize: 12, color: 'oklch(0.42 0.13 222)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', padding: 0, fontWeight: 500 }}>
            {expanded ? 'less' : 'more'}
          </button>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {item.tags.map(t => <Tag key={t} label={t} />)}
        <span style={{ flex: 1 }} />
        <button style={{ fontSize: 12, color: '#A8A7A2', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'DM Sans, sans-serif' }}>
          <Icon name="external" size={12} color="#A8A7A2" /> View source
        </button>
      </div>

      {item.heroItem && (
        <div style={{ marginTop: 10, padding: '6px 10px', background: 'oklch(0.94 0.04 222)', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Icon name="star" size={11} color="oklch(0.42 0.13 222)" />
          <span style={{ fontSize: 11, color: 'oklch(0.42 0.13 222)', fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>IN THIS WEEK'S DIGEST</span>
        </div>
      )}
    </div>
  );
};

const FilterBar = ({ activeFilter, onFilter, typeFilter, onTypeFilter }) => {
  const sourceFilters = [
    { id: 'all', label: 'All sources' },
    { id: 'arxiv', label: 'arXiv' },
    { id: 'github', label: 'GitHub' },
    { id: 'hn', label: 'HN' },
    { id: 'devto', label: 'Dev.to' },
    { id: 'blogs', label: 'Blogs' },
  ];
  const typeFilters = [
    { id: 'all', label: 'All types' },
    { id: 'paper', label: 'Papers' },
    { id: 'release', label: 'Releases' },
    { id: 'discussion', label: 'Discussions' },
    { id: 'post', label: 'Posts' },
  ];
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18, alignItems: 'center' }}>
      <Icon name="filter" size={14} color="#A8A7A2" />
      {sourceFilters.map(f => (
        <button key={f.id} onClick={() => onFilter(f.id)} style={{
          fontSize: 12, padding: '4px 12px', borderRadius: 999, border: '1px solid',
          borderColor: activeFilter === f.id ? 'oklch(0.42 0.13 222)' : '#E8E7E4',
          background: activeFilter === f.id ? 'oklch(0.94 0.04 222)' : '#fff',
          color: activeFilter === f.id ? 'oklch(0.42 0.13 222)' : '#6B6A65',
          cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: activeFilter === f.id ? 600 : 400, transition: 'all 0.12s',
        }}>{f.label}</button>
      ))}
      <div style={{ width: 1, height: 16, background: '#E8E7E4', margin: '0 2px' }} />
      {typeFilters.map(f => (
        <button key={f.id} onClick={() => onTypeFilter(f.id)} style={{
          fontSize: 12, padding: '4px 12px', borderRadius: 999, border: '1px solid',
          borderColor: typeFilter === f.id ? '#0F0F0E' : '#E8E7E4',
          background: typeFilter === f.id ? '#0F0F0E' : '#fff',
          color: typeFilter === f.id ? '#fff' : '#6B6A65',
          cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: typeFilter === f.id ? 600 : 400, transition: 'all 0.12s',
        }}>{f.label}</button>
      ))}
    </div>
  );
};

const DigestBanner = ({ digest, onView }) => (
  <div style={{
    background: 'linear-gradient(135deg, oklch(0.42 0.13 222) 0%, oklch(0.35 0.15 235) 100%)',
    borderRadius: 12, padding: '20px 24px', marginBottom: 24, color: '#fff',
    display: 'flex', alignItems: 'center', gap: 16,
  }}>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', opacity: 0.7, marginBottom: 4, letterSpacing: '0.06em' }}>LATEST DIGEST · {digest.sentAt}</div>
      <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '-0.01em', marginBottom: 4 }}>{digest.subject}</div>
      <div style={{ fontSize: 13, opacity: 0.75 }}>{digest.items.length} items · {digest.filteredCount} filtered out</div>
    </div>
    <button onClick={onView} style={{
      background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8,
      color: '#fff', padding: '8px 16px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
      fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
      transition: 'background 0.15s', whiteSpace: 'nowrap',
    }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
    >
      <Icon name="digest" size={14} color="#fff" /> Read digest
    </button>
  </div>
);

const Dashboard = ({ onOpenDigest, onOpenItem }) => {
  const [sourceFilter, setSourceFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const items = DW_FEED_ITEMS.filter(item => {
    const srcOk = sourceFilter === 'all' || item.sourceId === sourceFilter;
    const typeOk = typeFilter === 'all' || item.type === typeFilter;
    return srcOk && typeOk;
  });

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: '#F7F7F5' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 32px' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Your Feed</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>
            <span style={{ fontFamily: 'DM Mono, monospace' }}>{DW_FEED_ITEMS.length} items</span> this week · scored against <strong>LLM inference & optimization</strong>
          </div>
        </div>

        {/* Digest banner */}
        <DigestBanner digest={DW_DIGESTS[0]} onView={() => onOpenDigest(DW_DIGESTS[0])} />

        {/* Filters */}
        <FilterBar activeFilter={sourceFilter} onFilter={setSourceFilter} typeFilter={typeFilter} onTypeFilter={setTypeFilter} />

        {/* Feed */}
        {items.length > 0
          ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map(item => <FeedCard key={item.id} item={item} onOpen={onOpenItem} />)}
            </div>
          : <EmptyState icon="feed" title="No items match these filters" sub="Try removing a filter or check back after the next pipeline run (every 6 hours)." />
        }
      </div>
    </div>
  );
};

// ── Digest Archive Tab ────────────────────────────────────────────────────────
const DigestArchive = ({ onOpenDigest }) => (
  <div style={{ flex: 1, overflowY: 'auto', background: '#F7F7F5' }}>
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 32px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Digest Archive</h1>
        <div style={{ fontSize: 13, color: '#6B6A65' }}>All past digests, in order.</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {DW_DIGESTS.map((d, i) => (
          <div key={i} onClick={() => onOpenDigest(d)} style={{
            background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '18px 22px',
            cursor: 'pointer', transition: 'box-shadow 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'}
            onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2' }}>{d.week}</span>
              {i === 0 && <span style={{ fontSize: 10, background: 'oklch(0.94 0.04 222)', color: 'oklch(0.42 0.13 222)', padding: '2px 7px', borderRadius: 999, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>LATEST</span>}
            </div>
            <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', marginBottom: 6, letterSpacing: '-0.01em' }}>{d.subject}</div>
            <div style={{ fontSize: 13, color: '#6B6A65' }}>{d.items.length} items · Sent {d.sentAt}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

Object.assign(window, { Dashboard, DigestArchive });
