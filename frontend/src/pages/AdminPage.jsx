import { useState, useEffect } from 'react';
import { adminApi } from '../api/client.js';
import { useAuth } from '../store/AuthContext.jsx';
import { GlassCard, PageHeader, LoadingSpinner, Alert } from '../components/ui/index.jsx';

export default function AdminPage() {
  const { user } = useAuth();
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [actionId, setActionId]     = useState(null); // id of user currently being updated
  const [error, setError]           = useState('');
  const [success, setSuccess]       = useState('');
  const [searchQuery, setSearch]    = useState('');

  // Guard: only superusers can see this page
  if (!user?.is_superuser) {
    return (
      <div style={{ padding: 48 }}>
        <GlassCard style={{ borderRadius: 16, padding: 72, textAlign: 'center' }} hover={false}>
          <span className="material-symbols-outlined" style={{ fontSize: 56, color: '#ffb4ab', display: 'block', marginBottom: 16, fontVariationSettings: "'FILL' 1" }}>lock</span>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 22, color: '#dae2fd', margin: '0 0 8px' }}>Access Restricted</h3>
          <p style={{ color: 'rgba(204,195,216,0.55)', fontSize: 14 }}>
            Administrator privileges are required to access this panel.
          </p>
        </GlassCard>
      </div>
    );
  }

  useEffect(() => {
    adminApi.listUsers()
      .then(d => setUsers(Array.isArray(d) ? d : (d.users ?? [])))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // ── Toggle is_active ──────────────────────────────────────────────────────
  const handleToggleActive = async (u) => {
    if (u.id === user.id) { setError("You can't deactivate your own account."); return; }
    setActionId(u.id); setError('');
    try {
      const updated = await adminApi.updateUser(u.id, { is_active: !u.is_active });
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, ...(updated ?? { is_active: !u.is_active }) } : x));
      setSuccess(`User "${u.username}" ${!u.is_active ? 'activated' : 'deactivated'} successfully.`);
      setTimeout(() => setSuccess(''), 3500);
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  // ── Toggle is_superuser ───────────────────────────────────────────────────
  const handleToggleAdmin = async (u) => {
    if (u.id === user.id) { setError("You can't change your own admin role."); return; }
    setActionId(u.id); setError('');
    try {
      const updated = await adminApi.updateUser(u.id, { is_superuser: !u.is_superuser });
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, ...(updated ?? { is_superuser: !u.is_superuser }) } : x));
      setSuccess(`User "${u.username}" role updated.`);
      setTimeout(() => setSuccess(''), 3500);
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  // ── Delete user ───────────────────────────────────────────────────────────
  const handleDelete = async (u) => {
    if (u.id === user.id) { setError("You can't delete your own account."); return; }
    if (!window.confirm(`Permanently delete user "${u.username}"? This cannot be undone.`)) return;
    setActionId(u.id); setError('');
    try {
      await adminApi.deleteUser(u.id);
      setUsers(prev => prev.filter(x => x.id !== u.id));
      setSuccess(`User "${u.username}" deleted.`);
      setTimeout(() => setSuccess(''), 3500);
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const filtered = searchQuery
    ? users.filter(u =>
        u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase()))
    : users;

  const statCards = [
    { icon: 'group',              label: 'Total Users',   value: users.length,                           color: '#d2bbff', bg: 'rgba(210,187,255,0.1)' },
    { icon: 'verified_user',      label: 'Active',        value: users.filter(u => u.is_active).length,  color: '#4edea3', bg: 'rgba(78,222,163,0.1)'  },
    { icon: 'admin_panel_settings',label: 'Admins',       value: users.filter(u => u.is_superuser).length,color: '#ffb4ab', bg: 'rgba(255,180,171,0.1)' },
    { icon: 'block',              label: 'Inactive',      value: users.filter(u => !u.is_active).length, color: 'rgba(204,195,216,0.4)', bg: 'rgba(255,255,255,0.04)' },
  ];

  return (
    <div style={{ padding: 48 }}>
      <PageHeader title="Admin Panel" subtitle="User management and system oversight." />

      {error   && <Alert type="error"   message={error}   onClose={() => setError('')}   />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      {/* ── Stat cards ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 }}>
        {statCards.map(s => (
          <GlassCard key={s.label} style={{ borderRadius: 14, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 21, color: s.color }}>{s.icon}</span>
              </div>
              <div>
                <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 9, fontWeight: 700, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>{s.label}</p>
                <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 26, fontWeight: 700, color: '#dae2fd', margin: '2px 0 0' }}>{s.value}</h4>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* ── Users table ─────────────────────────────────────────── */}
      <GlassCard style={{ borderRadius: 16, overflow: 'hidden' }} hover={false}>
        {/* Table header with search */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h3 style={{ fontFamily: 'Geist, sans-serif', fontSize: 17, fontWeight: 600, color: '#dae2fd', margin: 0 }}>Registered Users</h3>
          <div style={{ position: 'relative' }}>
            <span className="material-symbols-outlined" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'rgba(204,195,216,0.35)', fontSize: 15, pointerEvents: 'none' }}>search</span>
            <input
              value={searchQuery}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search users..."
              style={{ paddingLeft: 34, paddingRight: 14, paddingTop: 7, paddingBottom: 7, background: 'rgba(23,31,51,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#dae2fd', fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none', width: 200 }}
              onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.5)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 72, display: 'flex', justifyContent: 'center' }}><LoadingSpinner size={36} /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'rgba(204,195,216,0.38)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 44, display: 'block', marginBottom: 12 }}>group</span>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 15 }}>No users found.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.025)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: '13px 20px',
                        textAlign: i === 5 ? 'right' : 'left',
                        fontFamily: 'Geist, sans-serif', fontSize: 10, fontWeight: 700,
                        color: 'rgba(204,195,216,0.45)',
                        textTransform: 'uppercase', letterSpacing: '0.1em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const isSelf    = u.id === user.id;
                  const busy      = actionId === u.id;

                  return (
                    <tr
                      key={u.id}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.018)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      {/* User avatar + name */}
                      <td style={{ padding: '13px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: u.is_superuser ? 'rgba(124,58,237,0.25)' : 'rgba(78,222,163,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1.5px solid ${u.is_superuser ? 'rgba(124,58,237,0.4)' : 'rgba(78,222,163,0.3)'}`, flexShrink: 0 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: u.is_superuser ? '#d2bbff' : '#4edea3' }}>person</span>
                          </div>
                          <div>
                            <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700, color: '#dae2fd', display: 'flex', alignItems: 'center', gap: 6 }}>
                              {u.username}
                              {isSelf && <span style={{ fontSize: 9, fontWeight: 700, color: '#4edea3', background: 'rgba(78,222,163,0.1)', border: '1px solid rgba(78,222,163,0.25)', borderRadius: 999, padding: '1px 6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>You</span>}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td style={{ padding: '13px 20px', fontSize: 13, color: 'rgba(204,195,216,0.65)', fontFamily: 'Inter, sans-serif' }}>
                        {u.email}
                      </td>

                      {/* Role badge */}
                      <td style={{ padding: '13px 20px' }}>
                        <span style={{
                          padding: '2px 10px', borderRadius: 999,
                          background: u.is_superuser ? 'rgba(124,58,237,0.18)' : 'rgba(78,222,163,0.1)',
                          color: u.is_superuser ? '#d2bbff' : '#4edea3',
                          fontSize: 10, fontFamily: 'Geist, sans-serif', fontWeight: 700,
                          textTransform: 'uppercase', letterSpacing: '0.06em',
                          border: `1px solid ${u.is_superuser ? 'rgba(124,58,237,0.3)' : 'rgba(78,222,163,0.22)'}`,
                        }}>
                          {u.is_superuser ? 'Admin' : 'Analyst'}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '13px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: u.is_active ? '#4edea3' : 'rgba(204,195,216,0.25)', display: 'inline-block', flexShrink: 0, animation: u.is_active ? 'cg-pulse 2s ease-in-out infinite' : 'none' }} />
                          <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: u.is_active ? '#4edea3' : 'rgba(204,195,216,0.38)' }}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>

                      {/* Joined date */}
                      <td style={{ padding: '13px 20px', fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.38)', whiteSpace: 'nowrap' }}>
                        {u.created_at
                          ? new Date(u.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
                          : '—'}
                      </td>

                      {/* Action buttons */}
                      <td style={{ padding: '13px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
                          {/* Toggle active */}
                          <button
                            onClick={() => handleToggleActive(u)}
                            disabled={busy || isSelf}
                            title={u.is_active ? 'Deactivate user' : 'Activate user'}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '5px 11px', borderRadius: 7, cursor: (busy || isSelf) ? 'not-allowed' : 'pointer',
                              border: `1px solid ${u.is_active ? 'rgba(255,180,171,0.28)' : 'rgba(78,222,163,0.28)'}`,
                              background: 'transparent',
                              color: u.is_active ? '#ffb4ab' : '#4edea3',
                              fontSize: 11, fontFamily: 'Geist, sans-serif', fontWeight: 600,
                              opacity: (busy || isSelf) ? 0.35 : 1,
                              transition: 'all 0.2s',
                            }}
                            onMouseEnter={e => { if (!busy && !isSelf) e.currentTarget.style.background = u.is_active ? 'rgba(255,180,171,0.1)' : 'rgba(78,222,163,0.1)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            {busy
                              ? <LoadingSpinner size={12} />
                              : <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{u.is_active ? 'block' : 'check_circle'}</span>}
                            {u.is_active ? 'Disable' : 'Enable'}
                          </button>

                          {/* Toggle admin role */}
                          <button
                            onClick={() => handleToggleAdmin(u)}
                            disabled={busy || isSelf}
                            title={u.is_superuser ? 'Remove admin role' : 'Make admin'}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '5px 11px', borderRadius: 7, cursor: (busy || isSelf) ? 'not-allowed' : 'pointer',
                              border: '1px solid rgba(124,58,237,0.25)',
                              background: 'transparent',
                              color: '#d2bbff',
                              fontSize: 11, fontFamily: 'Geist, sans-serif', fontWeight: 600,
                              opacity: (busy || isSelf) ? 0.35 : 1,
                              transition: 'all 0.2s',
                            }}
                            onMouseEnter={e => { if (!busy && !isSelf) e.currentTarget.style.background = 'rgba(124,58,237,0.12)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                              {u.is_superuser ? 'remove_moderator' : 'shield_person'}
                            </span>
                            {u.is_superuser ? 'Demote' : 'Promote'}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(u)}
                            disabled={busy || isSelf}
                            title="Delete user permanently"
                            style={{
                              display: 'flex', alignItems: 'center',
                              padding: '5px 8px', borderRadius: 7, cursor: (busy || isSelf) ? 'not-allowed' : 'pointer',
                              border: '1px solid rgba(147,0,10,0.28)',
                              background: 'transparent',
                              color: '#ffb4ab',
                              opacity: (busy || isSelf) ? 0.3 : 1,
                              transition: 'all 0.2s',
                            }}
                            onMouseEnter={e => { if (!busy && !isSelf) e.currentTarget.style.background = 'rgba(147,0,10,0.18)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            {busy
                              ? <LoadingSpinner size={14} />
                              : <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete_forever</span>}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table footer */}
        {!loading && filtered.length > 0 && (
          <div style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.018)', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.4)', margin: 0 }}>
              {filtered.length} of {users.length} user{users.length !== 1 ? 's' : ''}
            </p>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.3)', margin: 0 }}>
              Showing results for current session
            </p>
          </div>
        )}
      </GlassCard>

      {/* ── System info ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 28 }}>
        <GlassCard style={{ borderRadius: 14, padding: 22 }} hover={false}>
          <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, fontWeight: 600, color: '#dae2fd', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#4edea3' }}>memory</span>
            ML Model Status
          </h4>
          {[
            { name: 'DistilBERT', status: 'Loaded', acc: '91.64%', color: '#4edea3' },
            { name: 'Ensemble (LR+SVM+RF)', status: 'Loaded', acc: '90.11%', color: '#4edea3' },
          ].map(m => (
            <div key={m.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: m.color, display: 'inline-block', animation: 'cg-pulse 2s ease-in-out infinite' }} />
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, color: '#dae2fd' }}>{m.name}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: m.color, fontWeight: 600 }}>{m.status}</span>
                <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.45)' }}>Acc: {m.acc}</span>
              </div>
            </div>
          ))}
        </GlassCard>

        <GlassCard style={{ borderRadius: 14, padding: 22 }} hover={false}>
          <h4 style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, fontWeight: 600, color: '#dae2fd', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#d2bbff' }}>storage</span>
            System Info
          </h4>
          {[
            { label: 'Backend',     value: 'FastAPI + Uvicorn',  color: '#4edea3' },
            { label: 'Database',    value: 'MySQL (SQLAlchemy)', color: '#d2bbff' },
            { label: 'Auth',        value: 'JWT (HS256, 30min)', color: '#d2bbff' },
            { label: 'Training set', value: '221,131 samples',   color: '#d2bbff' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: 'rgba(204,195,216,0.55)' }}>{item.label}</span>
              <span style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, fontWeight: 600, color: item.color }}>{item.value}</span>
            </div>
          ))}
        </GlassCard>
      </div>
    </div>
  );
}