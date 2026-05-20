/**
 * CyberGuard AI — App Root
 *
 * Responsibilities:
 *  1. Inject global CSS (fonts, keyframes, reset)
 *  2. Provide AuthContext
 *  3. Hash-based routing (no react-router dep needed)
 *  4. Route guard: unauthenticated → /login, authenticated / → /dashboard
 *
 * Route map:
 *   /login      → LoginPage     (public)
 *   /register   → RegisterPage  (public)
 *   /dashboard  → DashboardPage (protected)
 *   /analyze    → AnalyzePage   (protected)
 *   /history    → HistoryPage   (protected)
 *   /reports    → ReportsPage   (protected)
 *   /admin      → AdminPage     (protected, superuser only enforced in component)
 */

import { useEffect, useState, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from './store/AuthContext.jsx';
import { LoadingSpinner } from './components/ui/index.jsx';
import AppShell from './components/layout/AppShell.jsx';

// Pages — split this way so you could lazily load if needed
import LoginPage    from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const AnalyzePage   = lazy(() => import('./pages/AnalyzePage.jsx'));
const HistoryPage   = lazy(() => import('./pages/HistoryPage.jsx'));
const ReportsPage   = lazy(() => import('./pages/ReportsPage.jsx'));
const AdminPage     = lazy(() => import('./pages/AdminPage.jsx'));

// ─── Global CSS ───────────────────────────────────────────────────────────────
function GlobalStyles() {
  useEffect(() => {
    const el = document.createElement('style');
    el.id = 'cg-global';
    el.textContent = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html { scroll-behavior: smooth; }
      body {
        background: #0b1326;
        color: #dae2fd;
        font-family: 'Inter', sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .material-symbols-outlined {
        font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        user-select: none;
        display: inline-flex;
        vertical-align: middle;
        line-height: 1;
      }
      ::-webkit-scrollbar        { width: 4px; height: 4px; }
      ::-webkit-scrollbar-track  { background: transparent; }
      ::-webkit-scrollbar-thumb  { background: rgba(124,58,237,0.35); border-radius: 999px; }
      ::selection { background: rgba(124,58,237,0.3); }
      input, textarea, select, button { font-family: inherit; }

      /* ── Keyframes used app-wide ── */
      @keyframes cg-spin    { to { transform: rotate(360deg); } }
      @keyframes cg-scan    { 0% { top: -5%; } 100% { top: 105%; } }
      @keyframes cg-pulse   { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
      @keyframes cg-fadein  { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes cg-slidein { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
    `;
    if (!document.getElementById('cg-global')) document.head.appendChild(el);
    return () => { const s = document.getElementById('cg-global'); if (s) s.remove(); };
  }, []);
  return null;
}

// ─── Hash Router ──────────────────────────────────────────────────────────────
function useRoute() {
  const getRoute = () => window.location.hash.replace('#', '') || '/';
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const handler = () => setRoute(getRoute());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const navigate = (path) => { window.location.hash = path; };
  return { route, navigate };
}

// ─── Page Loader ──────────────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
      <LoadingSpinner size={36} />
    </div>
  );
}

// ─── Boot Splash ──────────────────────────────────────────────────────────────
function BootSplash() {
  return (
    <div
      style={{
        minHeight: '100vh', background: '#0b1326',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20,
      }}
    >
      <div
        style={{
          width: 56, height: 56, borderRadius: 14,
          background: 'rgba(124,58,237,0.15)',
          border: '1px solid rgba(124,58,237,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 30px rgba(124,58,237,0.2)',
        }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 30, color: '#d2bbff', fontVariationSettings: "'FILL' 1" }}>security</span>
      </div>
      <LoadingSpinner size={30} />
      <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 11, color: 'rgba(204,195,216,0.4)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
        Initializing
      </p>
    </div>
  );
}

// ─── Router ───────────────────────────────────────────────────────────────────
function Router() {
  const { user, loading } = useAuth();
  const { route, navigate } = useRoute();

  // Route guard
  useEffect(() => {
    if (loading) return;
    const pub = route === '/login' || route === '/register';
    const root = route === '/' || route === '';
    if (!user && !pub) { navigate('/login'); return; }
    if (user && (pub || root)) { navigate('/dashboard'); return; }
  }, [user, loading, route]);

  if (loading) return <BootSplash />;

  // ── Public routes ──────────────────────────────────────────────────────────
  if (!user) {
    if (route === '/register') return <RegisterPage navigate={navigate} />;
    return <LoginPage navigate={navigate} />;
  }

  // ── Protected routes ───────────────────────────────────────────────────────
  const renderPage = () => {
    if (route === '/analyze')   return <AnalyzePage />;
    if (route === '/history')   return <HistoryPage />;
    if (route === '/reports')   return <ReportsPage />;
    if (route === '/admin')     return <AdminPage />;
    return <DashboardPage navigate={navigate} />;   // default & /dashboard
  };

  return (
    <AppShell currentRoute={route} navigate={navigate}>
      <Suspense fallback={<PageLoader />}>
        {renderPage()}
      </Suspense>
    </AppShell>
  );
}

// ─── Root export ──────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <GlobalStyles />
      <Router />
    </AuthProvider>
  );
}