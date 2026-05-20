import { useState, useEffect } from 'react';
import { reportsApi } from '../api/client.js';
import { GlassCard, PageHeader, LoadingSpinner, Alert } from '../components/ui/index.jsx';

const REPORT_TYPES = ['summary', 'detailed', 'audit'];

export default function ReportsPage() {
  const [reports, setReports]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm]           = useState({ title: '', description: '', report_type: 'summary' });
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');

  useEffect(() => {
    reportsApi.list()
      .then(d => setReports(Array.isArray(d) ? d : (d.items ?? [])))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Report title is required.'); return; }
    setSubmitting(true); setError('');
    try {
      const r = await reportsApi.create(form);
      setReports(prev => [r, ...prev]);
      setForm({ title: '', description: '', report_type: 'summary' });
      setShowForm(false);
      setSuccess('Report created successfully.');
      setTimeout(() => setSuccess(''), 4000);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const TYPE_COLORS = {
    summary:  { bg: 'rgba(124,58,237,0.15)',   text: '#d2bbff',  border: 'rgba(124,58,237,0.3)'  },
    detailed: { bg: 'rgba(78,222,163,0.12)',   text: '#4edea3',  border: 'rgba(78,222,163,0.3)'  },
    audit:    { bg: 'rgba(255,180,171,0.12)',  text: '#ffb4ab',  border: 'rgba(255,180,171,0.3)' },
  };

  const newReportBtn = (
    <button
      onClick={() => setShowForm(v => !v)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '10px 20px',
        background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
        border: 'none', borderRadius: 12,
        color: 'white', fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 13,
        cursor: 'pointer', boxShadow: '0 4px 16px rgba(124,58,237,0.3)',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.02)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
    >
      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
      New Report
    </button>
  );

  return (
    <div style={{ padding: 48 }}>
      <PageHeader
        title="Reports"
        subtitle="Generated analysis reports and safety summaries."
        action={newReportBtn}
      />

      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}
      {error   && <Alert type="error"   message={error}   onClose={() => setError('')}   />}

      {/* ── Create form ─────────────────────────────────────────── */}
      {showForm && (
        <GlassCard
          style={{ borderRadius: 16, padding: 28, marginBottom: 28, position: 'relative', overflow: 'hidden', animation: 'cg-fadein 0.25s ease' }}
          hover={false}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: 'linear-gradient(180deg, #7c3aed, #4edea3)' }} />
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 17, fontWeight: 600, color: '#dae2fd', margin: '0 0 22px' }}>
            Create New Report
          </h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelSt}>Report Title</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Monthly Safety Summary — May 2026"
                  style={inputSt}
                  onFocus={e => { e.target.style.borderColor = '#7c3aed'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                />
              </div>
              <div>
                <label style={labelSt}>Report Type</label>
                <select
                  value={form.report_type}
                  onChange={e => setForm(f => ({ ...f, report_type: e.target.value }))}
                  style={{ ...inputSt, cursor: 'pointer' }}
                >
                  {REPORT_TYPES.map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ marginBottom: 22 }}>
              <label style={labelSt}>Description <span style={{ color: 'rgba(204,195,216,0.35)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
              <textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3}
                placeholder="Describe the report scope, date range, or purpose..."
                style={{ ...inputSt, resize: 'none', lineHeight: 1.6, paddingTop: 10, paddingBottom: 10 }}
                onFocus={e => { e.target.style.borderColor = '#7c3aed'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '10px 24px', background: submitting ? 'rgba(124,58,237,0.45)' : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                  border: 'none', borderRadius: 10, color: 'white',
                  fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 13,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', gap: 7,
                  boxShadow: '0 4px 14px rgba(124,58,237,0.3)',
                }}
              >
                {submitting
                  ? <><LoadingSpinner size={14} color="#fff" /> Generating...</>
                  : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>query_stats</span> Generate Report</>}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setError(''); }}
                style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: 'rgba(204,195,216,0.65)', fontFamily: 'Geist, sans-serif', fontSize: 13, cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* ── Report list ──────────────────────────────────────────── */}
      {loading ? (
        <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}><LoadingSpinner size={36} /></div>
      ) : reports.length === 0 ? (
        <GlassCard style={{ borderRadius: 16, padding: 72, textAlign: 'center' }} hover={false}>
          <span className="material-symbols-outlined" style={{ fontSize: 56, color: 'rgba(204,195,216,0.18)', display: 'block', marginBottom: 18 }}>query_stats</span>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 20, color: '#dae2fd', margin: '0 0 8px' }}>No Reports Yet</h3>
          <p style={{ color: 'rgba(204,195,216,0.5)', fontSize: 14, marginBottom: 24 }}>
            Generate your first report to summarize detection activity.
          </p>
          <button
            onClick={() => setShowForm(true)}
            style={{ padding: '10px 22px', background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 10, color: '#d2bbff', fontFamily: 'Geist, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            Create First Report
          </button>
        </GlassCard>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {reports.map(r => {
            const tc = TYPE_COLORS[r.report_type] ?? TYPE_COLORS.summary;
            return (
              <GlassCard
                key={r.id}
                style={{ borderRadius: 16, padding: 24, position: 'relative', overflow: 'hidden', animation: 'cg-fadein 0.3s ease' }}
              >
                {/* Type accent strip */}
                <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: tc.text }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 10 }}>
                  <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 16, fontWeight: 600, color: '#dae2fd', margin: 0, lineHeight: 1.3 }}>
                    {r.title}
                  </h4>
                  <span style={{ flexShrink: 0, padding: '2px 9px', borderRadius: 999, background: tc.bg, color: tc.text, border: `1px solid ${tc.border}`, fontSize: 10, fontFamily: 'Geist, sans-serif', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {r.report_type ?? 'summary'}
                  </span>
                </div>

                {r.description && (
                  <p style={{ fontSize: 13, color: 'rgba(204,195,216,0.6)', marginBottom: 16, lineHeight: 1.65 }}>
                    {r.description}
                  </p>
                )}

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: r.description ? 0 : 16, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 14, color: 'rgba(204,195,216,0.35)' }}>calendar_today</span>
                    <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.4)' }}>
                      {r.created_at
                        ? new Date(r.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
                        : 'Just now'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={actionBtnSt} title="View report">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>open_in_new</span>
                      View
                    </button>
                    <button style={actionBtnSt} title="Export report">
                      <span className="material-symbols-outlined" style={{ fontSize: 15 }}>download</span>
                      Export
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* ── Stats summary row ────────────────────────────────────── */}
      {reports.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginTop: 28 }}>
          {[
            { icon: 'assessment',  label: 'Total Reports',    value: reports.length,                                    color: '#d2bbff', bg: 'rgba(210,187,255,0.1)' },
            { icon: 'query_stats', label: 'Last Generated',   value: reports[0]?.created_at ? new Date(reports[0].created_at).toLocaleDateString([], { month:'short',day:'numeric' }) : '—', color: '#4edea3', bg: 'rgba(78,222,163,0.1)' },
            { icon: 'summarize',   label: 'Most Common Type', value: mostCommon(reports.map(r => r.report_type ?? 'summary')), color: '#d2bbff', bg: 'rgba(124,58,237,0.1)' },
          ].map(s => (
            <GlassCard key={s.label} style={{ borderRadius: 14, padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 22, color: s.color }}>{s.icon}</span>
              </div>
              <div>
                <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, fontWeight: 700, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>{s.label}</p>
                <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 20, fontWeight: 700, color: '#dae2fd', margin: '2px 0 0', textTransform: 'capitalize' }}>{s.value}</h4>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────────
function mostCommon(arr) {
  if (!arr.length) return '—';
  const freq = arr.reduce((m, v) => { m[v] = (m[v] ?? 0) + 1; return m; }, {});
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
}

// ── local style snippets ──────────────────────────────────────────────────────
const labelSt = {
  display: 'block',
  fontFamily: 'Geist, sans-serif', fontSize: 11, fontWeight: 600,
  color: 'rgba(204,195,216,0.6)', textTransform: 'uppercase', letterSpacing: '0.08em',
  marginBottom: 6,
};
const inputSt = {
  width: '100%', boxSizing: 'border-box',
  padding: '10px 14px',
  background: 'rgba(23,31,51,0.8)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 8,
  color: '#dae2fd', fontSize: 14,
  fontFamily: 'Inter, sans-serif', outline: 'none',
  transition: 'border-color 0.2s',
};
const actionBtnSt = {
  display: 'flex', alignItems: 'center', gap: 4,
  background: 'rgba(124,58,237,0.08)',
  border: '1px solid rgba(124,58,237,0.18)',
  borderRadius: 8, color: '#d2bbff',
  padding: '5px 11px', fontSize: 11,
  fontFamily: 'Geist, sans-serif', fontWeight: 600,
  cursor: 'pointer', transition: 'all 0.2s',
};