import { useState, useEffect, useCallback } from 'react';
import { historyApi } from '../api/client.js';
import { GlassCard, Badge, ConfidenceBar, PageHeader, LoadingSpinner, Alert } from '../components/ui/index.jsx';
import { getLabelStyle } from '../utils/labels.js';

const PAGE_SIZE = 10;
const FILTERS   = ['all', 'Not toxic', 'Harassment', 'Hate speech', 'Cyberbullying'];

export default function HistoryPage() {
  const [items, setItems]     = useState([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('all');
  const [page, setPage]       = useState(1);
  const [search, setSearch]   = useState('');
  const [deleting, setDeleting] = useState(null);
  const [error, setError]     = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await historyApi.list(page, filter === 'all' ? '' : filter, PAGE_SIZE);
      const arr = Array.isArray(data) ? data : (data.items ?? data.results ?? []);
      setItems(arr);
      setTotal(data.total ?? arr.length);
    } catch (e) {
      setItems([]); setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this detection record?')) return;
    setDeleting(id);
    try {
      await historyApi.delete(id);
      setItems(prev => prev.filter(i => i.id !== id));
      setTotal(t => t - 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(null);
    }
  };

  const filtered = search
    ? items.filter(i => (i.text_preview ?? i.text ?? '').toLowerCase().includes(search.toLowerCase()))
    : items;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div style={{ padding: 48 }}>
      <PageHeader title="Analysis History" subtitle="Your complete detection log and audit trail." />

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      {/* ── Filter & search bar ──────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(1); }}
              style={{
                padding: '7px 14px', borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.1)',
                background: filter === f ? '#7c3aed' : 'transparent',
                color: filter === f ? 'white' : 'rgba(204,195,216,0.6)',
                fontFamily: 'Geist, sans-serif', fontSize: 12, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.2s', textTransform: 'capitalize',
              }}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
        <div style={{ position: 'relative' }}>
          <span className="material-symbols-outlined" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'rgba(204,195,216,0.4)', fontSize: 15, pointerEvents: 'none' }}>search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search history..."
            style={{ paddingLeft: 34, paddingRight: 14, paddingTop: 8, paddingBottom: 8, background: 'rgba(23,31,51,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#dae2fd', fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none', width: 220 }}
            onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.5)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
          />
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────────────────── */}
      <GlassCard style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 24 }} hover={false}>
        {loading ? (
          <div style={{ padding: 64, display: 'flex', justifyContent: 'center' }}><LoadingSpinner /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 64, textAlign: 'center', color: 'rgba(204,195,216,0.38)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: 14 }}>history</span>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 16 }}>No records found.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                    {['Text Preview','Label','Confidence','Severity','Date',''].map((h, i) => (
                      <th key={i} style={{ padding: '13px 20px', textAlign: i === 5 ? 'right' : 'left', fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700, color: '#d2bbff', textTransform: 'uppercase', letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => {
                    const s = getLabelStyle(item.label);
                    return (
                      <tr
                        key={item.id}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'all 0.18s', cursor: 'default' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.018)'; e.currentTarget.style.transform = 'translateX(2px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.transform = 'translateX(0)'; }}
                      >
                        <td style={{ padding: '13px 20px', maxWidth: 300 }}>
                          <p style={{ margin: 0, fontSize: 14, color: '#dae2fd', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            "{item.text_preview ?? item.text ?? '—'}"
                          </p>
                        </td>
                        <td style={{ padding: '13px 20px' }}><Badge label={item.label} /></td>
                        <td style={{ padding: '13px 20px' }}><ConfidenceBar value={item.confidence ?? 0} label={item.label} /></td>
                        <td style={{ padding: '13px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot }} />
                            <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, fontWeight: 600, color: s.dot }}>{s.severity}</span>
                          </div>
                        </td>
                        <td style={{ padding: '13px 20px', fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.45)', whiteSpace: 'nowrap' }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                            : '—'}
                        </td>
                        <td style={{ padding: '13px 20px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={deleting === item.id}
                            title="Delete record"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(204,195,216,0.3)', padding: '5px 6px', borderRadius: 6, transition: 'all 0.2s', display: 'flex', alignItems: 'center' }}
                            onMouseEnter={e => { e.currentTarget.style.color = '#ffb4ab'; e.currentTarget.style.background = 'rgba(147,0,10,0.18)'; }}
                            onMouseLeave={e => { e.currentTarget.style.color = 'rgba(204,195,216,0.3)'; e.currentTarget.style.background = 'transparent'; }}
                          >
                            {deleting === item.id
                              ? <LoadingSpinner size={15} />
                              : <span className="material-symbols-outlined" style={{ fontSize: 17 }}>delete</span>}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ padding: '13px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.018)' }}>
              <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.45)', margin: 0 }}>
                Showing {filtered.length} of {total} records
              </p>
              <div style={{ display: 'flex', gap: 5 }}>
                <PaginationBtn icon="chevron_left" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} />
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: p === page ? 'none' : '1px solid rgba(255,255,255,0.1)', background: p === page ? '#7c3aed' : 'transparent', color: p === page ? 'white' : 'rgba(204,195,216,0.6)', cursor: 'pointer', fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700 }}
                  >{p}</button>
                ))}
                <PaginationBtn icon="chevron_right" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} />
              </div>
            </div>
          </>
        )}
      </GlassCard>

      {/* ── Summary bento ─────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
        {/* Distribution */}
        <GlassCard style={{ borderRadius: 16, padding: 22 }} hover={false}>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 16, fontWeight: 600, color: '#d2bbff', margin: '0 0 16px' }}>Label Distribution</h3>
          {[
            { color: '#4edea3', label: 'Safe Content', pct: '72%', w: 72 },
            { color: '#ffb4ab', label: 'Toxic',        pct: '18%', w: 18 },
            { color: '#ffb3ad', label: 'Harassment',   pct: '10%', w: 10 },
          ].map(it => (
            <div key={it.label} style={{ marginBottom: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Geist, sans-serif', fontSize: 12, marginBottom: 5 }}>
                <span style={{ color: it.color }}>{it.label}</span>
                <span style={{ color: '#dae2fd' }}>{it.pct}</span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${it.w}%`, background: it.color, borderRadius: 999 }} />
              </div>
            </div>
          ))}
        </GlassCard>

        {/* Trend */}
        <GlassCard style={{ borderRadius: 16, padding: 22, borderLeft: '3px solid #7c3aed' }} hover={false}>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 16, fontWeight: 600, color: '#d2bbff', margin: '0 0 6px' }}>Weekly Trend</h3>
          <p style={{ fontSize: 12, color: 'rgba(204,195,216,0.5)', marginBottom: 16 }}>Analyses increased 14% vs last week.</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 72 }}>
            {[40,60,35,80,55,90,100].map((h, i) => (
              <div key={i} style={{ flex: 1, borderRadius: '3px 3px 0 0', height: `${h}%`, background: i === 6 ? '#7c3aed' : 'rgba(124,58,237,0.2)', boxShadow: i === 6 ? '0 0 10px rgba(124,58,237,0.4)' : 'none' }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontFamily: 'Geist, sans-serif', fontSize: 9, color: 'rgba(204,195,216,0.3)', textTransform: 'uppercase' }}>
            <span>Mon</span><span>Sun</span>
          </div>
        </GlassCard>

        {/* Total & export */}
        <GlassCard style={{ borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', position: 'relative', overflow: 'hidden' }} hover={false}>
          <div style={{ position: 'absolute', top: -10, right: -10, width: 100, height: 100, background: 'rgba(124,58,237,0.08)', borderRadius: '50%', filter: 'blur(40px)' }} />
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 34, fontWeight: 700, color: '#d2bbff', margin: '0 0 4px' }}>{total}</h3>
          <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(204,195,216,0.45)', marginBottom: 20 }}>Total Records</p>
          <button style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 20px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 999, color: '#d2bbff', fontFamily: 'Geist, sans-serif', fontSize: 12, cursor: 'pointer' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>download</span> Export CSV
          </button>
        </GlassCard>
      </div>
    </div>
  );
}

function PaginationBtn({ icon, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(204,195,216,0.6)', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.28 : 1 }}
    >
      <span className="material-symbols-outlined" style={{ fontSize: 17 }}>{icon}</span>
    </button>
  );
}