import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import * as api from '../api';
import Bracket from '../components/Bracket';
import GroupTable from '../components/GroupTable';
import { Notice } from '../components/Layout';
import MatchDialog from '../components/MatchDialog';
import MatchLines, { StatusPill } from '../components/MatchLines';
import PlayoffSizeSelect from '../components/PlayoffSizeSelect';
import ExcelButton from '../components/ExcelButton';
import ShareButton from '../components/ShareButton';
import StatusBadge, { useFormatDate } from '../components/StatusBadge';
import { useData, useNameOf, usePaths, useShortNameOf } from '../hooks/data';
import { roundLabel, useT } from '../i18n';
import { bracketDone, qualifiers, resolveBracket, seedBracket } from '../lib/playoff';
import { finalPlacings, playerRecord, tournamentPlayerIds } from '../lib/results';
import { matchState } from '../lib/score';
import { activeGroups, allGroupMatchesPlayed, allStandings, sortedMatches } from '../lib/standings';
import type { BestOf, Tournament } from '../types';

type Tab = 'groups' | 'matches' | 'playoff' | 'results';
type Open = { kind: 'group' | 'playoff'; id: string } | null;
type NameFn = (id: string | null | undefined) => string;

export default function TournamentPage() {
  const { id = '' } = useParams();
  const { tournaments, tournamentBySlug } = useData();
  const { t } = useT();
  // адрес может быть коротким (detskiy-budva-2026-10-24) или старым (код из базы)
  const realId = tournamentBySlug[id] ?? id;
  const tour = tournaments.find((x) => x.id === realId);
  if (!tour) {
    return (
      <div className="card p-8 text-center">
        <p className="text-muted mb-4">{t.tournament.notFound}</p>
        <Link to="/" className="btn btn-ghost">
          {t.common.allTournaments}
        </Link>
      </div>
    );
  }
  return <TournamentView key={tour.id} tour={tour} />;
}

function TournamentView({ tour }: { tour: Tournament }) {
  const { isAdmin } = useData();
  const { t } = useT();
  const fmt = useFormatDate();
  const name = useNameOf(tour);
  const short = useShortNameOf(tour);
  const hasPlayoff = tour.playoffSize >= 2;
  const [tab, setTab] = useState<Tab>(tour.status === 'finished' ? 'results' : tour.status === 'playoff' ? 'playoff' : 'groups');
  const [open, setOpen] = useState<Open>(null);
  const canEdit = isAdmin && tour.status !== 'finished';

  const tabs: Tab[] = ['groups', 'matches', ...(hasPlayoff ? (['playoff'] as Tab[]) : []), 'results'];

  return (
    <div>
      <Link to="/" className="text-sm text-muted hover:text-ink">
        {t.common.allTournaments}
      </Link>
      <div className="mt-2 mb-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-2xl font-black leading-tight">{tour.name}</h1>
          <ExcelButton
            run={async () => {
              const { exportTournament } = await import('../lib/excel');
              await exportTournament(t, tour, name);
            }}
          />
        </div>
        <div className="text-sm text-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {fmt(tour.date)} · {t.common.seasonLower} {tour.season} · {tour.bestOf === 3 ? t.match.bestOf3 : t.match.bestOf1}
          {hasPlayoff && ` · ${t.tournament.inPlayoff(tour.playoffSize)}`}
          <StatusBadge status={tour.status} />
        </div>
      </div>

      {isAdmin && <AdminPanel tour={tour} />}

      <div className="flex gap-1 mb-4 overflow-x-auto -mx-4 px-4">
        {tabs.map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition ${
              tab === k ? 'bg-court-700 text-white' : 'bg-white border border-line text-ink hover:bg-court-50'
            }`}
          >
            {t.tournament.tabs[k]}
          </button>
        ))}
      </div>

      {tab === 'groups' && <GroupsTab tour={tour} name={name} short={short} onOpen={(id) => setOpen({ kind: 'group', id })} />}
      {tab === 'matches' && <MatchesTab tour={tour} name={name} short={short} onOpen={(id) => setOpen({ kind: 'group', id })} />}
      {tab === 'playoff' && <PlayoffTab tour={tour} name={short} onOpen={(id) => setOpen({ kind: 'playoff', id })} />}
      {tab === 'results' && <ResultsTab tour={tour} name={name} short={short} />}

      {open?.kind === 'group' && (
        <GroupMatchDialog tour={tour} id={open.id} name={name} short={short} canEdit={canEdit} onClose={() => setOpen(null)} />
      )}
      {open?.kind === 'playoff' && (
        <PlayoffMatchDialog tour={tour} id={open.id} name={name} short={short} canEdit={canEdit} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

// ── Диалоги матчей ──────────────────────────────────────────
interface DialogProps {
  tour: Tournament;
  id: string;
  name: NameFn;
  short: NameFn;
  canEdit: boolean;
  onClose: () => void;
}

function GroupMatchDialog({ tour, id, name, short, canEdit, onClose }: DialogProps) {
  const { t } = useT();
  const m = tour.matches[id];
  if (!m) return null;
  return (
    <MatchDialog
      title={`${t.common.group} ${m.group}`}
      subtitle={tour.name}
      p1={m.p1}
      p2={m.p2}
      name={name}
      short={short}
      sets={m.sets}
      bestOf={tour.bestOf}
      editable={canEdit && tour.status === 'groups'}
      lockedReason={canEdit && tour.status === 'playoff' ? t.match.lockedPlayoff : undefined}
      onSave={(sets) => api.setGroupScore(tour.id, id, sets)}
      onClose={onClose}
    />
  );
}

function PlayoffMatchDialog({ tour, id, name, short, canEdit, onClose }: DialogProps) {
  const { t } = useT();
  const b = resolveBracket(tour);
  const m = b && [...b.rounds.flat(), ...(b.third ? [b.third] : [])].find((x) => x.id === id);
  if (!b || !m) return null;
  return (
    <MatchDialog
      title={m.isThird ? t.round.third : roundLabel(t, m.round, b.rounds.length)}
      subtitle={tour.name}
      p1={m.p1}
      p2={m.p2}
      name={name}
      short={short}
      sets={m.sets}
      bestOf={tour.bestOf}
      editable={canEdit && tour.status === 'playoff'}
      onSave={(sets) => api.setPlayoffScore(tour, id, sets)}
      confirmText={(sets) => {
        const reset = api.playoffMatchesToReset(tour, id, sets);
        return reset.length ? t.match.resetConfirm(reset.length) : null;
      }}
      onClose={onClose}
    />
  );
}

// ── Вкладки ─────────────────────────────────────────────────
interface TabProps {
  tour: Tournament;
  name: NameFn;
  short: NameFn;
  onOpen: (id: string) => void;
}

function GroupsTab({ tour, name, short, onOpen }: TabProps) {
  const { t } = useT();
  const st = allStandings(tour);
  const groups = activeGroups(tour);
  const q = new Set(tour.playoffSize >= 2 ? qualifiers(tour).map((r) => r.playerId) : []);
  const matches = Object.values(tour.matches);
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <GroupTable
          key={g}
          group={g}
          rows={st[g]}
          matches={matches}
          bestOf={tour.bestOf}
          name={name}
          short={short}
          qualified={new Set([...q].filter((id) => (tour.groups[g] ?? []).includes(id)))}
          onOpen={onOpen}
        />
      ))}
      <p className="text-xs text-muted">
        {t.tournament.groupsHint}
        {tour.playoffSize >= 2 && t.tournament.groupsHintPlayoff(tour.playoffSize)}
      </p>
    </div>
  );
}

function MatchesTab({ tour, name, short, onOpen }: TabProps) {
  const { t } = useT();
  const matches = sortedMatches(tour);
  const groups = activeGroups(tour);
  const played = matches.filter((m) => matchState(m.sets, tour.bestOf).complete).length;
  return (
    <div>
      <p className="text-sm text-muted mb-3">
        {t.tournament.playedOf(played, matches.length)}
        {tour.status === 'groups' ? t.tournament.tapToOpenOrEnter : t.tournament.tapToOpen}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g} className="card px-2 py-1">
            <h3 className="font-display font-extrabold text-court-700 pt-3 pb-1 px-2">
              {t.common.group} {g}
            </h3>
            {matches
              .filter((m) => m.group === g)
              .map((m) => (
                <button
                  key={m.id}
                  onClick={() => onOpen(m.id)}
                  className="w-full text-left rounded-xl px-2 py-2 border-b border-line last:border-0 hover:bg-court-50 transition"
                >
                  <div className="flex justify-end mb-0.5">
                    <StatusPill sets={m.sets} bestOf={tour.bestOf} />
                  </div>
                  <MatchLines p1={m.p1} p2={m.p2} name={name} short={short} sets={m.sets} bestOf={tour.bestOf} reserveSets />
                </button>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayoffTab({ tour, name, onOpen }: { tour: Tournament; name: NameFn; onOpen: (id: string) => void }) {
  const { t } = useT();
  if (!tour.playoff) {
    const preview = seedBracket(tour);
    const b = preview && resolveBracket({ playoff: preview, bestOf: tour.bestOf });
    return (
      <div>
        <Notice>{t.tournament.playoffPreview}</Notice>
        {b ? <Bracket bracket={b} bestOf={tour.bestOf} name={name} /> : <p className="text-muted text-sm">{t.tournament.notEnough}</p>}
      </div>
    );
  }
  const b = resolveBracket(tour)!;
  return (
    <div>
      <p className="text-sm text-muted mb-3">{tour.status === 'playoff' ? t.tournament.bracketHintEdit : t.tournament.bracketHint}</p>
      <Bracket bracket={b} bestOf={tour.bestOf} name={name} onOpen={onOpen} />
    </div>
  );
}

function ResultsTab({ tour, name, short }: { tour: Tournament; name: NameFn; short: NameFn }) {
  const { t } = useT();
  const paths = usePaths();
  const placings = finalPlacings(tour);
  const done = tour.status === 'finished';
  const medal = ['🥇', '🥈', '🥉'];
  const th = 'font-semibold px-1 sm:px-2 py-2';
  const td = 'text-center px-1 sm:px-2 whitespace-nowrap';
  return (
    <div>
      {!done && <Notice>{t.tournament.provisional}</Notice>}
      <div className="card overflow-x-auto -mx-2 sm:mx-0">
        <table className="w-full text-[13px] sm:text-sm tabular-nums">
          <thead>
            <tr className="text-[10px] sm:text-[11px] uppercase tracking-wide text-muted bg-court-50">
              <th className={`${th} text-left pl-2 sm:pl-4 w-10 sm:w-16`}>#</th>
              <th className={`${th} text-left`}>{t.common.player}</th>
              <th className={th} title={t.tournament.recordTitle}>
                <span className="sm:hidden">{t.common.matchesShort}</span>
                <span className="hidden sm:inline">{t.common.matches}</span>
              </th>
              <th className={th}>
                <span className="sm:hidden">{t.common.setsShort}</span>
                <span className="hidden sm:inline">{t.common.sets}</span>
              </th>
              <th className={th}>
                <span className="sm:hidden">{t.common.gamesShort}</span>
                <span className="hidden sm:inline">{t.common.games}</span>
              </th>
              <th className={th}>{t.common.points}</th>
              {done && <th className={`${th} pr-2 sm:pr-4 w-10`} aria-label={t.share.button} />}
            </tr>
          </thead>
          <tbody>
            {placings.map((pl) => {
              const r = playerRecord(tour, pl.playerId);
              return (
                <tr key={pl.playerId} className="border-t border-line">
                  <td className="pl-2 sm:pl-4 py-2.5 font-bold">{done && pl.place <= 3 ? medal[pl.place - 1] : pl.place}</td>
                  <td className="py-2.5 font-semibold">
                    <Link to={paths.player(pl.playerId)} className="hover:underline">
                      <span className="sm:hidden">{short(pl.playerId)}</span>
                      <span className="hidden sm:inline">{name(pl.playerId)}</span>
                    </Link>
                  </td>
                  <td className={td}>
                    {r.wins}–{r.losses}
                  </td>
                  <td className={td}>
                    {r.setsFor}–{r.setsAgainst}
                  </td>
                  <td className={td}>
                    {r.gamesFor}–{r.gamesAgainst}
                  </td>
                  <td className={`${td} font-bold text-court-700`}>{done ? pl.points : '—'}</td>
                  {done && (
                    <td className="pr-2 sm:pr-4 text-right">
                      <ShareButton tour={tour} playerId={pl.playerId} compact />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Управление турниром ─────────────────────────────────────
function AdminPanel({ tour }: { tour: Tournament }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);
  const hasPlayoff = tour.playoffSize >= 2;
  const groupsDone = allGroupMatchesPlayed(tour);
  const b = resolveBracket(tour);
  const playoffDone = b ? bracketDone(b) : false;

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-4 mb-5 border-dashed border-court-200 bg-court-50/50">
      <div className="text-[11px] font-bold uppercase tracking-wider text-court-700 mb-3">{t.admin.panel}</div>

      {editing ? (
        <EditInfo tour={tour} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          {tour.status === 'groups' && hasPlayoff && (
            <button
              className="btn btn-primary"
              disabled={busy || !groupsDone}
              onClick={() =>
                run(async () => {
                  const p = seedBracket(tour);
                  if (!p) throw new Error(t.admin.bracketFailed);
                  await api.startPlayoff(tour.id, p);
                })
              }
            >
              {t.admin.startPlayoff}
            </button>
          )}
          {tour.status === 'groups' && !hasPlayoff && (
            <button className="btn btn-primary" disabled={busy || !groupsDone} onClick={() => run(() => api.setStatus(tour.id, 'finished'))}>
              {t.admin.finish}
            </button>
          )}
          {tour.status === 'playoff' && (
            <>
              <button className="btn btn-primary" disabled={busy || !playoffDone} onClick={() => run(() => api.setStatus(tour.id, 'finished'))}>
                {t.admin.finish}
              </button>
              <button
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => confirm(t.admin.cancelPlayoffConfirm) && run(() => api.cancelPlayoff(tour.id))}
              >
                {t.admin.cancelPlayoff}
              </button>
            </>
          )}
          {tour.status === 'finished' && (
            <button
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => run(() => api.setStatus(tour.id, tour.playoff ? 'playoff' : 'groups'))}
            >
              {t.admin.reopen}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => setEditing(true)}>
            {t.admin.settings}
          </button>
          <button
            className="btn btn-danger ml-auto"
            disabled={busy}
            onClick={() =>
              confirm(t.admin.deleteConfirm(tour.name)) &&
              run(async () => {
                await api.deleteTournament(tour.id);
                navigate('/');
              })
            }
          >
            {t.common.delete}
          </button>
        </div>
      )}
      {!editing && tour.status === 'groups' && !groupsDone && <p className="text-xs text-muted mt-2">{t.admin.availableWhenGroups(hasPlayoff)}</p>}
      {!editing && tour.status === 'playoff' && !playoffDone && <p className="text-xs text-muted mt-2">{t.admin.finishAfter(Boolean(b?.third))}</p>}
      {err && <p className="text-sm text-clay-600 mt-2">{err}</p>}
    </div>
  );
}

function EditInfo({ tour, onDone }: { tour: Tournament; onDone: () => void }) {
  const { tournamentSlug } = useData();
  const { t } = useT();
  const [name, setName] = useState(tour.name);
  const [date, setDate] = useState(tour.date);
  const [season, setSeason] = useState(tour.season);
  const [bestOf, setBestOf] = useState<BestOf>(tour.bestOf);
  const [playoffSize, setPlayoffSize] = useState(tour.playoffSize);
  const [thirdPlace, setThirdPlace] = useState(tour.thirdPlace);
  const [busy, setBusy] = useState(false);
  const total = tournamentPlayerIds(tour).length;
  const anyScore = Object.values(tour.matches).some((m) => m.sets.length > 0);
  const canChangePlayoff = tour.status === 'groups';

  return (
    <form
      className="grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await api.updateTournamentInfo(tour.id, {
          // адрес остаётся прежним, даже если поменять название или дату
          slug: tournamentSlug[tour.id],
          name: name.trim(),
          date,
          season: season.trim(),
          ...(anyScore ? {} : { bestOf }),
          ...(canChangePlayoff ? { playoffSize, thirdPlace } : {}),
        });
        setBusy(false);
        onDone();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field label={t.admin.name}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label={t.admin.date}>
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label={t.common.season}>
          <input className="field" value={season} onChange={(e) => setSeason(e.target.value)} required />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 items-end">
        <Field label={t.admin.format}>
          <select className="field" value={bestOf} disabled={anyScore} onChange={(e) => setBestOf(Number(e.target.value) as BestOf)}>
            <option value={1}>{t.match.bestOf1}</option>
            <option value={3}>{t.match.bestOf3}</option>
          </select>
        </Field>
        <Field label={t.admin.playoffCount}>
          <PlayoffSizeSelect value={playoffSize} max={total} disabled={!canChangePlayoff} onChange={setPlayoffSize} />
        </Field>
        <label className="flex items-center gap-2 text-sm pb-2.5">
          <input type="checkbox" checked={thirdPlace} disabled={!canChangePlayoff || playoffSize < 4} onChange={(e) => setThirdPlace(e.target.checked)} />
          {t.admin.thirdPlace}
        </label>
      </div>
      {(anyScore || !canChangePlayoff) && (
        <p className="text-xs text-muted">
          {anyScore && t.admin.formatLocked}
          {!canChangePlayoff && t.admin.playoffLocked}
        </p>
      )}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>
          {t.common.save}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
