// DeepWave — Profile & Settings Screen

const { useState } = React;

const Section = ({ title, sub, children }) => (
  <div style={{ marginBottom: 36 }}>
    <div style={{ marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #E8E7E4' }}>
      <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 16, color: '#0F0F0E', letterSpacing: '-0.01em' }}>{title}</div>
      {sub && <div style={{ fontSize: 13, color: '#6B6A65', marginTop: 3 }}>{sub}</div>}
    </div>
    {children}
  </div>
);

const EditableChips = ({ label, items, options, onUpdate }) => {
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');

  const remove = (v) => onUpdate(items.filter(i => i !== v));
  const add = (v) => { if (!items.includes(v)) onUpdate([...items, v]); };
  const addCustom = () => { if (custom.trim()) { add(custom.trim()); setCustom(''); setAdding(false); } };

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 12, color: '#A8A7A2', fontFamily: 'DM Mono, monospace', marginBottom: 8, letterSpacing: '0.04em' }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {items.map(v => <Tag key={v} label={v} onRemove={() => remove(v)} />)}
        {!adding && (
          <button onClick={() => setAdding(true)} style={{
            fontSize: 12, padding: '3px 10px', borderRadius: 999, border: '1px dashed #D1D0CC',
            background: 'transparent', color: '#6B6A65', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
          }}>+ Add</button>
        )}
      </div>
      {adding && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {options.filter(o => !items.includes(o)).slice(0, 12).map(o => (
            <button key={o} onClick={() => { add(o); }} style={{
              fontSize: 12, padding: '3px 10px', borderRadius: 999, border: '1px solid #E8E7E4',
              background: '#F4F4F2', color: '#444', cursor: 'pointer', fontFamily: 'DM Mono, monospace',
              transition: 'all 0.1s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'oklch(0.94 0.04 222)'; e.currentTarget.style.color = 'oklch(0.42 0.13 222)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#F4F4F2'; e.currentTarget.style.color = '#444'; }}
            >{o}</button>
          ))}
          <input value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCustom()} placeholder="Custom…"
            style={{ fontSize: 12, padding: '3px 10px', borderRadius: 999, border: '1px solid #E8E7E4', outline: 'none', fontFamily: 'DM Mono, monospace', width: 120 }} />
          <button onClick={() => setAdding(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A8A7A2', fontSize: 12 }}>Done</button>
        </div>
      )}
    </div>
  );
};

const SourceToggle = ({ src, active, onToggle }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px',
    background: '#fff', border: '1px solid #E8E7E4', borderRadius: 10, marginBottom: 8,
  }}>
    <span style={{ fontSize: 16 }}>{src.icon}</span>
    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, color: '#0F0F0E', flex: 1 }}>{src.label}</span>
    <button onClick={onToggle} style={{
      width: 40, height: 22, borderRadius: 999, border: 'none', cursor: 'pointer',
      background: active ? 'oklch(0.42 0.13 222)' : '#D1D0CC', position: 'relative', transition: 'background 0.2s', flexShrink: 0,
    }}>
      <div style={{
        position: 'absolute', top: 3, left: active ? 20 : 3, width: 16, height: 16,
        borderRadius: '50%', background: '#fff', transition: 'left 0.2s',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      }} />
    </button>
  </div>
);

const PlanBadge = ({ plan }) => {
  const colors = { free: { bg: '#F4F4F2', text: '#6B6A65' }, pro: { bg: '#F0F4FF', text: '#3B5BDB' }, team: { bg: '#FFF4F0', text: '#C1440E' } };
  const c = colors[plan] || colors.free;
  return <span style={{ background: c.bg, color: c.text, fontSize: 11, fontFamily: 'DM Mono, monospace', padding: '3px 8px', borderRadius: 5, fontWeight: 700 }}>{plan.toUpperCase()}</span>;
};

const SettingsScreen = () => {
  const [profile, setProfile] = useState({ ...DW_PROFILE });
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2200); };

  const tabs = [
    { id: 'profile', label: 'Domain Profile' },
    { id: 'sources', label: 'Sources' },
    { id: 'filters', label: 'Noise Filters' },
    { id: 'billing', label: 'Plan & Billing' },
  ];

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: '#F7F7F5' }}>
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '32px 32px' }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#0F0F0E', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Profile & Settings</h1>
          <div style={{ fontSize: 13, color: '#6B6A65' }}>Your domain profile drives all personalization. Changes take effect on the next pipeline run.</div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 28, borderBottom: '1px solid #E8E7E4' }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
              padding: '9px 18px', border: 'none', background: 'transparent', cursor: 'pointer',
              fontFamily: 'DM Sans, sans-serif', fontSize: 14, fontWeight: activeTab === t.id ? 600 : 400,
              color: activeTab === t.id ? '#0F0F0E' : '#6B6A65',
              borderBottom: `2px solid ${activeTab === t.id ? '#0F0F0E' : 'transparent'}`,
              marginBottom: -1, transition: 'all 0.12s',
            }}>{t.label}</button>
          ))}
        </div>

        {/* Domain Profile Tab */}
        {activeTab === 'profile' && (
          <div>
            <Section title="Focus Area" sub="The primary lens for scoring and filtering all content.">
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: '#A8A7A2', fontFamily: 'DM Mono, monospace', marginBottom: 8, letterSpacing: '0.04em' }}>PRIMARY FOCUS</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {DW_NICHES.map(n => (
                    <Tag key={n} label={n} active={profile.focusArea === n} onClick={() => setProfile(p => ({ ...p, focusArea: n }))} />
                  ))}
                </div>
              </div>
            </Section>
            <Section title="Tracked Technologies" sub="Used to boost relevance scores for items mentioning these directly.">
              <EditableChips label="TECHNOLOGIES" items={profile.technologies} options={DW_TECHNOLOGIES} onUpdate={v => setProfile(p => ({ ...p, technologies: v }))} />
            </Section>
          </div>
        )}

        {/* Sources Tab */}
        {activeTab === 'sources' && (
          <Section title="Active Sources" sub="DeepWave monitors all enabled sources every 6 hours.">
            {DW_SOURCES.map(src => (
              <SourceToggle key={src.id} src={src} active={profile.sources.includes(src.id)}
                onToggle={() => setProfile(p => ({
                  ...p,
                  sources: p.sources.includes(src.id) ? p.sources.filter(s => s !== src.id) : [...p.sources, src.id]
                }))} />
            ))}
          </Section>
        )}

        {/* Noise Filters Tab */}
        {activeTab === 'filters' && (
          <Section title="Noise Filters" sub="Items matching these patterns are excluded from your feed and digest. Filtering aggressively is a feature.">
            <EditableChips label="ACTIVE FILTERS" items={profile.noiseFilters} options={DW_NOISE_FILTERS} onUpdate={v => setProfile(p => ({ ...p, noiseFilters: v }))} />
            <div style={{ padding: '12px 16px', background: 'oklch(0.97 0.025 222)', borderRadius: 8, border: '1px solid oklch(0.88 0.05 222)' }}>
              <div style={{ fontSize: 12, color: 'oklch(0.42 0.13 222)', fontFamily: 'DM Mono, monospace', fontWeight: 600, marginBottom: 4 }}>How filtering works</div>
              <div style={{ fontSize: 13, color: '#4A4A48', lineHeight: 1.6 }}>
                Items are scored against your domain profile. Noise filters apply as a hard exclusion on top of scoring — matching items are stored but never surface in your feed or digest.
              </div>
            </div>
          </Section>
        )}

        {/* Billing Tab */}
        {activeTab === 'billing' && (
          <div>
            <Section title="Current Plan" sub="">
              <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '20px 24px', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <PlanBadge plan={profile.subscription} />
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 16, color: '#0F0F0E' }}>Pro — $25/month</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {['3 domain profiles', 'Daily feed updates', 'Full archive (500 items/week)', 'Weekly digest — every Sunday 8am'].map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#4A4A48' }}>
                      <Icon name="check" size={14} color="oklch(0.42 0.13 222)" />{f}
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #F0F0EE', fontSize: 12, color: '#A8A7A2' }}>Next billing: May 23, 2026 · Manage via Polar.sh</div>
              </div>
              <Btn variant="secondary" size="sm">Manage billing</Btn>
            </Section>
            <Section title="Upgrade to Team" sub="10 users, shared digest, team feed, admin dashboard — $49/month.">
              <Btn variant="primary" size="md">Upgrade to Team</Btn>
            </Section>
          </div>
        )}

        {/* Save button */}
        {activeTab !== 'billing' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <Btn variant="primary" onClick={save} size="md" icon={saved ? 'check' : undefined}>
              {saved ? 'Saved!' : 'Save changes'}
            </Btn>
            {saved && <span style={{ fontSize: 13, color: '#0F6B3B' }}>Changes will apply on next pipeline run.</span>}
          </div>
        )}
      </div>
    </div>
  );
};

Object.assign(window, { SettingsScreen });
