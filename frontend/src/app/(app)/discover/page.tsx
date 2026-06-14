'use client';

import { useEffect, useState } from 'react';
import { Icon, Btn, EmptyState } from '@/components/ui';
import ResearchCard from '@/components/research/ResearchCard';
import PaperModal from '@/components/research/PaperModal';
import { items as itemsApi, projects as projectsApi, type ContentItem, type Project } from '@/lib/api';

const ACCENT = 'oklch(0.42 0.13 222)';

const EXAMPLE = 'We propose a method to reduce KV-cache memory in transformer inference using low-rank attention approximation, enabling larger batch sizes for LLM serving on a single GPU.';

export default function DiscoverPage() {
  const [text, setText] = useState('');
  const [results, setResults] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [active, setActive] = useState<ContentItem | null>(null);

  useEffect(() => { projectsApi.list().then(setProjects).catch(() => {}); }, []);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true); setError(''); setSearched(true);
    try { setResults((await itemsApi.discover(text, { limit: 20, days: 120 })).items); }
    catch (e) { setError((e as Error).message); setResults([]); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px' }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Discover</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>Paste a draft abstract, idea, or research question — get the most relevant recent papers by meaning, not keywords.</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: 18, marginBottom: 24 }}>
          <textarea value={text} onChange={e => setText(e.target.value)}
            placeholder="Describe what you're working on…"
            rows={5}
            style={{ width: '100%', border: 'none', outline: 'none', resize: 'vertical', fontSize: 14, fontFamily: 'DM Sans, sans-serif', color: '#0F0F0E', lineHeight: 1.6, boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, borderTop: '1px solid #F0F0EE', paddingTop: 12 }}>
            <button onClick={() => setText(EXAMPLE)} style={{ fontSize: 12, color: ACCENT, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Try an example</button>
            <span style={{ flex: 1 }} />
            <Btn onClick={run} disabled={loading || !text.trim()} icon="discover">{loading ? 'Searching…' : 'Find papers'}</Btn>
          </div>
        </div>

        {error && <div style={{ fontSize: 13, color: '#C92A2A', background: '#FFF0F0', padding: 12, borderRadius: 8, marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3].map(i => <div key={i} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, height: 110, opacity: 0.5 }} />)}</div>
        ) : results.length > 0 ? (
          <>
            <div style={{ fontSize: 12, color: '#A8A7A2', fontFamily: 'DM Mono, monospace', marginBottom: 12 }}>{results.length} papers ranked by semantic relevance</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {results.map(it => <ResearchCard key={it.id} item={it} onOpen={() => setActive(it)} />)}
            </div>
          </>
        ) : searched ? (
          <EmptyState icon="discover" title="No matches found" sub="Try broadening your description or widening the time window." />
        ) : (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: '#A8A7A2' }}>
            <Icon name="discover" size={28} color="#D4D3CE" />
            <div style={{ fontSize: 13, marginTop: 12 }}>Your semantic search results will appear here.</div>
          </div>
        )}
      </div>

      {active && <PaperModal item={active} projects={projects} onClose={() => setActive(null)} />}
    </div>
  );
}
