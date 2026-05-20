/**
 * CyberGuard AI — Label Style Map
 *
 * Maps each backend detection label to:
 *   bg        — translucent background for badges / chips
 *   text      — foreground / text color
 *   border    — 1px border color
 *   dot       — solid dot / progress bar color
 *   severity  — human-readable severity string
 *   barColor  — alias for dot; used in progress bars
 */

export const LABEL_MAP = {
  'Not toxic': {
    bg: 'rgba(78,222,163,0.15)',
    text: '#4edea3',
    border: 'rgba(78,222,163,0.3)',
    dot: '#4edea3',
    severity: 'None',
  },
  Safe: {
    bg: 'rgba(78,222,163,0.15)',
    text: '#4edea3',
    border: 'rgba(78,222,163,0.3)',
    dot: '#4edea3',
    severity: 'None',
  },
  Harassment: {
    bg: 'rgba(255,179,173,0.15)',
    text: '#ffb3ad',
    border: 'rgba(255,179,173,0.3)',
    dot: '#ffb3ad',
    severity: 'Medium',
  },
  'Hate speech': {
    bg: 'rgba(255,180,171,0.15)',
    text: '#ffb4ab',
    border: 'rgba(255,180,171,0.3)',
    dot: '#ffb4ab',
    severity: 'High',
  },
  Cyberbullying: {
    bg: 'rgba(147,0,10,0.3)',
    text: '#ff6b6b',
    border: 'rgba(255,0,0,0.3)',
    dot: '#ff4444',
    severity: 'Critical',
  },
};

/** Fallback for unknown labels */
const FALLBACK = {
  bg: 'rgba(255,179,173,0.15)',
  text: '#ffb3ad',
  border: 'rgba(255,179,173,0.3)',
  dot: '#ffb3ad',
  severity: 'Unknown',
};

export const getLabelStyle = (label) => LABEL_MAP[label] ?? FALLBACK;

/** True when a label represents toxic/harmful content */
export const isToxic = (label) =>
  label && label !== 'Not toxic' && label !== 'Safe';

/** All label names in display order */
export const ALL_LABELS = Object.keys(LABEL_MAP);