/**
 * Выгрузка в Excel (.xlsx) прямо в браузере.
 * Библиотека подгружается только при нажатии на кнопку, чтобы не замедлять открытие сайта.
 */
import type { Dict } from '../i18n';
import { roundLabel } from '../i18n';
import type { Player, SetScore, Tournament } from '../types';
import { resolveBracket } from './playoff';
import { finalPlacings, playerRecord, seasonRating, tournamentPlayerIds, type SeasonRow } from './results';
import { formatSets, matchState } from './score';
import { activeGroups, allStandings, sortedMatches } from './standings';

type Cell = string | number | null | { value: string | number; fontWeight?: 'bold'; backgroundColor?: string; align?: 'center' | 'left' | 'right' };
type Sheet = { sheet: string; data: Cell[][]; columns?: { width?: number }[] };
type NameFn = (id: string | null | undefined) => string;

const HEAD = '#DCECDF';
const h = (v: string): Cell => ({ value: v, fontWeight: 'bold', backgroundColor: HEAD });
const b = (v: string | number): Cell => ({ value: v, fontWeight: 'bold' });
/** имя листа в Excel: до 31 символа, без []:*?/\ */
const sheetName = (s: string) => s.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31);

async function save(sheets: Sheet[], fileName: string) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile(sheets.map((s) => ({ ...s, sheet: sheetName(s.sheet) }))).toFile(fileName);
}

function statusText(t: Dict, sets: SetScore[], bestOf: Tournament['bestOf'], ready = true) {
  const s = matchState(sets, bestOf);
  if (!ready) return t.match.waiting;
  return s.complete ? t.match.finished : s.started ? t.match.inProgress : t.match.notPlayed;
}

function winnerOf(sets: SetScore[], bestOf: Tournament['bestOf'], p1: string | null, p2: string | null) {
  const s = matchState(sets, bestOf);
  return s.winner === 1 ? p1 : s.winner === 2 ? p2 : null;
}

function tournamentSheets(t: Dict, tour: Tournament, name: NameFn, prefix = ''): Sheet[] {
  const C = t.excel.cols;
  const out: Sheet[] = [];

  // Группы: шахматка, как на сайте
  const st = allStandings(tour);
  const groupRows: Cell[][] = [];
  let maxN = 0;
  for (const g of activeGroups(tour)) {
    const rows = st[g];
    const order = rows.map((r) => r.playerId);
    maxN = Math.max(maxN, order.length);
    groupRows.push([b(`${t.common.group} ${g}`)]);
    groupRows.push([h('#'), h(t.common.player), ...order.map((_, i) => h(String(i + 1))), h(t.common.matches), h(t.common.sets), h(t.common.games)]);
    for (const r of rows) {
      const cells: Cell[] = order.map((col) => {
        if (col === r.playerId) return { value: '', backgroundColor: '#EEEEEE' };
        const m = Object.values(tour.matches).find((x) => (x.p1 === r.playerId && x.p2 === col) || (x.p1 === col && x.p2 === r.playerId));
        if (!m || m.sets.length === 0) return '';
        return { value: formatSets(m.sets, m.p2 === r.playerId), align: 'center' };
      });
      groupRows.push([
        r.place,
        name(r.playerId),
        ...cells,
        { value: `${r.wins}–${r.losses}`, align: 'center' },
        { value: `${r.setsFor}–${r.setsAgainst}`, align: 'center' },
        { value: `${r.gamesFor}–${r.gamesAgainst}`, align: 'center' },
      ]);
    }
    groupRows.push([]);
  }
  out.push({ sheet: prefix + t.excel.sheets.groups, data: groupRows, columns: [{ width: 5 }, { width: 26 }, ...Array(maxN).fill({ width: 14 }), { width: 9 }, { width: 9 }, { width: 9 }] });

  // Матчи групп
  const matchRows: Cell[][] = [[h(t.common.group), h(C.p1), h(C.p2), h(C.score), h(C.winner), h(C.status)]];
  for (const m of sortedMatches(tour)) {
    const w = winnerOf(m.sets, tour.bestOf, m.p1, m.p2);
    matchRows.push([m.group, name(m.p1), name(m.p2), formatSets(m.sets), w ? name(w) : '', statusText(t, m.sets, tour.bestOf)]);
  }
  out.push({ sheet: prefix + t.excel.sheets.matches, data: matchRows, columns: [{ width: 8 }, { width: 24 }, { width: 24 }, { width: 18 }, { width: 24 }, { width: 14 }] });

  // Плей-офф
  const br = resolveBracket(tour);
  if (br) {
    const R = br.rounds.length;
    const rows: Cell[][] = [[h(C.stage), h(C.p1), h(C.p2), h(C.score), h(C.winner)]];
    for (const m of [...br.rounds.flat(), ...(br.third ? [br.third] : [])]) {
      const stage = m.isThird ? t.round.third : roundLabel(t, m.round, R);
      const p1 = m.p1 ? name(m.p1) : m.bye1 ? t.match.bye : '';
      const p2 = m.p2 ? name(m.p2) : m.bye2 ? t.match.bye : '';
      rows.push([stage, p1, p2, formatSets(m.sets), m.winner ? name(m.winner) : '']);
    }
    out.push({ sheet: prefix + t.excel.sheets.playoff, data: rows, columns: [{ width: 18 }, { width: 24 }, { width: 24 }, { width: 18 }, { width: 24 }] });
  }

  // Итоги
  const done = tour.status === 'finished';
  const res: Cell[][] = [[h(C.place), h(t.common.player), h(t.common.matches), h(t.common.sets), h(t.common.games), h(t.common.points)]];
  for (const pl of finalPlacings(tour)) {
    const r = playerRecord(tour, pl.playerId);
    res.push([pl.place, name(pl.playerId), `${r.wins}–${r.losses}`, `${r.setsFor}–${r.setsAgainst}`, `${r.gamesFor}–${r.gamesAgainst}`, done ? pl.points : '']);
  }
  out.push({ sheet: prefix + t.excel.sheets.results, data: res, columns: [{ width: 8 }, { width: 26 }, { width: 9 }, { width: 9 }, { width: 9 }, { width: 8 }] });
  return out;
}

function ratingSheet(t: Dict, rows: SeasonRow[], season: string, name: NameFn): Sheet {
  const C = t.excel.cols;
  const data: Cell[][] = [
    [h('#'), h(t.common.player), h(t.common.points), h(C.tournaments), h(C.gold), h(C.silver), h(t.common.matches), h(C.pct), h(C.best)],
    ...rows.map((r, i) => [
      i + 1,
      name(r.playerId) === '—' ? r.name : name(r.playerId),
      b(r.points),
      r.tournaments,
      r.titles,
      r.silvers,
      `${r.wins}–${r.losses}`,
      r.winPct == null ? '' : r.winPct,
      r.best,
    ] as Cell[]),
  ];
  return { sheet: `${t.excel.sheets.rating} ${season}`, data, columns: [{ width: 5 }, { width: 26 }, { width: 8 }, { width: 10 }, { width: 8 }, { width: 8 }, { width: 9 }, { width: 9 }, { width: 13 }] };
}

const fileSafe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'export';

export async function exportTournament(t: Dict, tour: Tournament, name: NameFn) {
  await save(tournamentSheets(t, tour, name), `${fileSafe(tour.name)} ${tour.date}.xlsx`);
}

export async function exportRating(t: Dict, tournaments: Tournament[], season: string, names: Record<string, string>, name: NameFn) {
  await save([ratingSheet(t, seasonRating(tournaments, season, names), season, name)], `${fileSafe(t.rating.title)} ${season}.xlsx`);
}

/** Всё одним файлом: игроки, турниры, все матчи, рейтинг каждого сезона. Это и резервная копия. */
export async function exportAll(t: Dict, players: Player[], tournaments: Tournament[], names: Record<string, string>) {
  const C = t.excel.cols;
  const name: NameFn = (id) => (id ? names[id] ?? tournaments.find((x) => x.playerNames[id])?.playerNames[id] ?? '—' : '—');

  const playersSheet: Sheet = {
    sheet: t.excel.sheets.players,
    data: [[h(t.players.firstName), h(t.players.lastName), h(C.birthYear), h(C.tournaments)], ...players.map((p) => [p.firstName, p.lastName, p.birthYear ?? '', tournaments.filter((x) => tournamentPlayerIds(x).includes(p.id)).length] as Cell[])],
    columns: [{ width: 18 }, { width: 22 }, { width: 14 }, { width: 10 }],
  };

  const sorted = [...tournaments].sort((a, b2) => a.date.localeCompare(b2.date));
  const tourSheet: Sheet = {
    sheet: t.excel.sheets.tournaments,
    data: [
      [h(C.tournament), h(C.date), h(C.season), h(C.status), h(C.format), h(C.playersCount), h(C.champion)],
      ...sorted.map((x) => {
        const champ = x.status === 'finished' ? finalPlacings(x)[0] : null;
        return [x.name, x.date, x.season, t.status[x.status], x.bestOf === 3 ? t.match.bestOf3 : t.match.bestOf1, tournamentPlayerIds(x).length, champ ? name(champ.playerId) : ''] as Cell[];
      }),
    ],
    columns: [{ width: 28 }, { width: 12 }, { width: 10 }, { width: 16 }, { width: 18 }, { width: 9 }, { width: 24 }],
  };

  const matchRows: Cell[][] = [[h(C.tournament), h(C.date), h(C.stage), h(C.p1), h(C.p2), h(C.score), h(C.winner)]];
  for (const x of sorted) {
    for (const m of sortedMatches(x)) {
      const w = winnerOf(m.sets, x.bestOf, m.p1, m.p2);
      matchRows.push([x.name, x.date, `${t.common.group} ${m.group}`, name(m.p1), name(m.p2), formatSets(m.sets), w ? name(w) : '']);
    }
    const br = resolveBracket(x);
    if (br) {
      for (const m of [...br.rounds.flat(), ...(br.third ? [br.third] : [])]) {
        if (!m.p1 || !m.p2) continue;
        matchRows.push([x.name, x.date, m.isThird ? t.round.third : roundLabel(t, m.round, br.rounds.length), name(m.p1), name(m.p2), formatSets(m.sets), m.winner ? name(m.winner) : '']);
      }
    }
  }
  const matchesSheet: Sheet = { sheet: t.excel.sheets.matches, data: matchRows, columns: [{ width: 26 }, { width: 12 }, { width: 16 }, { width: 24 }, { width: 24 }, { width: 18 }, { width: 24 }] };

  const seasons = [...new Set(tournaments.map((x) => x.season))].sort((a, b2) => b2.localeCompare(a));
  const ratingSheets = seasons.map((s) => ratingSheet(t, seasonRating(tournaments, s, names), s, name));

  const today = new Date().toISOString().slice(0, 10);
  await save([playersSheet, tourSheet, matchesSheet, ...ratingSheets], `${fileSafe(t.appName)} ${today}.xlsx`);
}
