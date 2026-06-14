'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Icon, Btn, EmptyState, SourceBadge } from '@/components/ui';
import ResearchCard from '@/components/research/ResearchCard';
import PaperModal from '@/components/research/PaperModal';
import { projects as projectsApi, type Project, type ContentItem, type SavedItem } from '@/lib/api';

const ACCENT = 'oklch(0.42 0.13 222)';
const SOURCE_LABELS: Record<string, string> = { arxiv: 'arXiv', github: 'GitHub', hackernews: 'HN', hn: 'HN', devto: 'Dev.to', blogs: 'Blogs' };

function SavedRow({ projectId, saved, onChange }: { projectId: string; saved: SavedItem; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(saved.notes ?? '');
  const save = async () => { await projectsApi.updateNote(projectId, saved.id, note); setEditing(false); onChange(); };
  const remove = async () => { await projectsApi.unsave(projectId, saved.id); onChange(); };
  return (
    <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <SourceBadge sourceId={saved.item.source} label={SOURCE_LABELS[saved.item.source] ?? saved.item.source} />
        <span style={{ flex: 1 }} />
        <button onClick={remove} title="Remove" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}><Icon name="trash" size={14} color="#C0C0BC" /></button>
      </div>
      <a href={saved.item.url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 14.5, color: '#0F0F0E', lineHeight: 1.45, textDecoration: 'none', display: 'block', marginBottom: 8 }}>{saved.item.title}</a>
      {editing ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={note} onChange={e => setNote(e.target.value)} autoFocus placeholder="Your note…"
            style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid #E8E7E4', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }} />
          <Btn onClick={save} size="sm">Save</Btn>
        </div>
      ) : (
        <div onClick={() => setEditing(true)} style={{ cursor: 'pointer', fontSize: 13, color: saved.notes ? '#4A4A48' : '#A8A7A2', background: '#FAFAF9', borderRadius: 8, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="extract" size={12} color="#A8A7A2" /> {saved.notes || 'Add a note…'}
        </div>
      )}
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [tab, setTab] = useState<'feed' | 'saved'>('feed');
  const [feed, setFeed] = useState<ContentItem[]>([]);
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<ContentItem | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadProject = useCallback(async () => {
    try {
      const all = await projectsApi.list();
      const p = all.find(x => x.id === id);
      if (!p) { setNotFound(true); return; }
      setProject(p);
    } catch { setNotFound(true); }
  }, [id]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try { setFeed((await projectsApi.feed(id, { limit: 25, days: 120 })).items); }
    catch { setFeed([]); }
    finally { setLoading(false); }
  }, [id]);

  const loadSaved = useCallback(async () => { try { setSaved(await projectsApi.saved(id)); } catch { setSaved([]); } }, [id]);

  useEffect(() => { loadProject(); loadFeed(); loadSaved(); }, [loadProject, loadFeed, loadSaved]);

  const del = async () => {
    if (!confirm('Delete this project and its saved library?')) return;
    await projectsApi.remove(id); router.push('/projects');
  };

  if (notFound) return <div style={{ padding: 40 }}><EmptyState icon="projects" title="Project not found" sub="It may have been deleted." action={<Btn onClick={() => router.push('/projects')}>Back to projects</Btn>} /></div>;

  return (
    <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 32px' }}>
        <button onClick={() => router.push('/projects')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B6A65', fontSize: 13, display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'DM Sans, sans-serif', marginBottom: 16, padding: 0 }}>
          <Icon name="chevronLeft" size={14} color="#6B6A65" /> Projects
        </button>

        {project && (
          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <h1 style={{ flex: 1, fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 23, color: '#0F0F0E', margin: '0 0 8px', letterSpacing: '-0.02em' }}>{project.title}</h1>
              <button onClick={del} title="Delete project" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, marginTop: 4 }}><Icon name="trash" size={16} color="#C0C0BC" /></button>
            </div>
            {project.description && <p style={{ fontSize: 13.5, color: '#6B6A65', lineHeight: 1.65, margin: '0 0 12px' }}>{project.description}</p>}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {project.keywords.map(k => <span key={k} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: '#F0F0EE', color: '#444', fontFamily: 'DM Mono, monospace' }}>{k}</span>)}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #E8E7E4', marginBottom: 20 }}>
          {([['feed', 'Relevant feed'], ['saved', `Saved (${saved.length})`]] as const).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 16px', fontSize: 13.5, cursor: 'pointer', background: 'none', border: 'none', borderBottom: '2px solid', borderColor: tab === t ? ACCENT : 'transparent', color: tab === t ? ACCENT : '#6B6A65', fontFamily: 'DM Sans, sans-serif', fontWeight: tab === t ? 600 : 400 }}>{label}</button>
          ))}
        </div>

        {tab === 'feed' && (
          loading ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3].map(i => <div key={i} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, height: 100, opacity: 0.5 }} />)}</div>
          : feed.length > 0 ? (
            <>
              <div style={{ fontSize: 12, color: '#A8A7A2', fontFamily: 'DM Mono, monospace', marginBottom: 12 }}>Ranked by relevance to this project</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{feed.map(it => <ResearchCard key={it.id} item={it} onOpen={() => setActive(it)} />)}</div>
            </>
          ) : <EmptyState icon="discover" title="No relevant items yet" sub="Add more detail to the project description, or wait for the next ingestion run." />
        )}

        {tab === 'saved' && (
          saved.length > 0 ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{saved.map(s => <SavedRow key={s.id} projectId={id} saved={s} onChange={() => { loadSaved(); loadProject(); }} />)}</div>
          : <EmptyState icon="bookmark" title="Nothing saved yet" sub="Open a paper from the relevant feed and save it here with your notes." />
        )}
      </div>

      {active && project && (
        <PaperModal item={active} projects={[project]} currentProjectId={project.id} onClose={() => setActive(null)} onSaved={() => { loadSaved(); loadProject(); }} />
      )}
    </div>
  );
}
