import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { firebaseConfigured, logout } from '../firebase';
import { useData } from '../hooks/data';
import { LANGS, useT } from '../i18n';
import WelcomeDialog from './Welcome';
import { Logo } from './Art';

const navCls = ({ isActive }: { isActive: boolean }) =>
  `px-3.5 py-1.5 rounded-full text-sm font-extrabold transition-colors whitespace-nowrap ${
    isActive ? 'bg-white text-court-700' : 'text-court-100 hover:text-white'
  }`;

export default function Layout() {
  const { user, isAdmin, role, error, loading } = useData();
  const { t } = useT();
  const [spin, setSpin] = useState(0); // счётчик нажатий на логотип — каждый раз заново запускает анимацию мяча

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-court-700 text-white">
        <div className="max-w-5xl mx-auto px-4 pt-4 pb-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Link to="/" className="flex items-center gap-2 mr-auto" onClick={() => setSpin((n) => n + 1)}>
            <Logo key={spin} className={`w-14 h-auto ${spin ? 'logo-anim' : ''}`} />
            <span className="font-display font-black text-lg tracking-tight" aria-label={t.appName}>
              <span className="font-bold text-ball">My</span>Tennis<span className="text-ball">Tour</span>
            </span>
          </Link>
          <div className="text-xs order-2 sm:order-3 flex items-center gap-2.5">
            <LangSwitch />
            {user ? (
              <>
                {isAdmin && (
                  <span className="rounded-full bg-clay-500 px-2 py-0.5 font-bold">{role === 'coach' ? t.role.coach : t.role.admin}</span>
                )}
                <button className="text-court-100 hover:text-white underline underline-offset-2" onClick={() => logout()}>
                  {t.auth.logout}
                </button>
              </>
            ) : (
              <Link to="/login" className="text-court-100 hover:text-white underline underline-offset-2">
                {t.auth.login}
              </Link>
            )}
          </div>
          <nav className="flex items-center gap-1 order-3 sm:order-2 w-full sm:w-auto -mx-1">
            <NavLink to="/" end className={navCls}>
              {t.nav.tournaments}
            </NavLink>
            <NavLink to="/rating" className={navCls}>
              {t.nav.rating}
            </NavLink>
            <NavLink to="/players" className={navCls}>
              {t.nav.players}
            </NavLink>
            <NavLink
              to="/help"
              title={t.nav.help}
              aria-label={t.nav.help}
              className={({ isActive }) =>
                `ml-auto sm:ml-1 w-8 h-8 rounded-full grid place-items-center font-bold text-sm transition-colors ${
                  isActive ? 'bg-white text-court-700' : 'bg-white/10 text-white hover:bg-white/20'
                }`
              }
            >
              ?
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        {!firebaseConfigured && <Notice tone="warn">{t.common.firebaseMissing}</Notice>}
        {error && (
          <Notice tone="warn">
            {t.common.dbError}
            {error}
          </Notice>
        )}
        {loading ? <p className="text-muted py-10 text-center">{t.common.loading}</p> : <Outlet />}
      </main>

      <footer className="text-center text-xs text-muted py-6">{t.common.autoUpdate}</footer>
      <WelcomeDialog />
    </div>
  );
}

function LangSwitch() {
  const { lang, setLang } = useT();
  return (
    <div className="flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          title={l.full}
          aria-pressed={lang === l.code}
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition ${
            lang === l.code ? 'bg-white text-court-900' : 'text-court-100 hover:text-white'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`mb-4 rounded-2xl px-4 py-3 text-sm ${tone === 'warn' ? 'bg-clay-100 text-clay-600' : 'bg-court-50 text-court-700'}`}>
      {children}
    </div>
  );
}
