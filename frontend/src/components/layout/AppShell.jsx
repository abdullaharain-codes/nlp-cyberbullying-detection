import Sidebar from './Sidebar.jsx';
import { AtmosphericBg } from '../ui/index.jsx';
import { useAuth } from '../../store/AuthContext.jsx';
import { useState } from 'react';

function TopBar({ navigate }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');

  return (
    <header
      style={{
        position: 'fixed', top: 0, left: 256, right: 0, zIndex: 40, height: 64,
        background: 'rgba(11,19,38,0.75)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', alignItems: 'center',
        padding: '0 48px', gap: 16,
      }}
    >
      {/* Search */}
      <div style={{ flex: 1, maxWidth: 380, position: 'relative' }}>
        <span
          className="material-symbols-outlined"
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(204,195,216,0.35)', fontSize: 17 }}
        >
          search
        </span>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search detections..."
          style={{
            width: '100%', boxSizing: 'border-box',
            paddingLeft: 38, paddingRight: 14, paddingTop: 8, paddingBottom: 8,
            background: 'rgba(23,31,51,0.8)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 999,
            color: '#dae2fd', fontSize: 13,
            fontFamily: 'Inter, sans-serif', outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.5)'; }}
          onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.07)'; }}
        />
      </div>

      <div style={{ flex: 1 }} />

      {/* Icon buttons */}
      {[
        { icon: 'notifications', badge: true },
      ].map(item => (
        <button
          key={item.icon}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(204,195,216,0.55)', padding: 8, borderRadius: '50%', position: 'relative', transition: 'background 0.2s', display: 'flex' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 21 }}>{item.icon}</span>
          {item.badge && (
            <span style={{ position: 'absolute', top: 8, right: 8, width: 7, height: 7, background: '#ffb4ab', borderRadius: '50%', border: '2px solid #0b1326' }} />
          )}
        </button>
      ))}

      {/* User chip */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          paddingLeft: 20,
          borderLeft: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, fontWeight: 700, color: '#dae2fd' }}>
            {user?.username ?? 'Analyst'}
          </div>
          <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 10, color: 'rgba(204,195,216,0.45)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {user?.is_superuser ? 'Admin' : 'Analyst'}
          </div>
        </div>
        <div
          style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'rgba(124,58,237,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid rgba(124,58,237,0.4)',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 17, color: '#d2bbff' }}>person</span>
        </div>
      </div>
    </header>
  );
}

/**
 * AppShell — wraps all authenticated pages.
 * Renders Sidebar (fixed left 256px) + TopBar (fixed top 64px) + scrollable main.
 */
export default function AppShell({ children, currentRoute, navigate }) {
  return (
    <div style={{ minHeight: '100vh', background: '#0b1326', color: '#dae2fd', fontFamily: 'Inter, sans-serif' }}>
      <AtmosphericBg />
      <Sidebar currentRoute={currentRoute} navigate={navigate} />
      <TopBar navigate={navigate} />
      <main
        style={{
          marginLeft: 256,
          paddingTop: 64,
          minHeight: '100vh',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {children}
      </main>
    </div>
  );
}