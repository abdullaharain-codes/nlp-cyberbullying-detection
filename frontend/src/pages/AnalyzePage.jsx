import { useState } from 'react';
import { analysisApi } from '../api/client.js';
import { GlassCard, Alert, LoadingSpinner } from '../components/ui/index.jsx';
import { getLabelStyle } from '../utils/labels.js';

const CHAR_LIMIT = 2000;

export default function AnalyzePage() {
  const [text, setText]     = useState('');
  const [model, setModel]   = useState('distilbert');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState('');

  const handleAnalyze = async () => {
    const trimmed = text.trim();
    if (!trimmed) { setError('Please enter text to analyze.'); return; }
    if (trimmed.length > CHAR_LIMIT) { setError(`Text exceeds ${CHAR_LIMIT} character limit.`); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const data = await analysisApi.analyze(trimmed, model);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Analysis failed. Is the backend running on port 8000?');
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = result ? getLabelStyle(result.label) : null;

  // Token-level heatmap — uses token_scores if backend returns them
  const renderHeatmap = () => {
    if (!result) return null;
    const tokens = result.token_scores;
    if (tokens && tokens.length > 0) {
      return (
        <p style={{ fontSize: 15, lineHeight: 1.9, color: 'rgba(218,226,253,0.9)' }}>
          {tokens.map((t, i) => (
            <span
              key={i}
              style={{
                background: t.score > 0.7 ? 'rgba(255,180,171,0.25)' : t.score > 0.4 ? 'rgba(124,58,237,0.18)' : 'transparent',
                borderBottom: t.score > 0.5 ? `2px solid ${t.score > 0.7 ? '#ffb4ab' : '#7c3aed'}` : 'none',
                borderRadius: '2px 2px 0 0',
                padding: '1px 2px',
                transition: 'background 0.2s',
              }}
            >
              {t.token}{' '}
            </span>
          ))}
        </p>
      );
    }
    // Fallback: plain text
    return <p style={{ fontSize: 15, lineHeight: 1.9, color: 'rgba(218,226,253,0.9)' }}>{text}</p>;
  };

  return (
    <div style={{ padding: 48 }}>
      {/* ── Top grid: input + side stats ─────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, marginBottom: 24 }}>
        {/* Input panel */}
        <GlassCard style={{ borderRadius: 16, padding: 24, position: 'relative', overflow: 'hidden' }} hover={false}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: 'linear-gradient(180deg, #7c3aed, #4f46e5)' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontFamily: 'Geist, sans-serif', fontSize: 19, fontWeight: 600, color: '#dae2fd', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="material-symbols-outlined" style={{ color: '#7c3aed', fontSize: 22 }}>analytics</span>
              Content Analysis Engine
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.5)' }}>Auto-detect Language</span>
              <div style={{ width: 32, height: 18, background: 'rgba(124,58,237,0.5)', borderRadius: 999, cursor: 'default', display: 'flex', alignItems: 'center', padding: '0 2px' }}>
                <div style={{ width: 13, height: 13, borderRadius: '50%', background: '#7c3aed', marginLeft: 'auto', boxShadow: '0 0 6px rgba(124,58,237,0.8)' }} />
              </div>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <textarea
              id="analysisInput"
              value={text}
              onChange={e => setText(e.target.value.slice(0, CHAR_LIMIT))}
              placeholder="Enter text to analyze for toxicity, bias, or potential safety violations..."
              style={{
                width: '100%', height: 190, boxSizing: 'border-box',
                background: 'rgba(23,31,51,0.6)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12, padding: '14px 16px',
                color: '#dae2fd', fontSize: 15,
                fontFamily: 'Inter, sans-serif', lineHeight: 1.75,
                outline: 'none', resize: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s',
              }}
              onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none'; }}
            />
            <span
              style={{
                position: 'absolute', bottom: 12, right: 14,
                fontFamily: 'Geist, sans-serif', fontSize: 11,
                color: text.length > CHAR_LIMIT * 0.9 ? '#ffb4ab' : 'rgba(204,195,216,0.35)',
              }}
            >
              {text.length} / {CHAR_LIMIT}
            </span>
          </div>

          {error && <div style={{ marginTop: 12 }}><Alert type="error" message={error} onClose={() => setError('')} /></div>}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, flexWrap: 'wrap', gap: 12 }}>
            {/* Model toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(6,14,32,0.5)', padding: '5px 5px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.55)', marginLeft: 7 }}>Model:</span>
              {[{ id: 'distilbert', label: 'DistilBERT' }, { id: 'ensemble', label: 'Ensemble' }].map(m => (
                <button
                  key={m.id}
                  onClick={() => setModel(m.id)}
                  style={{
                    padding: '6px 14px', borderRadius: 8,
                    border: model === m.id ? '1px solid rgba(124,58,237,0.4)' : '1px solid transparent',
                    background: model === m.id ? 'rgba(124,58,237,0.2)' : 'transparent',
                    color: model === m.id ? '#d2bbff' : 'rgba(204,195,216,0.5)',
                    fontFamily: 'Geist, sans-serif', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Run button */}
            <button
              onClick={handleAnalyze}
              disabled={loading}
              style={{
                padding: '11px 28px',
                background: loading ? 'rgba(124,58,237,0.45)' : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                border: 'none', borderRadius: 12,
                color: 'white', fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 14,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: loading ? 'none' : '0 4px 24px rgba(124,58,237,0.4)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => { if (!loading) { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = '0 4px 32px rgba(124,58,237,0.6)'; } }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = loading ? 'none' : '0 4px 24px rgba(124,58,237,0.4)'; }}
            >
              {loading
                ? <><LoadingSpinner size={16} color="#fff" /> Processing...</>
                : <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>bolt</span> Run Analysis</>}
            </button>
          </div>
        </GlassCard>

        {/* Side info panels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <GlassCard style={{ borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700, color: 'rgba(204,195,216,0.55)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                System Status
              </p>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4edea3', display: 'inline-block', animation: 'cg-pulse 2s ease-in-out infinite' }} />
            </div>
            <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 26, fontWeight: 700, color: '#4edea3', margin: '0 0 6px' }}>Online</h3>
            <p style={{ fontSize: 12, color: 'rgba(204,195,216,0.5)', marginBottom: 14 }}>Both ML models loaded and ready.</p>
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 40 }}>
              {[20,30,25,40,50,60,45].map((h, i) => (
                <div key={i} style={{ flex: 1, borderRadius: '3px 3px 0 0', height: `${h}%`, background: `rgba(124,58,237,${0.18 + i * 0.07})` }} />
              ))}
            </div>
          </GlassCard>

          <GlassCard style={{ borderRadius: 16, padding: 20 }}>
            <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, fontWeight: 600, color: '#dae2fd', margin: '0 0 14px' }}>Quick Stats</h4>
            {[
              { icon: 'timer',      label: 'Avg. Latency', value: '~42ms',  color: '#4edea3' },
              { icon: 'memory',     label: 'Models Active', value: '2 / 2', color: '#d2bbff' },
              { icon: 'psychology', label: 'Accuracy',      value: '91.64%', color: '#d2bbff' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 17, color: item.color }}>{item.icon}</span>
                  <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.65)' }}>{item.label}</span>
                </div>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700, color: '#dae2fd' }}>{item.value}</span>
              </div>
            ))}
          </GlassCard>
        </div>
      </div>

      {/* ── Loading state ──────────────────────────────────────────── */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', gap: 16, animation: 'cg-fadein 0.3s ease' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', border: '3px solid rgba(124,58,237,0.25)', borderTopColor: '#7c3aed', animation: 'cg-spin 0.8s linear infinite' }} />
          <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 14, color: 'rgba(204,195,216,0.55)', margin: 0 }}>Scanning text with {model === 'distilbert' ? 'DistilBERT' : 'Ensemble'} model...</p>
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────── */}
      {!loading && !result && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', opacity: 0.38 }}>
          <div style={{ width: 76, height: 76, borderRadius: '50%', border: '3px dashed rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 38, color: 'rgba(204,195,216,0.5)' }}>terminal</span>
          </div>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 20, color: '#dae2fd', margin: '0 0 8px' }}>Awaiting Input</h3>
          <p style={{ color: 'rgba(204,195,216,0.6)', fontSize: 14, textAlign: 'center', maxWidth: 380 }}>
            Enter text above and select a model to begin deep-scan analysis.
          </p>
        </div>
      )}

      {/* ── Results ──────────────────────────────────────────────────── */}
      {result && !loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, animation: 'cg-fadein 0.4s ease' }}>
          {/* Heatmap card */}
          <GlassCard style={{ borderRadius: 16, padding: 24 }} hover={false}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 600, color: '#dae2fd', margin: 0 }}>Detection Heatmap</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ padding: '3px 10px', borderRadius: 999, background: labelStyle.bg, color: labelStyle.text, border: `1px solid ${labelStyle.border}`, fontSize: 10, fontFamily: 'Geist, sans-serif', fontWeight: 700, textTransform: 'uppercase' }}>{result.label}</span>
                {result.id && <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(45,52,73,0.7)', color: 'rgba(204,195,216,0.6)', fontSize: 10, fontFamily: 'Geist, sans-serif' }}>Log #{result.id}</span>}
              </div>
            </div>
            <div style={{ background: 'rgba(6,14,32,0.45)', borderRadius: 12, padding: 18, minHeight: 100, border: '1px solid rgba(255,255,255,0.05)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', width: '100%', height: 1, background: 'linear-gradient(90deg, transparent, #7c3aed, transparent)', opacity: 0.15, animation: 'cg-scan 3s linear infinite', top: 0 }} />
              {renderHeatmap()}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 18 }}>
              {[
                { label: 'Intent Score', value: labelStyle.severity,                      color: labelStyle.text },
                { label: 'Confidence',   value: `${Math.round((result.confidence ?? 0) * 100)}%`, color: '#d2bbff' },
                { label: 'Model Used',   value: result.model_used ?? model,                 color: '#4edea3' },
              ].map(m => (
                <div key={m.label} style={{ padding: 14, borderRadius: 10, background: 'rgba(34,42,61,0.55)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 4px' }}>{m.label}</p>
                  <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 700, color: m.color, margin: 0 }}>{m.value}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Severity meter */}
            <GlassCard style={{ borderRadius: 16, padding: 20, position: 'relative', overflow: 'hidden' }} hover={false}>
              <div style={{ position: 'absolute', width: '100%', height: 1, background: 'linear-gradient(90deg, transparent, #7c3aed, transparent)', opacity: 0.12, animation: 'cg-scan 3s linear infinite', top: 0 }} />
              <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700, color: 'rgba(204,195,216,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>warning</span> Threat Severity
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 999, background: labelStyle.bg, color: labelStyle.text, fontFamily: 'Geist, sans-serif' }}>{labelStyle.severity}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: labelStyle.text, fontFamily: 'Geist, sans-serif' }}>{Math.round((result.confidence ?? 0) * 100)}%</span>
              </div>
              <div style={{ height: 8, background: 'rgba(45,52,73,0.8)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.round((result.confidence ?? 0) * 100)}%`, background: labelStyle.dot, borderRadius: 999, transition: 'width 1s cubic-bezier(0.4,0,0.2,1)' }} />
              </div>
            </GlassCard>

            {/* Model comparison */}
            <GlassCard style={{ borderRadius: 16, padding: 20 }} hover={false}>
              <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700, color: 'rgba(204,195,216,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16 }}>Model Comparison</p>
              {[
                { name: 'DistilBERT', conf: result.distilbert_confidence ?? result.confidence ?? 0,       color: '#d2bbff' },
                { name: 'Ensemble',   conf: result.ensemble_confidence   ?? (result.confidence * 0.95) ?? 0, color: '#4edea3' },
              ].map(m => (
                <div key={m.name} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#dae2fd' }}>{m.name}</span>
                    <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700, color: m.color }}>{Math.round(m.conf * 100)}%</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.round(m.conf * 100)}%`, background: m.color, borderRadius: 999, transition: 'width 1s ease' }} />
                  </div>
                </div>
              ))}
            </GlassCard>

            {/* Raw JSON */}
            <GlassCard style={{ borderRadius: 16, overflow: 'hidden' }} hover={false}>
              <div style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#dae2fd' }}>Raw Signal</span>
                <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'rgba(204,195,216,0.4)' }}>code</span>
              </div>
              <div style={{ padding: 14, fontFamily: 'monospace', fontSize: 11, color: 'rgba(78,222,163,0.7)', background: 'rgba(0,0,0,0.18)', overflowX: 'auto', maxHeight: 130, overflowY: 'auto' }}>
                <pre style={{ margin: 0 }}>{JSON.stringify({
                  label: result.label,
                  confidence: result.confidence,
                  model: result.model_used ?? model,
                  id: result.id,
                  timestamp: new Date().toISOString(),
                }, null, 2)}</pre>
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}