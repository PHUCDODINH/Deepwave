'use client';

import { useState } from 'react';
import { Icon, SourceBadge, Btn } from '@/components/ui';
import { items as itemsApi, projects as projectsApi, type ContentItem, type Project, type ExtractResult } from '@/lib/api';

const ACCENT = 'oklch(0.42 0.13 222)';
const SOURCE_LABELS: Record<string, string> = { arxiv: 'arXiv', github: 'GitHub', hackernews: 'HN', hn: 'HN', devto: 'Dev.to', blogs: 'Blogs' };

type Tab = 'summary' | 'ask' | 'extract' | 'cite';

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '';

export default function PaperModal({
  item, projects = [], currentProjectId, onClose, onSaved,
}: {
  item: ContentItem;
  projects?: Project[];
  currentProjectId?: string;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [tab, setTab] = useState<Tab>('summary');

  // Ask
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);

  // Extract
  const [extract, setExtract] = useState<ExtractResult | null>(null);
  const [extracting, setExtracting] = useState(false);

  // Cite
  const [citeFmt, setCiteFmt] = useState<'bibtex' | 'ris'>('bibtex');
  const [cite, setCite] = useState('');
  const [copied, setCopied] = useState(false);

  // Save / relate
  const [saveTo, setSaveTo] = useState(currentProjectId ?? (projects[0]?.id ?? ''));
  const [note, setNote] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [relating, setRelating] = useState(false);
  const [relevance, setRelevance] = useState('');

  const ask = async () => {
    if (!question.trim()) return;
    setAsking(true); setAnswer('');
    try { setAnswer((await itemsApi.ask(item.id, question)).answer); }
    catch (e) { setAnswer('Error: ' + (e as Error).message); }
    finally { setAsking(false); }
  };

  const runExtract = async () => {
    setExtracting(true);
    try { setExtract(await itemsApi.extract(item.id)); }
    catch { setExtract(null); }
    finally { setExtracting(false); }
  };

  const loadCite = async (fmt: 'bibtex' | 'ris') => {
    setCiteFmt(fmt); setCopied(false);
    try { setCite(await itemsApi.cite(item.id, fmt)); }
    catch { setCite('Could not load citation'); }
  };

  const copyCite = () => { navigator.clipboard.writeText(cite); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const save = async () => {
    if (!saveTo) { setSaveMsg('Create a project first'); return; }
    try {
      await projectsApi.save(saveTo, item.id, note || undefined);
      setSaveMsg('Saved ✓'); setNote(''); onSaved?.();
      setTimeout(() => setSaveMsg(''), 2000);
    } catch (e) { setSaveMsg((e as Error).message); }
  };

  const relate = async () => {
    if (!saveTo) return;
    setRelating(true); setRelevance('');
    try { setRelevance((await itemsApi.relate(item.id, saveTo)).relevance); }
    catch (e) { setRelevance('Error: ' + (e as Error).message); }
    finally { setRelating(false); }
  };

  const tabBtn = (id: Tab, label: string, icon: string, onSel?: () => void) => (
    <button onClick={() => { setTab(id); onSel?.(); }} style={{
      display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: 13, cursor: 'pointer',
      background: 'none', border: 'none', borderBottom: '2px solid', borderColor: tab === id ? ACCENT : 'transparent',
      color: tab === id ? ACCENT : '#6B6A65', fontFamily: 'DM Sans, sans-serif', fontWeight: tab === id ? 600 : 400,
    }}>
      <Icon name={icon} size={14} color={tab === id ? ACCENT : '#6B6A65'} /> {label}
    </button>
  );

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,15,14,0.4)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '5vh 20px', overflowY: 'auto' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 720, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
        {/* Header */}
        <div style={{ padding: '22px 26px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <SourceBadge sourceId={item.source} label={SOURCE_LABELS[item.source] ?? item.source} />
            <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>{fmtDate(item.published_at)}</span>
            {typeof item.citation_count === 'number' && (
              <span style={{ fontSize: 11, color: '#A05C00', background: '#FFF8EC', padding: '2px 7px', borderRadius: 4, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>
                {item.citation_count} citations
              </span>
            )}
            {typeof item.similarity === 'number' && (
              <span style={{ fontSize: 11, color: ACCENT, background: 'oklch(0.94 0.04 222)', padding: '2px 7px', borderRadius: 4, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>
                {Math.round(item.similarity * 100)}% match
              </span>
            )}
            <span style={{ flex: 1 }} />
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}><Icon name="x" size={18} color="#A8A7A2" /></button>
          </div>
          <h2 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 19, color: '#0F0F0E', margin: '0 0 8px', lineHeight: 1.35, letterSpacing: '-0.01em' }}>{item.title}</h2>
          {item.authors && item.authors.length > 0 && (
            <div style={{ fontSize: 12.5, color: '#6B6A65', marginBottom: 8 }}>
              {item.authors.slice(0, 6).join(', ')}{item.authors.length > 6 ? ` +${item.authors.length - 6}` : ''}
            </div>
          )}
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12.5, color: ACCENT, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 14 }}>
              <Icon name="external" size={12} color={ACCENT} /> View original
            </a>
          )}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '6px 18px 0', borderBottom: '1px solid #E8E7E4' }}>
          {tabBtn('summary', 'Summary', 'feed')}
          {tabBtn('ask', 'Ask', 'ask')}
          {tabBtn('extract', 'Extract', 'extract', () => { if (!extract) runExtract(); })}
          {tabBtn('cite', 'Cite', 'cite', () => { if (!cite) loadCite('bibtex'); })}
        </div>

        {/* Body */}
        <div style={{ padding: '20px 26px', minHeight: 180 }}>
          {tab === 'summary' && (
            <p style={{ fontSize: 14, color: '#4A4A48', lineHeight: 1.7, margin: 0 }}>
              {item.summary || item.abstract || 'No summary available.'}
            </p>
          )}

          {tab === 'ask' && (
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === 'Enter' && ask()}
                  placeholder="Ask anything about this paper…"
                  style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1px solid #E8E7E4', fontSize: 13.5, fontFamily: 'DM Sans, sans-serif', outline: 'none' }} />
                <Btn onClick={ask} disabled={asking} size="sm">{asking ? 'Thinking…' : 'Ask'}</Btn>
              </div>
              {answer && <div style={{ fontSize: 13.5, color: '#4A4A48', lineHeight: 1.7, background: '#F7F7F5', borderRadius: 8, padding: 14 }}>{answer}</div>}
              {!answer && !asking && <div style={{ fontSize: 12.5, color: '#A8A7A2' }}>Answers are grounded only in the paper&apos;s abstract.</div>}
            </div>
          )}

          {tab === 'extract' && (
            extracting ? <div style={{ fontSize: 13, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}>Extracting…</div>
            : extract ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Section title="Contributions"><ul style={ulStyle}>{extract.contributions.map((c, i) => <li key={i} style={liStyle}>{c}</li>)}</ul></Section>
                <Section title="Method"><p style={{ ...liStyle, margin: 0 }}>{extract.method || '—'}</p></Section>
                <Section title="Datasets">{extract.datasets.length ? <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{extract.datasets.map((d, i) => <span key={i} style={chip}>{d}</span>)}</div> : <span style={{ color: '#A8A7A2', fontSize: 13 }}>Not stated</span>}</Section>
                <Section title="Limitations"><ul style={ulStyle}>{extract.limitations.map((c, i) => <li key={i} style={liStyle}>{c}</li>)}</ul></Section>
              </div>
            ) : <div style={{ fontSize: 13, color: '#A8A7A2' }}>Could not extract.</div>
          )}

          {tab === 'cite' && (
            <div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, alignItems: 'center' }}>
                {(['bibtex', 'ris'] as const).map(f => (
                  <button key={f} onClick={() => loadCite(f)} style={{ fontSize: 12, padding: '4px 12px', borderRadius: 999, border: '1px solid', borderColor: citeFmt === f ? ACCENT : '#E8E7E4', background: citeFmt === f ? 'oklch(0.94 0.04 222)' : '#fff', color: citeFmt === f ? ACCENT : '#6B6A65', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: citeFmt === f ? 600 : 400, textTransform: 'uppercase' }}>{f}</button>
                ))}
                <span style={{ flex: 1 }} />
                <Btn onClick={copyCite} variant="secondary" size="sm" icon={copied ? 'check' : 'cite'}>{copied ? 'Copied' : 'Copy'}</Btn>
              </div>
              <pre style={{ background: '#0F0F0E', color: '#E8E7E4', padding: 16, borderRadius: 8, fontSize: 12, fontFamily: 'DM Mono, monospace', overflowX: 'auto', margin: 0, whiteSpace: 'pre-wrap' }}>{cite || 'Loading…'}</pre>
            </div>
          )}
        </div>

        {/* Footer: save to project + relate */}
        <div style={{ borderTop: '1px solid #E8E7E4', padding: '14px 26px', background: '#FAFAF9', borderRadius: '0 0 14px 14px' }}>
          {projects.length === 0 ? (
            <div style={{ fontSize: 12.5, color: '#A8A7A2' }}>Create a project to save papers and get relevance analysis.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={saveTo} onChange={e => setSaveTo(e.target.value)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #E8E7E4', fontSize: 13, fontFamily: 'DM Sans, sans-serif', background: '#fff' }}>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="note (optional)" style={{ flex: 1, minWidth: 120, padding: '7px 10px', borderRadius: 8, border: '1px solid #E8E7E4', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }} />
                <Btn onClick={save} size="sm" icon="bookmark">Save</Btn>
                <Btn onClick={relate} variant="secondary" size="sm" disabled={relating}>{relating ? 'Analyzing…' : 'Relate to project'}</Btn>
                {saveMsg && <span style={{ fontSize: 12.5, color: ACCENT, fontWeight: 600 }}>{saveMsg}</span>}
              </div>
              {relevance && <div style={{ fontSize: 13, color: '#4A4A48', lineHeight: 1.65, background: '#F0F4FF', borderRadius: 8, padding: 12 }}>{relevance}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const ulStyle: React.CSSProperties = { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 };
const liStyle: React.CSSProperties = { fontSize: 13.5, color: '#4A4A48', lineHeight: 1.6 };
const chip: React.CSSProperties = { fontSize: 12, padding: '3px 9px', borderRadius: 999, background: '#F0F0EE', color: '#444', fontFamily: 'DM Mono, monospace', border: '1px solid #E8E7E4' };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{title}</div>
    {children}
  </div>
);
