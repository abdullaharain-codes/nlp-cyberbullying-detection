import { useState, useEffect } from 'react';
import { historyApi } from '../api/client.js';
import { GlassCard, Badge, StatCard, PageHeader, LoadingSpinner } from '../components/ui/index.jsx';
import { getLabelStyle } from '../utils/labels.js';

export default function DashboardPage({ navigate }) {
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [stats, setStats]             = useState({ total: 0, toxic: 0, safe: 0 });

  useEffect(() => {
    historyApi.list(1, '', 20)
      .then(data => {
        const arr = Array.isArray(data) ? data : (data.items ?? data.results ?? []);
        const toxic = arr.filter(i => i.label !== 'Not toxic' && i.label !== 'Safe').length;
        setStats({ total: arr.length, toxic, safe: arr.length - toxic });
        setRecentItems(arr.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const safePct = stats.total > 0 ? Math.round((stats.safe / stats.total) * 100) : 0;

  return (
    <div style={{ padding: 48 }}>
      <PageHeader title="Security Overview" subtitle="Real-time AI monitoring and safety metrics." />

      {/* ── Stat cards ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24, marginBottom: 32 }}>
        <StatCard icon="analytics"     iconBg="rgba(210,187,255,0.1)" iconColor="#d2bbff" label="Total Analyses" value={stats.total > 0 ? stats.total.toLocaleString() : '—'} change="+12% ↑" changeColor="#4edea3" />
        <StatCard icon="warning"       iconBg="rgba(198,37,43,0.15)"  iconColor="#ffb4ab" label="Toxic Detected"  value={stats.toxic > 0 ? stats.toxic : '—'}                change="-5% ↓"   changeColor="#ffb4ab" />
        <StatCard icon="verified_user" iconBg="rgba(78,222,163,0.1)"  iconColor="#4edea3" label="Safe Content"    value={stats.total > 0 ? `${safePct}%` : '—'}              change="+8% ↑"   changeColor="#4edea3" />
        <StatCard icon="track_changes" iconBg="rgba(124,58,237,0.12)" iconColor="#d2bbff" label="Accuracy Rate"   value="91.64%"                                             change="Stable"  changeColor="#4edea3" />
      </div>

      {/* ── Chart row ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, marginBottom: 32 }}>
        {/* Bar / line chart */}
        <GlassCard style={{ borderRadius: 20, padding: 32 }} hover={false}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 600, color: '#dae2fd', margin: 0 }}>
              Detections Over Time
            </h4>
            <select style={selectStyle}>
              <option>Last 24 Hours</option>
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div style={{ height: 180, display: 'flex', alignItems: 'flex-end', gap: 5, position: 'relative' }}>
            {[40,65,50,85,95,70,45,60,75,55,80,90].map((h, i) => (
              <div
                key={i}
                title={`Hour ${i*2}:00`}
                style={{ flex: 1, background: i === 4 ? 'rgba(124,58,237,0.55)' : 'rgba(124,58,237,0.18)', borderRadius: '4px 4px 0 0', height: `${h}%`, transition: 'background 0.2s', cursor: 'pointer' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(124,58,237,0.65)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = i === 4 ? 'rgba(124,58,237,0.55)' : 'rgba(124,58,237,0.18)'; }}
              />
            ))}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} preserveAspectRatio="none" viewBox="0 0 600 180">
              <defs>
                <linearGradient id="lineGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#4edea3" />
                </linearGradient>
              </defs>
              <path d="M0,145 Q50,100 100,125 T200,75 T300,90 T400,38 T500,65 T600,28" fill="none" stroke="url(#lineGrad)" strokeWidth="2.5" />
            </svg>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontFamily: 'Geist, sans-serif', fontSize: 10, color: 'rgba(204,195,216,0.35)' }}>
            {['00:00','04:00','08:00','12:00','16:00','20:00','23:59'].map(t => <span key={t}>{t}</span>)}
          </div>
        </GlassCard>

        {/* Donut */}
        <GlassCard style={{ borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column' }} hover={false}>
          <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 600, color: '#dae2fd', margin: '0 0 20px' }}>
            Label Distribution
          </h4>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <div style={{ width: 130, height: 130, borderRadius: '50%', background: 'conic-gradient(#7c3aed 0% 55%, #4edea3 55% 78%, #ffb4ab 78% 92%, #ffb3ad 92% 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#171f33', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 700, color: '#dae2fd' }}>{stats.toxic}</span>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, color: 'rgba(204,195,216,0.5)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Flagged</span>
              </div>
            </div>
          </div>
          {[
            { color: '#7c3aed', label: 'Hate Speech',    pct: '55%' },
            { color: '#4edea3', label: 'Safe Content',   pct: '23%' },
            { color: '#ffb4ab', label: 'Harassment',     pct: '14%' },
            { color: '#ffb3ad', label: 'Cyberbullying',  pct: '8%'  },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: item.color, display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: '#dae2fd' }}>{item.label}</span>
              </div>
              <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.55)' }}>{item.pct}</span>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* ── Recent detections table ──────────────────────────────── */}
      <GlassCard style={{ borderRadius: 20, overflow: 'hidden' }} hover={false}>
        <div style={{ padding: '18px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 18, fontWeight: 600, color: '#dae2fd', margin: 0 }}>Recent Detections</h4>
          <button
            onClick={() => navigate('/history')}
            style={{ background: 'none', border: 'none', color: '#d2bbff', cursor: 'pointer', fontSize: 13, fontFamily: 'Geist, sans-serif', fontWeight: 600 }}
          >
            View All Records →
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}><LoadingSpinner /></div>
        ) : recentItems.length === 0 ? (
          <div style={{ padding: 52, textAlign: 'center', color: 'rgba(204,195,216,0.4)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 44, display: 'block', marginBottom: 12 }}>inbox</span>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 15 }}>
              No analyses yet.{' '}
              <button onClick={() => navigate('/analyze')} style={{ background: 'none', border: 'none', color: '#d2bbff', cursor: 'pointer', fontWeight: 700 }}>
                Run your first one!
              </button>
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.025)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  {['Text Content','Label','Confidence','Severity','Time'].map((h, i) => (
                    <th key={h} style={{ padding: '12px 22px', textAlign: i >= 4 ? 'right' : i === 2 ? 'center' : 'left', fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentItems.map((item, idx) => {
                  const s = getLabelStyle(item.label);
                  const pct = Math.round((item.confidence ?? 0) * 100);
                  return (
                    <tr
                      key={item.id ?? idx}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s', position: 'relative' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.018)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <td style={{ padding: '13px 22px', position: 'relative' }}>
                        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: s.dot }} />
                        <p style={{ margin: 0, fontSize: 14, color: '#dae2fd', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          "{item.text_preview ?? item.text ?? '—'}"
                        </p>
                      </td>
                      <td style={{ padding: '13px 22px' }}><Badge label={item.label} /></td>
                      <td style={{ padding: '13px 22px', textAlign: 'center' }}>
                        <div style={{ width: 72, height: 5, background: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden', margin: '0 auto 3px' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: s.dot }} />
                        </div>
                        <span style={{ fontSize: 10, color: 'rgba(204,195,216,0.45)', fontFamily: 'Geist, sans-serif' }}>{pct}%</span>
                      </td>
                      <td style={{ padding: '13px 22px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: s.dot, fontFamily: 'Geist, sans-serif', fontWeight: 600 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, display: 'inline-block' }} />
                          {s.severity}
                        </span>
                      </td>
                      <td style={{ padding: '13px 22px', textAlign: 'right', fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.45)' }}>
                        {item.created_at ? new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

const selectStyle = {
  background: 'rgba(23,31,51,0.8)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8,
  color: '#dae2fd', fontSize: 12, padding: '6px 10px', outline: 'none',
  fontFamily: 'Geist, sans-serif', cursor: 'pointer',
};