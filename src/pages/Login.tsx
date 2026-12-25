import { useState } from 'react';
import { Navigate } from 'react-router';
import { loadAuth, logout } from '../firebase';
import { useData } from '../hooks/data';
import { useT } from '../i18n';

export default function Login() {
  const { user, isAdmin, authReady } = useData();
  const { t } = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!authReady) return null;
  if (user && isAdmin) return <Navigate to="/" replace />;

  if (user && !isAdmin) {
    return (
      <div className="card p-6 max-w-md mx-auto">
        <h1 className="font-display text-xl font-black mb-2">{t.auth.noRights}</h1>
        <p className="text-sm text-muted mb-3">{t.auth.noRightsText(user.email ?? '')}</p>
        <code className="block bg-court-50 rounded-lg p-3 text-sm break-all mb-4 select-all">{user.uid}</code>
        <button className="btn btn-ghost" onClick={() => logout()}>
          {t.auth.logout}
        </button>
      </div>
    );
  }

  return (
    <form
      className="card p-6 max-w-sm mx-auto"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr('');
        try {
          const { auth, mod } = await loadAuth();
          await mod.signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (e: unknown) {
          const code = (e as { code?: string }).code ?? '';
          setErr(t.auth.errors[code] ?? t.auth.errors.default);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="font-display text-xl font-black mb-1">{t.auth.login}</h1>
      <p className="text-sm text-muted mb-5">{t.auth.parentsNoLogin}</p>
      <label className="block mb-3">
        <span className="label">{t.auth.email}</span>
        <input className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label className="block mb-4">
        <span className="label">{t.auth.password}</span>
        <input
          className="field"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {err && <p className="text-sm text-clay-600 mb-3">{err}</p>}
      {info && <p className="text-sm text-court-600 mb-3">{info}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? t.auth.submitting : t.auth.submit}
      </button>
      <button
        type="button"
        className="mt-3 text-sm text-muted hover:text-ink underline underline-offset-2 w-full"
        onClick={async () => {
          if (!email) {
            setErr(t.auth.enterEmailToReset);
            return;
          }
          try {
            const { auth, mod } = await loadAuth();
            await mod.sendPasswordResetEmail(auth, email.trim());
            setInfo(t.auth.resetSent);
            setErr('');
          } catch {
            setErr(t.auth.resetFailed);
          }
        }}
      >
        {t.auth.forgot}
      </button>
    </form>
  );
}
