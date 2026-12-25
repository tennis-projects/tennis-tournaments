import { useState } from 'react';
import { Link, useParams } from 'react-router';
import PointsChart from '../components/PointsChart';
import SetsText from '../components/SetsText';
import ShareButton from '../components/ShareButton';
import { useFormatDate } from '../components/StatusBadge';
import { useData, usePaths } from '../hooks/data';
import { roundLabel, useT } from '../i18n';
import { shortFromFull } from '../lib/names';
import { resolveBracket } from '../lib/playoff';
import { finalPlacings, headToHead, playerRecord, seasonProgress, seasonRating, tournamentPlayerIds } from '../lib/results';
import { pickQuote } from '../lib/quotes';
import { matchState } from '../lib/score';
import { sortedMatches } from '../lib/standings';
import type { BestOf, SetScore, Tournament } from '../types';

export default function PlayerPage() {
  const { id: param = '' } = useParams();
  const { players, tournaments, playerNames, playerShort, playerBySlug } = useData();
  const { t, lang } = useT();
  const fmt = useFormatDate();
  const paths = usePaths();
  // адрес может быть коротким (varvara-batrakova) или старым (код из базы)
  const id = playerBySlug[param] ?? param;
  const player = players.find((p) => p.id === id);
  const mine = tournaments.filter((x) => tournamentPlayerIds(x).includes(id));
  const displayName = player?.name ?? mine[0]?.playerNames[id] ?? t.player.fallback;
  const nm = (tour: Tournament, pid: string | null) => (pid ? playerNames[pid] ?? tour.playerNames[pid] ?? '—' : '—');
  const nmShort = (pid: string) => playerShort[pid] ?? (playerNames[pid] ? shortFromFull(playerNames[pid]) : '—');

  // сезоны, в которых играл, — последний по умолчанию
  const seasons = [...new Set(mine.map((x) => x.season))].sort((a, b) => b.localeCompare(a));
  const [season, setSeason] = useState(seasons[0] ?? '');
  const current = seasons.includes(season) ? season : seasons[0] ?? '';
  const progress = seasonProgress(tournaments, current, id);
  const ranking = seasonRating(tournaments, current, playerNames);
  const rankPlace = ranking.findIndex((r) => r.playerId === id) + 1;

  let wins = 0;
  let losses = 0;
  let titles = 0;
  let podiums = 0;
  const rows = mine.map((tour) => {
    const rec = playerRecord(tour, id);
    const pl = finalPlacings(tour).find((x) => x.playerId === id);
    const done = tour.status === 'finished';
    wins += rec.wins;
    losses += rec.losses;
    if (done && pl?.place === 1) titles++;
    if (done && pl && pl.place <= 3) podiums++;
    return { tour, rec, place: pl?.place, points: pl?.points ?? 0, done };
  });
  const pct = wins + losses ? Math.round((wins / (wins + losses)) * 100) : null;
  const h2h = headToHead(tournaments, id);
  // цитата: после поражения в последнем турнире — Штеффи Граф
  const latest = [...rows].sort((a, b) => b.tour.date.localeCompare(a.tour.date))[0];
  const lostRecently = !!latest && latest.rec.losses > 0;
  const quote = pickQuote(id, lostRecently);
  const quoteLocal = lang === 'ru' ? quote.ru : lang === 'me' ? quote.me : '';

  return (
    <div>
      <Link to="/players" className="text-sm text-muted hover:text-ink">
        {t.common.allPlayers}
      </Link>
      <div className="flex items-center gap-3 mt-2">
        <span className="w-14 h-14 rounded-full bg-court-100 text-court-700 grid place-items-center font-display font-extrabold text-2xl shrink-0">
          {displayName.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-black leading-tight">{displayName}</h1>
          <p className="text-muted text-sm">
            {player?.birthYear ? t.player.born(player.birthYear) : null}
            {player?.birthYear && rankPlace > 0 ? ' · ' : null}
            {rankPlace > 0 && (
              <Link to="/rating" className="hover:underline">
                {t.player.ratingPlace(rankPlace, current)}
              </Link>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3 my-5">
        <Stat label={t.player.tournaments} value={mine.length} />
        <Stat label={t.player.record} value={`${wins}–${losses}`} />
        <Stat label={t.player.winPct} value={pct == null ? '—' : `${pct}%`} />
        <Stat label={`🥇 ${t.player.titles}`} value={titles} />
        <Stat label={t.player.podiums} value={podiums} />
      </div>

      {mine.length > 0 && (
        <figure className="rounded-[1.5rem] bg-court-700 text-white px-5 py-4 mb-6">
          <p className="text-[11px] font-black tracking-widest text-ball uppercase mb-1.5">
            {lostRecently ? t.brand.afterLoss : t.brand.quote}
          </p>
          <blockquote className="font-extrabold text-base sm:text-lg leading-snug">“{quote.text}”</blockquote>
          {quoteLocal && <p className="text-sm text-court-100 mt-1.5 leading-snug">{quoteLocal}</p>}
          <figcaption className="text-xs font-black tracking-wider text-ball uppercase mt-2">— {quote.author}</figcaption>
        </figure>
      )}

      {progress.length > 0 && (
        <div className="mb-6">
          {seasons.length > 1 && (
            <div className="flex justify-end mb-2">
              <select className="field w-auto py-1 text-sm" value={current} onChange={(e) => setSeason(e.target.value)}>
                {seasons.map((s) => (
                  <option key={s} value={s}>
                    {t.common.season} {s}
                  </option>
                ))}
              </select>
            </div>
          )}
          <PointsChart data={progress} label={t.player.pointsChart(current)} formatDate={fmt} />
        </div>
      )}

      <h2 className="font-bold mb-3">{t.player.h2h}</h2>
      {h2h.length === 0 ? (
        <p className="text-muted text-sm mb-6">{t.player.h2hNone}</p>
      ) : (
        <div className="card divide-y divide-line mb-6">
          {h2h.map((r) => (
            <Link key={r.opponentId} to={paths.player(r.opponentId)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-court-50">
              <span className="flex-1 min-w-0 truncate font-semibold text-sm">
                <span className="sm:hidden">{nmShort(r.opponentId)}</span>
                <span className="hidden sm:inline">{playerNames[r.opponentId] ?? nmShort(r.opponentId)}</span>
              </span>
              <span className="tabular-nums text-sm font-bold">
                <span className="text-court-600">{r.wins}</span>
                <span className="text-muted mx-1">–</span>
                <span className="text-clay-600">{r.losses}</span>
              </span>
              <span className="w-24 h-1.5 rounded-full bg-clay-100 overflow-hidden hidden sm:block" aria-hidden>
                <span className="block h-full bg-court-500" style={{ width: `${(r.wins / (r.wins + r.losses)) * 100}%` }} />
              </span>
            </Link>
          ))}
        </div>
      )}

      <h2 className="font-bold mb-3">{t.player.history}</h2>
      {rows.length === 0 && <p className="text-muted text-sm">{t.player.noHistory}</p>}
      <div className="space-y-3">
        {rows.map(({ tour, rec, place, points, done }) => (
          <details key={tour.id} className="card group">
            <summary className="list-none cursor-pointer p-4 flex items-center gap-3">
              <span
                className={`w-10 h-10 rounded-full grid place-items-center font-display font-extrabold shrink-0 ${
                  done && place === 1 ? 'bg-ball text-court-900' : 'bg-court-50 text-court-700'
                }`}
              >
                {place ?? '–'}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{tour.name}</div>
                <div className="text-xs text-muted">
                  {fmt(tour.date)} · {t.player.matchesSets(rec.wins, rec.losses, rec.setsFor, rec.setsAgainst)}
                  {done && place ? t.player.plusPoints(points) : t.player.ongoing}
                </div>
              </div>
              <span className="text-muted text-sm group-open:rotate-180 transition">▾</span>
            </summary>
            <div className="px-4 pb-3 text-sm">
              {sortedMatches(tour)
                .filter((m) => m.p1 === id || m.p2 === id)
                .map((m) => (
                  <MatchLine
                    key={m.id}
                    label={`${t.common.group} ${m.group}`}
                    me={id}
                    p1={m.p1}
                    p2={m.p2}
                    sets={m.sets}
                    bestOf={tour.bestOf}
                    nm={(x) => nm(tour, x)}
                  />
                ))}
              {(() => {
                const b = resolveBracket(tour);
                if (!b) return null;
                return [...b.rounds.flat(), ...(b.third ? [b.third] : [])]
                  .filter((m) => m.p1 && m.p2 && (m.p1 === id || m.p2 === id))
                  .map((m) => (
                    <MatchLine
                      key={m.id}
                      label={m.isThird ? t.player.forThird : roundLabel(t, m.round, b.rounds.length)}
                      me={id}
                      p1={m.p1}
                      p2={m.p2}
                      sets={m.sets}
                      bestOf={tour.bestOf}
                      nm={(x) => nm(tour, x)}
                    />
                  ));
              })()}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                <Link to={paths.tournament(tour.id)} className="text-court-600 hover:underline">
                  {t.player.openTournament}
                </Link>
                {done && <ShareButton tour={tour} playerId={id} />}
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-2.5 sm:p-3 min-w-0">
      <div className="font-display text-lg sm:text-xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] sm:text-xs text-muted leading-tight">{label}</div>
    </div>
  );
}

function MatchLine(props: {
  label: string;
  me: string;
  p1: string | null;
  p2: string | null;
  sets: SetScore[];
  bestOf: BestOf;
  nm: (id: string | null) => string;
}) {
  const { label, me, p1, p2, sets, bestOf, nm } = props;
  const { t } = useT();
  const meFirst = p1 === me;
  const opp = meFirst ? p2 : p1;
  const st = matchState(sets, bestOf);
  const won = st.complete && (st.winner === 1) === meFirst;
  return (
    <div className="flex items-center gap-2 py-1.5 border-t border-line">
      <span className="text-[11px] text-muted w-24 shrink-0 truncate">{label}</span>
      <span className="flex-1 truncate">
        {t.player.vs} {nm(opp)}
      </span>
      {st.complete ? (
        <span className={`font-bold tabular-nums whitespace-nowrap ${won ? 'text-court-600' : 'text-clay-600'}`}>
          {won ? t.player.winLetter : t.player.lossLetter} <SetsText sets={sets} flip={!meFirst} />
        </span>
      ) : st.started ? (
        <span className="tabular-nums text-clay-600 whitespace-nowrap">
          <SetsText sets={sets} flip={!meFirst} /> …
        </span>
      ) : (
        <span className="text-muted">—</span>
      )}
    </div>
  );
}
