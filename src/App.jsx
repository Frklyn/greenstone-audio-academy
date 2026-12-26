import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Headphones, LogOut, Shield, LayoutGrid, BookOpen, SlidersHorizontal } from 'lucide-react';
import { useStore } from './lib/store';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ModuleView from './components/ModuleView';
import ProfileSwitcher from './components/ProfileSwitcher';
import AdminDashboard from './components/admin/AdminDashboard';
import GlossaryView from './components/GlossaryView';
import MultitrackMixLab from './components/exercises/MultitrackMixLab';
import EqHpfDynamicsLab from './components/exercises/EqHpfDynamicsLab';
import LegalView from './components/LegalView';
import CookieBanner, { COOKIE_KEY } from './components/CookieBanner';

export default function App() {
  const store = useStore();
  const [view, setView] = useState({ name: 'home' });
  const [cookieAccepted, setCookieAccepted] = useState(() => {
    try { return localStorage.getItem(COOKIE_KEY) === 'accepted'; } catch { return false; }
  });

  const acceptCookies = () => {
    try { localStorage.setItem(COOKIE_KEY, 'accepted'); } catch {}
    setCookieAccepted(true);
  };
  const resetCookies = () => {
    try { localStorage.removeItem(COOKIE_KEY); } catch {}
    setCookieAccepted(false);
  };

  // Allow viewing Legal pages even before signing in
  if (!store.session || !store.user) {
    return (
      <>
        {view.name === 'legal' ? (
          <div className="min-h-screen bg-black px-4 py-8 text-white sm:px-6">
            <div className="mx-auto max-w-4xl">
              <LegalView initialTab={view.tab} onBack={() => setView({ name: 'home' })} onResetCookies={resetCookies} />
            </div>
          </div>
        ) : (
          <Login onOpenLegal={(tab) => setView({ name: 'legal', tab })} />
        )}
        <CookieBanner visible={!cookieAccepted} onAccept={acceptCookies} onOpenPolicy={() => setView({ name: 'legal', tab: 'cookies' })} />
      </>
    );
  }

  const isAdmin = store.session.role === 'admin';

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      {/* Rhema-inspired pure-black sticky editorial header */}
      <header className="sticky top-0 z-40 border-b border-white/15 bg-black text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4 sm:px-6 lg:h-20 lg:flex-nowrap lg:py-0">
          <button onClick={() => setView({ name: 'home' })} className="flex shrink-0 items-center gap-3 text-left">
            <img src="./logo.png" alt="Greenstone Audio Academy" className="h-10 w-10 object-contain" />
            <div className="leading-none">
              <div className="text-xs font-semibold uppercase tracking-[0.28em]">Greenstone</div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.3em] text-white/60">Audio Academy</div>
            </div>
          </button>

          <div className="order-3 w-full lg:order-none lg:ml-4 lg:max-w-xs lg:flex-1">
            <ProfileSwitcher dark />
          </div>

          <nav className="ml-auto flex items-center gap-4 sm:gap-6">
            <button
              onClick={() => setView({ name: 'home' })}
              className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] transition hover:text-white/60 ${view.name === 'home' ? 'text-white underline underline-offset-8' : 'text-white/80'}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Modules</span>
            </button>
            <button
              onClick={() => setView({ name: 'mixlab' })}
              className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] transition hover:text-white/60 ${view.name === 'mixlab' ? 'text-white underline underline-offset-8' : 'text-white/80'}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mix Lab</span>
            </button>
            <button
              onClick={() => setView({ name: 'glossary' })}
              className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] transition hover:text-white/60 ${view.name === 'glossary' ? 'text-white underline underline-offset-8' : 'text-white/80'}`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Glossary</span>
            </button>
            {isAdmin && (
              <button
                onClick={() => setView({ name: 'admin' })}
                className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] transition hover:text-white/60 ${view.name === 'admin' ? 'text-white underline underline-offset-8' : 'text-white/80'}`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            <span className="hidden text-[11px] uppercase tracking-[0.2em] text-white/50 xl:inline">{store.user.name}</span>
            <button
              title="Sign out"
              onClick={() => { store.logout(); setView({ name: 'home' }); }}
              className="flex items-center gap-1.5 border border-white/30 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition hover:bg-white hover:text-black"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={view.name + (view.moduleId || '') + (view.tab || '') + store.profile.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {view.name === 'home' && <Dashboard onOpen={(moduleId, tab) => setView({ name: 'module', moduleId, tab })} />}
            {view.name === 'mixlab' && (
              <div className="space-y-6">
                <MultitrackMixLab />
                <EqHpfDynamicsLab />
              </div>
            )}
            {view.name === 'glossary' && <GlossaryView />}
            {view.name === 'legal' && <LegalView initialTab={view.tab} onBack={() => setView({ name: 'home' })} onResetCookies={resetCookies} />}
            {view.name === 'module' && <ModuleView moduleId={view.moduleId} initialTab={view.tab} onBack={() => setView({ name: 'home' })} onOpen={(moduleId, tab) => setView({ name: 'module', moduleId, tab })} />}
            {view.name === 'admin' && isAdmin && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Pure-black editorial footer with Legal links */}
      <footer className="mt-16 border-t border-white/15 bg-black text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.28em]">Greenstone Audio Academy</div>
            <div className="mt-1 text-[11px] uppercase tracking-[0.22em] text-white/50">Serve with excellence · Every channel, every service</div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-[0.18em] text-white/60">
            <button type="button" onClick={() => setView({ name: 'legal', tab: 'terms' })} className="hover:text-white">Terms of Service</button>
            <button type="button" onClick={() => setView({ name: 'legal', tab: 'privacy' })} className="hover:text-white">Privacy Policy</button>
            <button type="button" onClick={() => setView({ name: 'legal', tab: 'cookies' })} className="hover:text-white">Cookie Policy</button>
            <button type="button" onClick={resetCookies} className="hover:text-white">Cookie Preferences</button>
          </div>
        </div>
      </footer>

      <CookieBanner visible={!cookieAccepted} onAccept={acceptCookies} onOpenPolicy={() => setView({ name: 'legal', tab: 'cookies' })} />
    </div>
  );
}
