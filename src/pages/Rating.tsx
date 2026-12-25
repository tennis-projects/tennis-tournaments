import { useState } from 'react';
import { Link } from 'react-router';
import { useData, usePaths } from '../hooks/data';
import { shortFromFull } from '../lib/names';
import { PARTICIPATION_POINTS, PLACE_POINTS, PROGRESS_POINTS, seasonRating } from '../lib/results';

export default function Rating() {
  const { tournaments, playerNames, playerShort } = useData();
  const paths = usePaths();
  const seasons = [...new Set(tournaments.map((t) => t.season))].sort((a, b) => b.localeCompare(a));
  const [season, setSeason] = useState(seasons[0] ?? '');
  const current = seasons.includes(season) ? season : seasons[0] ?? '';
  const rows = seasonRating(tournaments, current, playerNames);
  const finishedCount = tournaments.filter((t) => t.season === current && t.status === 'finished').length;

  const th = 'font-semibold px-1 sm:px-2 py-2';
  const td = 'text-center px-1 sm:px-2 py-2.5 whitespace-nowrap';

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Рейтинг сезона</h1>
          <p className="text-sm text-muted mt-1">Учитываются завершённые турниры: {finishedCount}</p>
        </div>
        {seasons.length > 0 && (
          <select className="field w-auto" value={current} onChange={(e) => setSeason(e.target.value)}>
            {seasons.map((s) => (
              <option key={s} value={s}>
                Сезон {s}
              </option>
            ))}
          </select>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="card p-8 text-center text-muted">В этом сезоне ещё нет завершённых турниров.</div>
      ) : (
        <div className="card overflow-x-auto -mx-2 sm:mx-0">
          <table className="w-full text-[13px] sm:text-sm tabular-nums">
            <thead>
              <tr className="text-[10px] sm:text-[11px] uppercase tracking-wide text-muted bg-court-50">
                <th className={`${th} text-left pl-2 sm:pl-4 w-8`}>#</th>
                <th className={`${th} text-left`}>Игрок</th>
                <th className={th}>Очки</th>
                <th className={th} title="Сыграно турниров">
                  <span className="sm:hidden">Т</span>
                  <span className="hidden sm:inline">Турн.</span>
                </th>
                <th className={th} title="Золото — 1 места">
                  🥇
                </th>
                <th className={th} title="Серебро — 2 места">
                  🥈
                </th>
                <th className={th} title="Победы – поражения в матчах">
                  В–П
                </th>
                <th className={th} title="Процент выигранных матчей">
                  %
                </th>
                <th className={`${th} pr-2 sm:pr-4`} title="Лучшее место">
                  <span className="sm:hidden">Луч.</span>
                  <span className="hidden sm:inline">Лучшее</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.playerId} className="border-t border-line">
                  <td className="pl-2 sm:pl-4 py-2.5">
                    <span
                      className={`inline-grid place-items-center w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs font-bold ${
                        i === 0 ? 'bg-ball text-court-900' : i < 3 ? 'bg-court-100 text-court-700' : 'text-muted'
                      }`}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="py-2.5 font-semibold max-w-28 sm:max-w-none truncate">
                    <Link to={paths.player(r.playerId)} className="hover:underline">
                      <span className="sm:hidden">{playerShort[r.playerId] ?? shortFromFull(r.name)}</span>
                      <span className="hidden sm:inline">{r.name}</span>
                    </Link>
                  </td>
                  <td className={`${td} font-display font-bold text-court-700`}>{r.points}</td>
                  <td className={td}>{r.tournaments}</td>
                  <td className={td}>{r.titles || '—'}</td>
                  <td className={td}>{r.silvers || '—'}</td>
                  <td className={td}>
                    {r.wins}–{r.losses}
                  </td>
                  <td className={`${td} text-muted`}>{r.winPct == null ? '—' : `${r.winPct}%`}</td>
                  <td className={`${td} pr-2 sm:pr-4`}>{r.best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="mt-4 text-sm text-muted">
        <summary className="cursor-pointer">Как начисляются очки</summary>
        <div className="mt-2 card p-4 text-ink">
          <p className="mb-2">За каждый завершённый турнир:</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {PLACE_POINTS.map((p, i) => (
              <span key={i} className="rounded-lg bg-court-50 px-2 py-1 text-xs">
                {i + 1} место — <b>{p}</b>
              </span>
            ))}
            <span className="rounded-lg bg-court-50 px-2 py-1 text-xs">
              выиграл матч в группе или вышел в плей-офф — <b>{PROGRESS_POINTS}</b>
            </span>
            <span className="rounded-lg bg-court-50 px-2 py-1 text-xs">
              за участие — <b>{PARTICIPATION_POINTS}</b>
            </span>
          </div>
          <p className="text-muted text-xs">
            Если 3 место делят двое (нет матча за 3 место), оба получают очки за 3 место. При равенстве очков выше тот, у кого больше
            золотых медалей, затем больше побед в матчах, затем лучше разница геймов. % — доля выигранных матчей за сезон.
          </p>
        </div>
      </details>
    </div>
  );
}
