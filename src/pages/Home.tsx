import { Link } from 'react-router';
import { CourtScene, Trophy } from '../components/Art';
import ExcelButton from '../components/ExcelButton';
import StatusBadge, { useFormatDate } from '../components/StatusBadge';
import { useData, useNameOf, usePaths } from '../hooks/data';
import { useT } from '../i18n';
import { finalPlacings, tournamentPlayerIds } from '../lib/results';
import type { Tournament } from '../types';

export default function Home() {
  const { tournaments, players, playerNames, isAdmin } = useData();
  const { t } = useT();

  const bySeason = new Map<string, Tournament[]>();
  for (const x of tournaments) {
    const list = bySeason.get(x.season) ?? [];
    list.push(x);
    bySeason.set(x.season, list);
  }
  const seasons = [...bySeason.keys()].sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <div className="card mb-6 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch gap-4">
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-3 py-1">
          <div>
            <p className="text-xs font-black tracking-widest text-court-500 mb-1">{t.brand.slogan}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-black leading-tight">{t.home.title}</h1>
            <p className="text-muted text-sm mt-1">{t.brand.sloganLocal || t.home.subtitle}</p>
          </div>
          {isAdmin && (
            <Link to="/new" className="btn btn-primary self-start">
              {t.home.newTournament}
            </Link>
          )}
        </div>
        <CourtScene className="w-full h-40 sm:w-72 sm:h-auto sm:min-h-48 shrink-0" />
      </div>

      {tournaments.length === 0 && (
        <div className="card p-8 text-center text-muted">
          {t.home.empty}
          {isAdmin && t.home.emptyAdmin}
        </div>
      )}

      {seasons.map((s) => (
        <section key={s} className="mb-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">
            {t.common.season} {s}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {bySeason.get(s)!.map((x) => (
              <TournamentCard key={x.id} tour={x} />
            ))}
          </div>
        </section>
      ))}

      {isAdmin && tournaments.length > 0 && (
        <div className="card p-4 flex flex-wrap items-center gap-3 bg-court-50">
          <p className="text-xs text-muted flex-1 min-w-48">{t.excel.allHint}</p>
          <ExcelButton
            label={t.excel.all}
            run={async () => {
              const { exportAll } = await import('../lib/excel');
              await exportAll(t, players, tournaments, playerNames);
            }}
          />
        </div>
      )}
    </div>
  );
}

function TournamentCard({ tour }: { tour: Tournament }) {
  const { t } = useT();
  const fmt = useFormatDate();
  const name = useNameOf(tour);
  const paths = usePaths();
  const winner = tour.status === 'finished' ? finalPlacings(tour)[0] : null;
  return (
    <Link to={paths.tournament(tour.id)} className="card p-4 block hover:shadow-lg hover:-translate-y-0.5 transition">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-bold truncate">{tour.name}</div>
          <div className="text-sm text-muted">
            {fmt(tour.date)} · {t.home.playersCount(tournamentPlayerIds(tour).length)}
          </div>
        </div>
        <StatusBadge status={tour.status} />
      </div>
      {winner && (
        <div className="mt-3 text-sm flex items-center gap-2">
          <Trophy className="w-7 h-7 shrink-0" />
          <span className="font-semibold">{name(winner.playerId)}</span>
        </div>
      )}
    </Link>
  );
}
