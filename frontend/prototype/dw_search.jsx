// DeepWave — Search Screen

const { useState, useRef, useEffect } = React;

const highlight = (text, query) => {
  if (!query.trim()) return text;
  const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(re);
  return parts.map((p, i) =>
    re.test(p) ? <mark key={i} style={{ background: 'oklch(0.93 0.06 80)', color: '#0F0F0E', borderRadius: 2, padding: '0 1px' }}>{p}</mark> : p
  );
};

const SearchResultCard = ({ item, query }) => (
  <div style={{
    background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '16px 20px',
    transition: 'box-shadow 0.15s',
  }}
    onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'}
    onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
  >
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
      <SourceBadge sourceId={item.sourceId} label={item.source} />
      <TypeIcon type={item.type} />
      <span style={{ flex: 1 }} />
      <RelevanceScore score={item.relevance} />
      <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{item.date}</span>
    </div>
    <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', lineHeight: 1.45, marginBottom: 8, letterSpacing: '-0.01em' }}>
      {highlight(item.title, query)}
    </div>
    <div style={{ fontSize: 13, color: '#6B6A65', lineHeight: 1.65, marginBottom: 8 }}>
      {highlight(item.summary, query)}
    </div>
    <div style={{ display: 'flex', gap: 6 }}>
      {item.tags.map(t => <Tag key={t} label={t} />)}
    </div>
  </div>
);

const SearchScreen = () => {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = submitted.trim().length > 0
    ? DW_FEED_ITEMS.filter(item =>
        item.title.toLowerCase().includes(submitted.toLowerCase()) ||
        item.summary.toLowerCase().includes(submitted.toLowerCase()) ||
        item.tags.some(t => t.toLowerCase().includes(submitted.toLowerCase()))
      )
    : [];

  const suggestions = ['KV cache', 'vLLM', 'speculative decoding', 'FlashAttention', 'CUDA', 'on-device inference'];

  const doSearch = (q) => { setQuery(q); setSubmitted(q); };

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: '#F7F7F5' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 32px' }}>

        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Search</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>Full-text search across all stored items in your domain.</div>
        </div>

        {/* Search bar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 0,
          background: '#fff', border: `1.5px solid ${focused ? 'oklch(0.42 0.13 222)' : '#E8E7E4'}`,
          borderRadius: 12, padding: '0 16px', marginBottom: 16,
          transition: 'border-color 0.15s', boxShadow: focused ? '0 0 0 3px oklch(0.94 0.04 222)' : 'none',
        }}>
          <Icon name="search" size={18} color="#A8A7A2" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={e => e.key === 'Enter' && doSearch(query)}
            placeholder="Search papers, releases, discussions…"
            style={{
              flex: 1, border: 'none', outline: 'none', padding: '14px 12px',
              fontSize: 15, fontFamily: 'DM Sans, sans-serif', color: '#0F0F0E',
              background: 'transparent',
            }}
          />
          {query && (
            <button onClick={() => { setQuery(''); setSubmitted(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A8A7A2', padding: 4 }}>
              <Icon name="x" size={14} color="#A8A7A2" />
            </button>
          )}
          <button onClick={() => doSearch(query)} style={{
            background: 'oklch(0.42 0.13 222)', color: '#fff', border: 'none', borderRadius: 8,
            padding: '7px 16px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 13,
            marginLeft: 8, flexShrink: 0,
          }}>Search</button>
        </div>

        {/* Suggestions (shown before search) */}
        {!submitted && (
          <div>
            <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 10, letterSpacing: '0.06em' }}>SUGGESTED SEARCHES</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 40 }}>
              {suggestions.map(s => (
                <button key={s} onClick={() => doSearch(s)} style={{
                  fontSize: 13, padding: '6px 14px', borderRadius: 999, border: '1px solid #E8E7E4',
                  background: '#fff', color: '#444', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
                  transition: 'all 0.12s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#F4F4F2'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#fff'; }}
                >{s}</button>
              ))}
            </div>
            <EmptyState icon="search" title="Search your intelligence archive" sub="Everything DeepWave has collected for your domain is searchable here — papers, releases, discussions, and posts." />
          </div>
        )}

        {/* Results */}
        {submitted && (
          <div>
            <div style={{ fontSize: 13, color: '#6B6A65', marginBottom: 16 }}>
              {results.length > 0
                ? <><strong style={{ color: '#0F0F0E' }}>{results.length} result{results.length !== 1 ? 's' : ''}</strong> for "{submitted}"</>
                : <>No results for "<strong>{submitted}</strong>"</>
              }
            </div>
            {results.length > 0
              ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {results.map(item => <SearchResultCard key={item.id} item={item} query={submitted} />)}
                </div>
              : <EmptyState
                  icon="search"
                  title="No matching items"
                  sub="Try different keywords, or check back after the next pipeline run — new items are added every 6 hours."
                  action={<Btn variant="secondary" size="sm" onClick={() => { setQuery(''); setSubmitted(''); }}>Clear search</Btn>}
                />
            }
          </div>
        )}
      </div>
    </div>
  );
};

Object.assign(window, { SearchScreen });
