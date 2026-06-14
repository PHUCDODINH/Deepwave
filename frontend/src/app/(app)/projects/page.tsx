'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, Btn, EmptyState } from '@/components/ui';
import { projects as projectsApi, type Project } from '@/lib/api';

const ACCENT = 'oklch(0.42 0.13 222)';

function NewProjectForm({ onCreated, onCancel }: { onCreated: (p: Project) => void; onCancel: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const create = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true); setError('');
    try {
      const p = await projectsApi.create({
        title: title.trim(),
        description: description.trim(),
        keywords: keywords.split(',').map(k => k.trim()).filter(Boolean),
      });
      onCreated(p);
    } catch (e) { setError((e as Error).message); setSaving(false); }
  };

  const input: React.CSSProperties = { width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #E8E7E4', fontSize: 14, fontFamily: 'DM Sans, sans-serif', outline: 'none', boxSizing: 'border-box' };
  const label: React.CSSProperties = { fontSize: 12, fontFamily: 'DM Mono, monospace', color: '#6B6A65', marginBottom: 5, display: 'block' };

  return (
    <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: 20, marginBottom: 20 }}>
      <div style={{ marginBottom: 14 }}>
        <label style={label}>Project title</label>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Efficient LLM inference on one GPU" style={input} />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={label}>What are you working on? (drives the semantic feed)</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4}
          placeholder="Describe your project, methods, and what matters to you. The more specific, the better the matches."
          style={{ ...input, resize: 'vertical', lineHeight: 1.6 }} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={label}>Keywords (comma-separated)</label>
        <input value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="quantization, kv-cache, vllm" style={input} />
      </div>
      {error && <div style={{ fontSize: 12.5, color: '#C92A2A', marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <Btn onClick={create} disabled={saving} icon="plus">{saving ? 'Creating…' : 'Create project'}</Btn>
        <Btn onClick={onCancel} variant="ghost">Cancel</Btn>
      </div>
    </div>
  );
}

function ProjectCard({ p, onOpen }: { p: Project; onOpen: () => void }) {
  return (
    <div onClick={onOpen}
      style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: 18, cursor: 'pointer', transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Icon name="projects" size={16} color={ACCENT} />
        <span style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 15, color: '#0F0F0E', letterSpacing: '-0.01em' }}>{p.title}</span>
      </div>
      {p.description && <div style={{ fontSize: 13, color: '#6B6A65', lineHeight: 1.6, marginBottom: 12 }}>{p.description.slice(0, 160)}{p.description.length > 160 ? '…' : ''}</div>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {p.keywords.slice(0, 5).map(k => <span key={k} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: '#F0F0EE', color: '#444', fontFamily: 'DM Mono, monospace' }}>{k}</span>)}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: '#A8A7A2', fontFamily: 'DM Mono, monospace' }}><Icon name="bookmark" size={11} color="#A8A7A2" /> {p.saved_count} saved</span>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = () => { setLoading(true); projectsApi.list().then(setProjects).catch(() => setProjects([])).finally(() => setLoading(false)); };
  useEffect(load, []);

  return (
    <div style={{ background: '#F7F7F5', minHeight: '100%' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 20 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Projects</h1>
            <div style={{ fontSize: 13, color: '#6B6A65' }}>Each project gets its own semantic feed and saved library tuned to what you&apos;re working on.</div>
          </div>
          {!creating && <Btn onClick={() => setCreating(true)} icon="plus">New project</Btn>}
        </div>

        {creating && <NewProjectForm onCreated={p => { setCreating(false); router.push(`/projects/${p.id}`); }} onCancel={() => setCreating(false)} />}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2].map(i => <div key={i} style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, height: 100, opacity: 0.5 }} />)}</div>
        ) : projects.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.map(p => <ProjectCard key={p.id} p={p} onOpen={() => router.push(`/projects/${p.id}`)} />)}
          </div>
        ) : !creating && (
          <EmptyState icon="projects" title="No projects yet" sub="Create a project to track a paper, grant, or idea — DeepWave will surface the most relevant new research for it." action={<Btn onClick={() => setCreating(true)} icon="plus">New project</Btn>} />
        )}
      </div>
    </div>
  );
}
