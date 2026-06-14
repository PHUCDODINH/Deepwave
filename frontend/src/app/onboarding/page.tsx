'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, Logo, Tag, Btn } from '@/components/ui';
import { DW_NICHES, DW_TECHNOLOGIES, DW_SOURCES, DW_NOISE_FILTERS } from '@/lib/constants';
import { profile as profileApi } from '@/lib/api';

type StepType = 'chips_single' | 'chips_multi' | 'sources' | 'textarea';

interface Step {
  id: string;
  q: string;
  sub: string;
  type: StepType;
  options?: string[] | typeof DW_SOURCES;
  freetext?: boolean;
  placeholder?: string;
}

const STEPS: Step[] = [
  { id: 'focus', q: "What's your primary technical focus area?", sub: 'This becomes the lens for everything DeepWave tracks. Be specific — the more focused, the better the signal.', type: 'chips_single', options: DW_NICHES, freetext: true, placeholder: 'e.g. "Distributed tracing in Rust"' },
  { id: 'technologies', q: 'Which specific technologies are you tracking?', sub: 'Select all that apply. These are used to score and rank items in your feed.', type: 'chips_multi', options: DW_TECHNOLOGIES, freetext: true, placeholder: 'Add a technology…' },
  { id: 'sources', q: 'Which sources do you already read?', sub: "DeepWave covers all of these — tell us what you already see so we can surface what you're missing.", type: 'sources', options: DW_SOURCES },
  { id: 'worthy', q: 'What would make a digest worth reading?', sub: 'We use this to calibrate your "If you read one thing this week" pick and overall signal quality.', type: 'textarea', placeholder: 'e.g. "Real benchmarks and production war stories, not theoretical papers. I want to know what\'s actually shipping and breaking."' },
  { id: 'noise', q: 'What noise do you want filtered out?', sub: 'What DeepWave does NOT surface matters as much as what it does. We filter aggressively.', type: 'chips_multi', options: DW_NOISE_FILTERS },
];

const ProgressBar = ({ step, total }: { step: number; total: number }) => (
  <div style={{ display: 'flex', gap: 4, marginBottom: 32 }}>
    {Array.from({ length: total }).map((_, i) => (
      <div key={i} style={{ height: 3, flex: 1, borderRadius: 99, background: i < step ? 'oklch(0.42 0.13 222)' : i === step ? 'oklch(0.75 0.08 222)' : '#E8E7E4', transition: 'background 0.3s' }} />
    ))}
  </div>
);

type Answers = Record<string, string | string[]>;

const OnboardingStep = ({ step, answers, onChange }: { step: Step; answers: string | string[] | undefined; onChange: (v: string | string[]) => void }) => {
  const [custom, setCustom] = useState('');

  const toggle = (val: string) => {
    if (step.type === 'chips_single') {
      onChange(val);
    } else {
      const cur = (answers as string[]) || [];
      onChange(cur.includes(val) ? cur.filter(x => x !== val) : [...cur, val]);
    }
  };

  const addCustom = () => {
    if (!custom.trim()) return;
    if (step.type === 'chips_single') {
      onChange(custom.trim());
    } else {
      const cur = (answers as string[]) || [];
      onChange([...cur, custom.trim()]);
    }
    setCustom('');
  };

  if (step.type === 'textarea') {
    return (
      <textarea
        value={(answers as string) || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={step.placeholder}
        rows={5}
        style={{ width: '100%', boxSizing: 'border-box', padding: '14px 16px', border: '1px solid #E8E7E4', borderRadius: 10, fontSize: 14, fontFamily: 'DM Sans, sans-serif', color: '#0F0F0E', background: '#fff', resize: 'vertical', lineHeight: 1.6, outline: 'none' }}
      />
    );
  }

  if (step.type === 'sources') {
    const sources = step.options as typeof DW_SOURCES;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sources.map(src => {
          const sel = ((answers as string[]) || []).includes(src.id);
          return (
            <button key={src.id} onClick={() => toggle(src.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, border: `1.5px solid ${sel ? 'oklch(0.42 0.13 222)' : '#E8E7E4'}`, background: sel ? 'oklch(0.94 0.04 222)' : '#fff', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s' }}>
              <span style={{ fontSize: 18 }}>{src.icon}</span>
              <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, color: '#0F0F0E', fontWeight: sel ? 600 : 400 }}>{src.label}</span>
              {sel && <span style={{ marginLeft: 'auto' }}><Icon name="check" size={16} color="oklch(0.42 0.13 222)" /></span>}
            </button>
          );
        })}
      </div>
    );
  }

  const opts = step.options as string[];
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: step.freetext ? 14 : 0 }}>
        {opts.map(opt => {
          const sel = step.type === 'chips_single' ? answers === opt : ((answers as string[]) || []).includes(opt);
          return <Tag key={opt} label={opt} active={sel} onClick={() => toggle(opt)} />;
        })}
      </div>
      {step.freetext && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCustom()} placeholder={step.placeholder}
            style={{ flex: 1, padding: '8px 14px', border: '1px solid #E8E7E4', borderRadius: 8, fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none', color: '#0F0F0E' }} />
          <Btn size="sm" variant="secondary" onClick={addCustom} icon="plus">Add</Btn>
        </div>
      )}
    </div>
  );
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const cur = STEPS[step];
  const ans = answers[cur.id];
  const canContinue = cur.type === 'textarea' ? ((ans as string) || '').trim().length > 10
    : cur.type === 'sources' ? ((ans as string[]) || []).length > 0
    : cur.type === 'chips_single' ? !!ans
    : ((ans as string[]) || []).length > 0;

  const next = async () => {
    if (step < STEPS.length - 1) { setStep(s => s + 1); return; }
    setSaving(true);
    setSaveError('');
    try {
      await profileApi.save({
        focus_area: (answers.focus as string) || '',
        keywords: (answers.technologies as string[]) || [],
        sources: (answers.sources as string[]) || [],
        noise_filters: (answers.noise as string[]) || [],
        worthy_reads: (answers.worthy as string) || undefined,
      });
      setDone(true);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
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
            DeepWave is now tracking <strong style={{ color: '#0F0F0E' }}>{(answers.focus as string) || 'your domain'}</strong> across arXiv, GitHub, Hacker News, and your selected sources.
          </p>
          <p style={{ fontSize: 14, color: '#A8A7A2', margin: '0 0 32px' }}>Your first digest arrives this Sunday at 8am. We&apos;re already scoring items.</p>
          <div style={{ background: '#fff', border: '1px solid #E8E7E4', borderRadius: 12, padding: '20px 24px', marginBottom: 28, textAlign: 'left' }}>
            <div style={{ fontSize: 11, fontFamily: 'DM Mono, monospace', color: '#A8A7A2', marginBottom: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Your Profile Summary</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><span style={{ fontSize: 12, color: '#A8A7A2' }}>Focus area</span><br /><span style={{ fontSize: 14, color: '#0F0F0E', fontWeight: 500 }}>{(answers.focus as string) || '—'}</span></div>
              <div>
                <span style={{ fontSize: 12, color: '#A8A7A2' }}>Technologies</span><br />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {((answers.technologies as string[]) || []).slice(0, 6).map(t => <Tag key={t} label={t} />)}
                </div>
              </div>
              <div><span style={{ fontSize: 12, color: '#A8A7A2' }}>Noise filters</span><br /><span style={{ fontSize: 13, color: '#6B6A65' }}>{((answers.noise as string[]) || []).join(', ') || '—'}</span></div>
            </div>
          </div>
          <Btn size="lg" onClick={() => router.push('/feed')} icon="arrowRight">Go to my feed</Btn>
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
              <div style={{ width: 22, height: 22, borderRadius: 999, flexShrink: 0, marginTop: 1, background: i < step ? 'rgba(255,255,255,0.3)' : i === step ? '#fff' : 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {i < step
                  ? <Icon name="check" size={12} color="oklch(0.42 0.13 222)" />
                  : <span style={{ fontSize: 11, fontWeight: 700, color: i === step ? 'oklch(0.42 0.13 222)' : 'rgba(255,255,255,0.5)' }}>{i + 1}</span>}
              </div>
              <div style={{ fontSize: 13, fontFamily: 'DM Sans, sans-serif', fontWeight: i === step ? 600 : 400, color: '#fff', lineHeight: 1.4 }}>
                {s.q.split('?')[0]}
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
          <OnboardingStep step={cur} answers={ans} onChange={val => setAnswers(a => ({ ...a, [cur.id]: val }))} />
          {saveError && (
            <div style={{ marginTop: 16, padding: '10px 14px', background: '#FFF0F0', border: '1px solid #FFC9C9', borderRadius: 8, fontSize: 13, color: '#C92A2A', fontFamily: 'DM Sans, sans-serif' }}>
              {saveError}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 32, alignItems: 'center' }}>
            {step > 0 && <Btn variant="ghost" onClick={back} size="md">← Back</Btn>}
            <div style={{ flex: 1 }} />
            <Btn variant="secondary" onClick={next} size="md">Skip</Btn>
            <Btn variant="primary" onClick={next} disabled={!canContinue || saving} icon={step === STEPS.length - 1 ? 'check' : 'arrowRight'}>
              {saving ? 'Saving…' : step === STEPS.length - 1 ? 'Finish setup' : 'Continue'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
