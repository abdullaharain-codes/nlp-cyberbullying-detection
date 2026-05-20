import { useAuth } from '../../store/AuthContext.jsx';

const NAV_ITEMS = [
  { path: '/dashboard', icon: 'dashboard',           label: 'Dashboard'  },
  { path: '/analyze',   icon: 'analytics',            label: 'Analyze',   filled: true },
  { path: '/history',   icon: 'history',              label: 'History'    },
  { path: '/reports',   icon: 'assessment',           label: 'Reports'    },
  { path: '/admin',     icon: 'admin_panel_settings', label: 'Admin',     adminOnly: true },
];

export default function Sidebar({ currentRoute, navigate }) {
  const { user, logout } = useAuth();

  return (
    <aside
      style={{
        position: 'fixed',
        left: 0, top: 0, bottom: 0,
        width: 256,
        zIndex: 50,
        background: 'rgba(11,19,38,0.85)',
        backdropFilter: 'blur(16px)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        flexDirection: 'column',
        padding: '32px 0',
      }}
    >
      {/* ── Logo ────────────────────────────────────────── */}
      <div style={{ padding: '0 24px', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 40, height: 40,
              borderRadius: 10,
              background: '#7c3aed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 15px rgba(124,58,237,0.5)',
              flexShrink: 0,
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ color: 'white', fontSize: 22, fontVariationSettings: "'FILL' 1" }}
            >
              security
            </span>
          </div>
          <div>
            <div style={{ fontFamily: 'Geist, sans-serif', fontWeight: 800, fontSize: 16, color: '#d2bbff', lineHeight: 1 }}>
              CyberGuard AI
            </div>
            <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, color: 'rgba(204,195,216,0.55)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 3 }}>
              AI Safety Engine
            </div>
          </div>
        </div>
      </div>

      {/* ── Navigation ──────────────────────────────────── */}
      <nav style={{ flex: 1, padding: '0 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS
          .filter(item => !item.adminOnly || user?.is_superuser)
          .map(item => {
            const active = currentRoute === item.path || currentRoute.startsWith(item.path + '/');
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '11px 16px',
                  borderRadius: active ? '0 10px 10px 0' : 10,
                  background: active ? 'rgba(124,58,237,0.15)' : 'transparent',
                  borderLeft: active ? '3px solid #7c3aed' : '3px solid transparent',
                  border: 'none',
                  color: active ? '#d2bbff' : 'rgba(204,195,216,0.55)',
                  cursor: 'pointer',
                  width: '100%',
                  textAlign: 'left',
                  transition: 'all 0.2s ease',
                  fontFamily: 'Geist, sans-serif',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                }}
                onMouseEnter={e => {
                  if (!active) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                    e.currentTarget.style.color = '#dae2fd';
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'rgba(204,195,216,0.55)';
                  }
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: 20,
                    fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0",
                    transition: 'font-variation-settings 0.2s',
                  }}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
      </nav>

      {/* ── New Analysis CTA ─────────────────────────────── */}
      <div style={{ padding: '0 16px', marginBottom: 16 }}>
        <button
          onClick={() => navigate('/analyze')}
          style={{
            width: '100%', padding: 12,
            borderRadius: 12, border: 'none', cursor: 'pointer',
            background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
            color: 'white',
            fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 13,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            boxShadow: '0 0 16px rgba(124,58,237,0.4)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = '0 0 24px rgba(124,58,237,0.6)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)';    e.currentTarget.style.boxShadow = '0 0 16px rgba(124,58,237,0.4)'; }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          New Analysis
        </button>
      </div>

      {/* ── User strip ──────────────────────────────────── */}
      <div
        style={{
          padding: '14px 16px',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}
      >
        <div
          style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'rgba(124,58,237,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid rgba(124,58,237,0.45)',
            flexShrink: 0,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 17, color: '#d2bbff' }}>person</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700, color: '#dae2fd', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.username ?? 'Analyst'}
          </div>
          <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {user?.is_superuser ? 'Administrator' : 'Analyst'}
          </div>
        </div>
        <button
          onClick={logout}
          title="Sign out"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(204,195,216,0.35)', padding: 4, borderRadius: 6, transition: 'color 0.2s' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#ffb4ab'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(204,195,216,0.35)'; }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
        </button>
      </div>
    </aside>
  );
}