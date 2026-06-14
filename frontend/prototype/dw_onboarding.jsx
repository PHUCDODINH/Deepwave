// DeepWave — Onboarding Flow

const { useState } = React;

const STEPS = [
  {
    id: 'focus',
    q: 'What's your primary technical focus area?',
    sub: 'This becomes the lens for everything DeepWave tracks. Be specific — the more focused, the better the signal.',
    type: 'chips_single',
    options: DW_NICHES,
    freetext: true,
    placeholder: 'e.g. "Distributed tracing in Rust"',
  },
  {
    id: 'technologies',
    q: 'Which specific technologies are you tracking?',
    sub: 'Select all that apply. These are used to score and rank items in your feed.',
    type: 'chips_multi',
    options: DW_TECHNOLOGIES,
    freetext: true,
    placeholder: 'Add a technology…',
  },
  {
    id: 'sources',
    q: 'Which sources do you already read?',
    sub: 'DeepWave covers all of these — tell us what you already see so we can surface what you're missing.',
    type: 'sources',
    options: DW_SOURCES,
  },
  {
    id: 'worthy',
    q: 'What would make a digest worth reading?',
    sub: 'We use this to calibrate your "If you read one thing this week" pick and overall signal quality.',
    type: 'textarea',
    placeholder: 'e.g. "Real benchmarks and production war stories, not theoretical papers. I want to know what's actually shipping and breaking."',
  },
  {
    id: 'noise',
    q: 'What noise do you want filtered out?',
    sub: 'What DeepWave does NOT surface matters as much as what it does. We filter aggressively.',
    type: 'chips_multi',
    options: DW_NOISE_FILTERS,
  },
];

const ProgressBar = ({ step, total }) => (
  <div style={{ display: 'flex', gap: 4, marginBottom: 32 }}>
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} style={{
        height: 3, flex: 1, borderRadius: 99,
        background: i < step ? 'oklch(0.42 0.13 222)' : i === step ? 'oklch(0.75 0.08 222)' : '#E8E7E4',
        transition: 'background 0.3s',
      }} />
    ))}
  </div>
);

const OnboardingStep = ({ step, answers, onChange }) => {
  const [custom, setCustom] = useState('');

  const toggle = (val) => {
    if (step.type === 'chips_single') {
      onChange(val);
    } else if (step.type === 'chips_multi') {
      const cur = answers || [];
      onChange(cur.includes(val) ? cur.filter(x => x !== val) : [...cur, val]);
    } else if (step.type === 'sources') {
      const cur = answers || [];
      onChange(cur.includes(val) ? cur.filter(x => x !== val) : [...cur, val]);
    }
  };

  const addCustom = () => {
    if (!custom.trim()) return;
    const cur = answers || (step.type === 'chips_single' ? null : []);
    if (step.type === 'chips_single') onChange(custom.trim());
    else onChange([...(cur || []), custom.trim()]);
    setCustom('');
  };

  if (step.type === 'textarea') {
    return (
      <textarea
        value={answers || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={step.placeholder}
        rows={5}
        style={{
          width: '100%', boxSizing: 'border-box', padding: '14px 16px',
          border: '1px solid #E8E7E4', borderRadius: 10, fontSize: 14,
          fontFamily: 'DM Sans, sans-serif', color: '#0F0F0E', background: '#fff',
          resize: 'vertical', lineHeight: 1.6, outline: 'none',
        }}
      />
    );
  }

  if (step.type === 'sources') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {step.options.map(src => {
          const sel = (answers || []).includes(src.id);
          return (
            <button key={src.id} onClick={() => toggle(src.id)} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
              borderRadius: 10, border: `1.5px solid ${sel ? 'oklch(0.42 0.13 222)' : '#E8E7E4'}`,
              background: sel ? 'oklch(0.94 0.04 222)' : '#fff', cursor: 'pointer',
              textAlign: 'left', transition: 'all 0.15s',
            }}>
              <span style={{ fontSize: 18 }}>{src.icon}</span>
              <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, color: '#0F0F0E', fontWeight: sel ? 600 : 400 }}>{src.label}</span>
              {sel && <span style={{ marginLeft: 'auto' }}><Icon name="check" size={16} color="oklch(0.42 0.13 222)" /></span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: step.freetext ? 14 : 0 }}>
        {step.options.map(opt => {
          const sel = step.type === 'chips_single' ? answers === opt : (answers || []).includes(opt);
          return (
            <Tag key={opt} label={opt} active={sel} onClick={() => toggle(opt)} />
          );
        })}
      </div>
      {step.freetext && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input
            value={custom}
            onChange={e => setCustom(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustom()}
            placeholder={step.placeholder}
            style={{
              flex: 1, padding: '8px 14px', border: '1px solid #E8E7E4', borderRadius: 8,
              fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none', color: '#0F0F0E',
            }}
          />
          <Btn size="sm" variant="secondary" onClick={addCustom} icon="plus">Add</Btn>
        </div>
      )}
    </div>
  );
};

const Onboarding = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  const cur = STEPS[step];
  const ans = answers[cur.id];
  const canContinue = cur.type === 'textarea' ? (ans || '').trim().length > 10
    : cur.type === 'sources' ? (ans || []).length > 0
    : cur.type === 'chips_single' ? !!ans
    : (ans || []).length > 0;

  const next = () => {
    if (step < STEPS.length - 1) setStep(s => s + 1);
    else setDone(true);
  };
  const back = () => setStep(s => s - 1);

  if (done) {
    return (
      <div style={{ minHeight: '100vh', background: '#FAFAF9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ maxWidth: 520, width: '100%', padding: '0 24px', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, background: 'oklch(0.94 0.04 222)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Icon name="check" size={28} color="oklch(0.42 0.13 222)" />
          </div>
          <h2 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 26, fontWeight: 700, color: '#0F0F0E', margin: '0 0 12px', letterSpacing: '-0.02em' }}>Your domain profile is set.</h2>
          <p style={{ fontSize: 15, color: '#6B6A65', lineHeight: 1.7, margin: '0 0 8px' }}>
            DeepWave is now tracking <strong style={{ color: '#0F0F0E' }}>{answers.focus || 'your domain'}</strong> across arXiv, GitHub, Hacker News, and your selected sources.
          </p>
          <p style={{ fontSize: 14, color: '#A8A7A2', margin: '0 0 32px' }}>Your first digest arrives this Sunday at 8am. We're already scoring items.</p>
          <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '20px 24px', marginBottom: 28, textAlign: 'left' }}>
            <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Your Profile Summary</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><span style={{ fontSize: 12, color: '#A8A7A2' }}>Focus area</span><br /><span style={{ fontSize: 14, color: '#0F0F0E', fontWeight: 500 }}>{answers.focus || '—'}</span></div>
              <div><span style={{ fontSize: 12, color: '#A8A7A2' }}>Technologies</span><br /><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>{(answers.technologies || []).slice(0, 6).map(t => <Tag key={t} label={t} />)}</div></div>
              <div><span style={{ fontSize: 12, color: '#A8A7A2' }}>Noise filters</span><br /><span style={{ fontSize: 13, color: '#6B6A65' }}>{(answers.noise || []).join(', ') || '—'}</span></div>
            </div>
          </div>
          <Btn size="lg" onClick={onComplete} icon="arrowRight">Go to my feed</Btn>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAF9', display: 'flex' }}>
      {/* Left panel */}
      <div style={{ width: 280, background: 'oklch(0.42 0.13 222)', padding: '40px 32px', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <Logo size="md" />
        <div style={{ marginTop: 48, flex: 1 }}>
          {STEPS.map((s, i) => (
            <div key={s.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 24, opacity: i === step ? 1 : i < step ? 0.6 : 0.3 }}>
              <div style={{
                width: 22, height: 22, borderRadius: 999, flexShrink: 0, marginTop: 1,
                background: i < step ? 'rgba(255,255,255,0.3)' : i === step ? '#fff' : 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {i < step
                  ? <Icon name="check" size={12} color="oklch(0.42 0.13 222)" />
                  : <span style={{ fontSize: 11, fontWeight: 700, color: i === step ? 'oklch(0.42 0.13 222)' : 'rgba(255,255,255,0.5)' }}>{i + 1}</span>
                }
              </div>
              <div>
                <div style={{ fontSize: 13, fontFamily: 'DM Sans, sans-serif', fontWeight: i === step ? 600 : 400, color: '#fff', lineHeight: 1.4 }}>{s.q.split('?')[0]}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: 20 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>Takes under 3 minutes. Your profile drives all personalization and is editable anytime.</div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 48px' }}>
        <div style={{ maxWidth: 540, width: '100%' }}>
          <ProgressBar step={step} total={STEPS.length} />
          <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 12, letterSpacing: '0.06em' }}>STEP {step + 1} OF {STEPS.length}</div>
          <h2 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#0F0F0E', margin: '0 0 8px', letterSpacing: '-0.02em' }}>{cur.q}</h2>
          <p style={{ fontSize: 14, color: '#6B6A65', margin: '0 0 28px', lineHeight: 1.6 }}>{cur.sub}</p>
          <OnboardingStep step={cur} answers={answers[cur.id]} onChange={val => setAnswers(a => ({ ...a, [cur.id]: val }))} />
          <div style={{ display: 'flex', gap: 10, marginTop: 32, alignItems: 'center' }}>
            {step > 0 && <Btn variant="ghost" onClick={back} size="md">← Back</Btn>}
            <div style={{ flex: 1 }} />
            <Btn variant="secondary" onClick={next} size="md">Skip</Btn>
            <Btn variant="primary" onClick={next} disabled={!canContinue} icon={step === STEPS.length - 1 ? 'check' : 'arrowRight'}>
              {step === STEPS.length - 1 ? 'Finish setup' : 'Continue'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { Onboarding });
