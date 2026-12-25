import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import { useData } from './hooks/data';
import { useT } from './i18n';
import Home from './pages/Home';

// Страницы подгружаются по мере открытия — первая загрузка на телефоне быстрее.
const TournamentPage = lazy(() => import('./pages/TournamentPage'));
const NewTournament = lazy(() => import('./pages/NewTournament'));
const PlayerPage = lazy(() => import('./pages/PlayerPage'));
const Players = lazy(() => import('./pages/Players'));
const Rating = lazy(() => import('./pages/Rating'));
const Login = lazy(() => import('./pages/Login'));
const Help = lazy(() => import('./pages/Help'));

function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin, authReady } = useData();
  if (!authReady) return null;
  return isAdmin ? <>{children}</> : <Navigate to="/login" replace />;
}

function Page({ children }: { children: ReactNode }) {
  const { t } = useT();
  return <Suspense fallback={<p className="text-muted py-10 text-center">{t.common.loading}</p>}>{children}</Suspense>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="t/:id" element={<Page><TournamentPage /></Page>} />
        <Route
          path="new"
          element={
            <AdminOnly>
              <Page>
                <NewTournament />
              </Page>
            </AdminOnly>
          }
        />
        <Route path="rating" element={<Page><Rating /></Page>} />
        <Route path="players" element={<Page><Players /></Page>} />
        <Route path="players/:id" element={<Page><PlayerPage /></Page>} />
        <Route path="login" element={<Page><Login /></Page>} />
        <Route path="help" element={<Page><Help /></Page>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
