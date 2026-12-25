import { Link } from 'react-router';
import type { BestOf, GroupMatch } from '../types';
import type { StandingRow } from '../lib/standings';
import { matchState } from '../lib/score';
import SetsText from './SetsText';
import { usePaths } from '../hooks/data';
import { useT } from '../i18n';

interface Props {
  group: string;
  rows: StandingRow[];
  matches: GroupMatch[];
  bestOf: BestOf;
  name: (id: string) => string;
  short: (id: string) => string;
  qualified: Set<string>;
  onOpen: (matchId: string) => void;
}

/**
 * Шахматка группы. Строки и столбцы идут в одном порядке — по текущим местам,
 * поэтому пустые серые клетки стоят по диагонали, а в клетке «строка × столбец»
 * счёт матча этих двух игроков со стороны игрока строки.
 * До 5 игроков таблица ужимается по ширине экрана телефона, больше — листается вбок.
 */
export default function GroupTable({ group, rows, matches, bestOf, name, short, qualified, onOpen }: Props) {
  const paths = usePaths();
  const { t } = useT();
  const order = rows.map((r) => r.playerId);
  const n = order.length;
  const fits = n <= 5;

  const cell = (row: string, col: string) => {
    if (row === col) return <td key={col} className="bg-paper border-l border-line" />;
    const m = matches.find((x) => (x.p1 === row && x.p2 === col) || (x.p1 === col && x.p2 === row));
    if (!m) return <td key={col} className="border-l border-line" />;
    const flip = m.p2 === row;
    const st = matchState(m.sets, bestOf);
    const won = st.winner != null && (st.winner === 1) !== flip;
    return (
      <td key={col} className="border-l border-line p-0">
        <button
          onClick={() => onOpen(m.id)}
          className={`w-full min-h-11 px-0.5 sm:px-2 py-1.5 text-center hover:bg-court-50 transition text-[11px] sm:text-[13px] tabular-nums ${
            !st.started ? 'text-line' : !st.complete ? 'text-clay-600' : won ? 'font-bold text-ink' : 'text-muted'
          }`}
          title={`${name(row)} — ${name(col)}`}
        >
          {st.started ? (
            <>
              <SetsText sets={m.sets} flip={flip} stackOnMobile />
              {!st.complete && <span className="block text-[10px]">{t.match.inProgressCell}</span>}
            </>
          ) : (
            '—'
          )}
        </button>
      </td>
    );
  };

  // ширины колонок при ужатой таблице (в %): имя, каждый соперник, каждая из 3 колонок статистики
  const nameW = 31;
  const statW = [9, 9, 12]; // матчи, сеты, геймы (в геймах бывает «39–27»)
  const resW = (100 - nameW - statW.reduce((a, b) => a + b, 0)) / Math.max(n, 1);

  const th = 'font-semibold px-0.5 sm:px-2 py-2';
  const tdStat = 'text-center px-0 sm:px-2 whitespace-nowrap text-[11px] sm:text-sm';

  return (
    <div className="card overflow-hidden -mx-2 sm:mx-0">
      <div className="px-3 sm:px-4 py-2.5 bg-court-50 flex items-center justify-between">
        <h3 className="font-display font-extrabold text-court-700">
          {t.common.group} {group}
        </h3>
        {qualified.size > 0 && (
          <span className="text-[11px] text-muted flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-ball border border-court-700" /> {t.tournament.toPlayoff}
          </span>
        )}
      </div>
      <div className={fits ? '' : 'overflow-x-auto'}>
        <table className={`w-full tabular-nums border-collapse ${fits ? 'table-fixed' : ''}`}>
          {fits && (
            <colgroup>
              <col style={{ width: `${nameW}%` }} />
              {order.map((id) => (
                <col key={id} style={{ width: `${resW}%` }} />
              ))}
              {statW.map((w, i) => (
                <col key={i} style={{ width: `${w}%` }} />
              ))}
            </colgroup>
          )}
          <thead>
            <tr className="text-[10px] sm:text-[11px] uppercase tracking-wide text-muted">
              <th className={`${th} text-left pl-1.5 sm:pl-4`}>{t.common.player}</th>
              {order.map((id, i) => (
                <th key={id} className={`${th} border-l border-line ${fits ? '' : 'min-w-14'}`} title={name(id)}>
                  {i + 1}
                </th>
              ))}
              <th className={`${th} border-l border-line`} title={t.common.matches}>
                <span className="sm:hidden">{t.common.matchesShort}</span>
                <span className="hidden sm:inline">{t.common.matches}</span>
              </th>
              <th className={th} title={t.common.sets}>
                <span className="sm:hidden">{t.common.setsShort}</span>
                <span className="hidden sm:inline">{t.common.sets}</span>
              </th>
              <th className={`${th} pr-0.5 sm:pr-4`} title={t.common.games}>
                <span className="sm:hidden">{t.common.gamesShort}</span>
                <span className="hidden sm:inline">{t.common.games}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.playerId} className="border-t border-line">
                <td className={`pl-1.5 sm:pl-4 pr-0.5 py-1.5 ${fits ? '' : 'sticky left-0 bg-white z-10 min-w-28'}`}>
                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                    <span
                      className={`inline-grid place-items-center shrink-0 w-4 h-4 sm:w-6 sm:h-6 rounded-full text-[10px] sm:text-xs font-bold ${
                        qualified.has(r.playerId) ? 'bg-ball text-court-900' : 'text-muted'
                      }`}
                    >
                      {r.place}
                    </span>
                    <Link
                      to={paths.player(r.playerId)}
                      className="font-semibold text-[12px] sm:text-sm leading-tight break-words min-w-0 hover:underline sm:truncate"
                      title={name(r.playerId)}
                    >
                      <span className="sm:hidden">{short(r.playerId)}</span>
                      <span className="hidden sm:inline">{name(r.playerId)}</span>
                    </Link>
                  </div>
                </td>
                {order.map((col) => cell(r.playerId, col))}
                <td className={`${tdStat} border-l border-line font-bold`}>
                  {r.wins}–{r.losses}
                </td>
                <td className={tdStat}>
                  {r.setsFor}–{r.setsAgainst}
                </td>
                <td className={`${tdStat} pr-0.5 sm:pr-4`}>
                  {r.gamesFor}–{r.gamesAgainst}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
