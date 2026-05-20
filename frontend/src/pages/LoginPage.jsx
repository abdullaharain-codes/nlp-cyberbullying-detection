import { useState } from 'react';
import { useAuth } from '../store/AuthContext.jsx';
import { GlassCard, Alert, LoadingSpinner } from '../components/ui/index.jsx';

export default function LoginPage({ navigate }) {
  const { login } = useAuth();
  const [credential, setCredential] = useState('');
  const [password, setPassword]     = useState('');
  const [showPw, setShowPw]         = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!credential.trim() || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      await login(credential.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b1326',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'Inter, sans-serif',
        position: 'relative', overflow: 'hidden',
      }}
    >
      {/* Background */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', width: '100%', height: 2, background: 'linear-gradient(90deg, transparent, #7c3aed, transparent)', opacity: 0.25, animation: 'cg-scan 4s linear infinite', top: 0 }} />
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '40%', height: '40%', background: 'rgba(124,58,237,0.08)', borderRadius: '50%', filter: 'blur(120px)' }} />
        <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '40%', height: '40%', background: 'rgba(78,222,163,0.04)', borderRadius: '50%', filter: 'blur(120px)' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: 460, padding: '0 16px' }}>
        {/* Brand mark */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              width: 64, height: 64,
              background: 'rgba(124,58,237,0.15)',
              borderRadius: 18,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
              border: '1px solid rgba(124,58,237,0.3)',
              boxShadow: '0 0 30px rgba(124,58,237,0.15)',
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 36, color: '#d2bbff', fontVariationSettings: "'FILL' 1" }}
            >
              security
            </span>
          </div>
          <h1 style={{ fontFamily: 'Geist, sans-serif', fontSize: 28, fontWeight: 700, color: '#d2bbff', margin: 0, letterSpacing: '-0.02em' }}>
            CyberGuard AI
          </h1>
          <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.55)', letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: 7 }}>
            AI Safety Engine
          </p>
        </div>

        {/* Card */}
        <GlassCard style={{ borderRadius: 20, padding: 40, position: 'relative', overflow: 'hidden' }} hover={false}>
          {/* Accent strip */}
          <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: 'linear-gradient(180deg, #7c3aed, #4f46e5)' }} />

          <h2 style={{ fontFamily: 'Geist, sans-serif', fontSize: 22, fontWeight: 600, color: '#dae2fd', margin: '0 0 6px' }}>
            Analyst Login
          </h2>
          <p style={{ color: 'rgba(204,195,216,0.55)', fontSize: 14, marginBottom: 28 }}>
            Secure access to the vigilance dashboard.
          </p>

          {error && <Alert type="error" message={error} onClose={() => setError('')} />}

          <form onSubmit={handleSubmit}>
            {/* Username / email */}
            <div style={{ marginBottom: 18 }}>
              <label style={labelStyle}>Email / Username</label>
              <div style={{ position: 'relative' }}>
                <span className="material-symbols-outlined" style={iconStyle}>person</span>
                <input
                  type="text"
                  value={credential}
                  onChange={e => setCredential(e.target.value)}
                  placeholder="analyst@cyberguard.ai"
                  autoComplete="username"
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#7c3aed'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 28 }}>
              <label style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <span className="material-symbols-outlined" style={iconStyle}>lock</span>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  style={{ ...inputStyle, paddingRight: 48 }}
                  onFocus={e => { e.target.style.borderColor = '#7c3aed'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none'; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(204,195,216,0.4)', display: 'flex' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: 14,
                background: loading ? 'rgba(124,58,237,0.5)' : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                border: 'none', borderRadius: 12,
                color: 'white', fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 15,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                boxShadow: '0 4px 20px rgba(124,58,237,0.4)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'scale(1.01)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {loading
                ? <><LoadingSpinner size={18} color="#fff" /> Authenticating...</>
                : <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>login</span> Sign In</>}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'rgba(204,195,216,0.5)' }}>
            No account?{' '}
            <button
              onClick={() => navigate('/register')}
              style={{ background: 'none', border: 'none', color: '#d2bbff', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}
            >
              Create one
            </button>
          </p>
        </GlassCard>
      </div>
    </div>
  );
}

// ── shared local styles ────────────────────────────────────────────────────────
const labelStyle = {
  display: 'block',
  fontFamily: 'Geist, sans-serif', fontSize: 11, fontWeight: 600,
  color: 'rgba(204,195,216,0.65)', letterSpacing: '0.08em', textTransform: 'uppercase',
  marginBottom: 7,
};

const iconStyle = {
  position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
  color: 'rgba(204,195,216,0.4)', fontSize: 18, pointerEvents: 'none',
};

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  paddingLeft: 44, paddingRight: 16, paddingTop: 13, paddingBottom: 13,
  background: 'rgba(23,31,51,0.8)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10,
  color: '#dae2fd', fontSize: 15,
  fontFamily: 'Inter, sans-serif',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};