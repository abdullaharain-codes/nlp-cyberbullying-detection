import { useState } from 'react';
import { useAuth } from '../store/AuthContext.jsx';
import { authApi } from '../api/client.js';
import { GlassCard, Alert, LoadingSpinner } from '../components/ui/index.jsx';

const FIELDS = [
  { key: 'username', label: 'Username',         icon: 'badge',      type: 'text',     placeholder: 'j_smith_sec',          autocomplete: 'username' },
  { key: 'email',    label: 'Email Address',     icon: 'email',      type: 'email',    placeholder: 'analyst@cyberguard.ai', autocomplete: 'email' },
  { key: 'password', label: 'Password',          icon: 'lock',       type: 'password', placeholder: 'Min. 8 characters',     autocomplete: 'new-password' },
  { key: 'confirm',  label: 'Confirm Password',  icon: 'lock_reset', type: 'password', placeholder: 'Repeat password',       autocomplete: 'new-password' },
];

export default function RegisterPage({ navigate }) {
  const { login } = useAuth();
  const [form, setForm]       = useState({ username: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { username, email, password, confirm } = form;

    if (!username.trim() || !email.trim() || !password) {
      setError('All fields are required.'); return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.'); return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.'); return;
    }

    setLoading(true); setError('');
    try {
      await authApi.register({ username: username.trim(), email: email.trim(), password });
      // Auto-login after successful registration
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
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
      {/* Background orbs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '40%', height: '40%', background: 'rgba(124,58,237,0.07)', borderRadius: '50%', filter: 'blur(120px)' }} />
        <div style={{ position: 'absolute', bottom: '-10%', left: '-10%', width: '40%', height: '40%', background: 'rgba(78,222,163,0.04)', borderRadius: '50%', filter: 'blur(100px)' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: 480, padding: '24px 16px' }}>
        {/* Brand mark */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 60, height: 60, background: 'rgba(124,58,237,0.15)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', border: '1px solid rgba(124,58,237,0.3)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#d2bbff', fontVariationSettings: "'FILL' 1" }}>security</span>
          </div>
          <h1 style={{ fontFamily: 'Geist, sans-serif', fontSize: 26, fontWeight: 700, color: '#d2bbff', margin: 0, letterSpacing: '-0.02em' }}>
            CyberGuard AI
          </h1>
          <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.55)', letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: 6 }}>
            Create Analyst Account
          </p>
        </div>

        <GlassCard style={{ borderRadius: 20, padding: 36, position: 'relative', overflow: 'hidden' }} hover={false}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: 'linear-gradient(180deg, #4edea3, #7c3aed)' }} />

          <h2 style={{ fontFamily: 'Geist, sans-serif', fontSize: 20, fontWeight: 600, color: '#dae2fd', margin: '0 0 6px' }}>
            Register Access
          </h2>
          <p style={{ color: 'rgba(204,195,216,0.55)', fontSize: 14, marginBottom: 24 }}>
            Create your secure analyst profile.
          </p>

          {error && <Alert type="error" message={error} onClose={() => setError('')} />}

          <form onSubmit={handleSubmit}>
            {FIELDS.map(field => (
              <div key={field.key} style={{ marginBottom: 17 }}>
                <label style={labelStyle}>{field.label}</label>
                <div style={{ position: 'relative' }}>
                  <span className="material-symbols-outlined" style={iconStyle}>{field.icon}</span>
                  <input
                    type={field.type}
                    value={form[field.key]}
                    onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    autoComplete={field.autocomplete}
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = '#7c3aed'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)'; }}
                    onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none'; }}
                  />
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', marginTop: 8, padding: 13,
                background: loading ? 'rgba(124,58,237,0.5)' : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                border: 'none', borderRadius: 12,
                color: 'white', fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: 15,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 4px 20px rgba(124,58,237,0.3)',
                transition: 'all 0.2s',
              }}
            >
              {loading
                ? <><LoadingSpinner size={18} color="#fff" /> Creating Account...</>
                : <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>how_to_reg</span> Create Account</>}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'rgba(204,195,216,0.5)' }}>
            Already have an account?{' '}
            <button
              onClick={() => navigate('/login')}
              style={{ background: 'none', border: 'none', color: '#d2bbff', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}
            >
              Sign in
            </button>
          </p>
        </GlassCard>
      </div>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontFamily: 'Geist, sans-serif', fontSize: 11, fontWeight: 600,
  color: 'rgba(204,195,216,0.65)', letterSpacing: '0.08em', textTransform: 'uppercase',
  marginBottom: 6,
};
const iconStyle = {
  position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
  color: 'rgba(204,195,216,0.4)', fontSize: 17, pointerEvents: 'none',
};
const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  paddingLeft: 42, paddingRight: 14, paddingTop: 12, paddingBottom: 12,
  background: 'rgba(23,31,51,0.8)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10, color: '#dae2fd', fontSize: 14,
  fontFamily: 'Inter, sans-serif', outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};