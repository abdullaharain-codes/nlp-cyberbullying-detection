/**
 * CyberGuard AI — Shared UI Primitives
 *
 * All components are pure inline-style (no Tailwind) so they work
 * in the Vite+React build without any CSS framework dependency.
 *
 * Exported:
 *   GlassCard       — glassmorphism container
 *   Badge           — detection label chip
 *   ConfidenceBar   — mini progress bar with % label
 *   LoadingSpinner  — animated ring
 *   Alert           — error / success message bar
 *   AtmosphericBg   — fixed background orbs + mouse blob
 */

import { useEffect, useRef } from 'react';
import { getLabelStyle } from '../../utils/labels.js';

// ─── GlassCard ────────────────────────────────────────────────────────────────
/**
 * @param {object} props
 * @param {string}  [props.className]
 * @param {object}  [props.style]      — extra inline styles
 * @param {boolean} [props.hover=true] — enable inner-glow on hover
 * @param {ReactNode} props.children
 */
export function GlassCard({ children, style = {}, hover = true, onClick }) {
  const handleEnter = hover
    ? (e) => {
        e.currentTarget.style.boxShadow = 'inset 0 0 20px rgba(124,58,237,0.1)';
        e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)';
      }
    : undefined;

  const handleLeave = hover
    ? (e) => {
        e.currentTarget.style.boxShadow = '';
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
      }
    : undefined;

  return (
    <div
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      style={{
        background: 'rgba(255,255,255,0.05)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.1)',
        transition: 'all 0.3s ease',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ─── Badge ─────────────────────────────────────────────────────────────────────
export function Badge({ label }) {
  const s = getLabelStyle(label);
  return (
    <span
      style={{
        background: s.bg,
        color: s.text,
        border: `1px solid ${s.border}`,
        padding: '2px 10px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        fontFamily: 'Geist, sans-serif',
        whiteSpace: 'nowrap',
        display: 'inline-block',
      }}
    >
      {label}
    </span>
  );
}

// ─── ConfidenceBar ─────────────────────────────────────────────────────────────
/**
 * @param {number} value  — 0–1 float from backend
 * @param {string} label  — detection label (for color)
 */
export function ConfidenceBar({ value, label }) {
  const s = getLabelStyle(label);
  const pct = Math.round((value ?? 0) * 100);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div
        style={{
          width: 64,
          height: 6,
          background: 'rgba(255,255,255,0.08)',
          borderRadius: 999,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: s.dot,
            borderRadius: 999,
            transition: 'width 0.6s ease',
          }}
        />
      </div>
      <span
        style={{
          fontSize: 11,
          color: 'rgba(204,195,216,0.6)',
          fontFamily: 'Geist, sans-serif',
          minWidth: 32,
        }}
      >
        {pct}%
      </span>
    </div>
  );
}

// ─── LoadingSpinner ────────────────────────────────────────────────────────────
export function LoadingSpinner({ size = 24, color = '#7c3aed' }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        border: `2px solid rgba(124,58,237,0.25)`,
        borderTopColor: color,
        animation: 'cg-spin 0.8s linear infinite',
      }}
    />
  );
}

// ─── Alert ─────────────────────────────────────────────────────────────────────
const ALERT_THEMES = {
  error: {
    bg: 'rgba(147,0,10,0.25)',
    border: 'rgba(255,180,171,0.3)',
    text: '#ffb4ab',
    icon: 'error',
  },
  success: {
    bg: 'rgba(0,165,114,0.2)',
    border: 'rgba(78,222,163,0.3)',
    text: '#4edea3',
    icon: 'check_circle',
  },
  info: {
    bg: 'rgba(124,58,237,0.15)',
    border: 'rgba(124,58,237,0.3)',
    text: '#d2bbff',
    icon: 'info',
  },
};

export function Alert({ type = 'error', message, onClose }) {
  const c = ALERT_THEMES[type] ?? ALERT_THEMES.error;
  return (
    <div
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: c.text,
        borderRadius: 10,
        padding: '11px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16,
        fontSize: 13,
        fontFamily: 'Inter, sans-serif',
        animation: 'cg-fadein 0.25s ease',
      }}
    >
      <span
        className="material-symbols-outlined"
        style={{ fontSize: 18, flexShrink: 0, fontVariationSettings: "'FILL' 1" }}
      >
        {c.icon}
      </span>
      <span style={{ flex: 1 }}>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: c.text,
            opacity: 0.7,
            padding: 2,
            display: 'flex',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
            close
          </span>
        </button>
      )}
    </div>
  );
}

// ─── AtmosphericBg ─────────────────────────────────────────────────────────────
/** Fixed background: two gradient orbs + a soft mouse-tracking blob */
export function AtmosphericBg() {
  const blobRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      if (blobRef.current) {
        blobRef.current.style.left = `${e.clientX}px`;
        blobRef.current.style.top = `${e.clientY}px`;
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <>
      {/* Static orbs */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-10%',
            left: '-10%',
            width: '40%',
            height: '40%',
            background: 'rgba(124,58,237,0.05)',
            borderRadius: '50%',
            filter: 'blur(120px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-10%',
            right: '-10%',
            width: '30%',
            height: '30%',
            background: 'rgba(78,222,163,0.04)',
            borderRadius: '50%',
            filter: 'blur(100px)',
          }}
        />
      </div>

      {/* Mouse-tracking glow */}
      <div
        ref={blobRef}
        aria-hidden
        style={{
          position: 'fixed',
          width: 600,
          height: 600,
          background: 'rgba(124,58,237,0.03)',
          borderRadius: '50%',
          filter: 'blur(120px)',
          pointerEvents: 'none',
          zIndex: 0,
          transform: 'translate(-50%, -50%)',
          transition: 'left 0.3s ease, top 0.3s ease',
          top: '50%',
          left: '50%',
        }}
      />
    </>
  );
}

// ─── PageHeader ─────────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 32,
      }}
    >
      <div>
        <h2
          style={{
            fontFamily: 'Geist, sans-serif',
            fontSize: 28,
            fontWeight: 600,
            color: '#dae2fd',
            margin: '0 0 6px',
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h2>
        {subtitle && (
          <p style={{ color: 'rgba(204,195,216,0.6)', fontSize: 15, margin: 0 }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ─── StatCard ──────────────────────────────────────────────────────────────────
export function StatCard({ icon, iconBg, iconColor, label, value, change, changeColor }) {
  return (
    <GlassCard style={{ borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{ padding: 10, background: iconBg, borderRadius: 12 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 22, color: iconColor }}>
            {icon}
          </span>
        </div>
        {change && (
          <span
            style={{
              fontSize: 11,
              fontFamily: 'Geist, sans-serif',
              fontWeight: 700,
              color: changeColor,
            }}
          >
            {change}
          </span>
        )}
      </div>
      <p
        style={{
          fontFamily: 'Geist, sans-serif',
          fontSize: 10,
          fontWeight: 600,
          color: 'rgba(204,195,216,0.6)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          marginBottom: 4,
        }}
      >
        {label}
      </p>
      <h3
        style={{
          fontFamily: 'Geist, sans-serif',
          fontSize: 32,
          fontWeight: 700,
          color: '#dae2fd',
          margin: 0,
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </h3>
    </GlassCard>
  );
}