import type { Tournament } from '../types';
import { compareAcrossGroups, resolveBracket } from './playoff';
import { matchState } from './score';
import { activeGroups, allStandings, type StandingRow } from './standings';

/**
 * Очки рейтинга сезона за турнир.
 * 1–4 места — PLACE_POINTS (если место делят двое, например 3-е без матча за 3 место, — оба получают его очки).
 * Остальные: PROGRESS_POINTS, если выиграл хотя бы один матч в группе или вышел в плей-офф,
 * иначе PARTICIPATION_POINTS за участие.
 */
export const PLACE_POINTS = [100, 70, 50, 40];
export const PROGRESS_POINTS = 20;
export const PARTICIPATION_POINTS = 5;

export function pointsFor(place: number, wonGroupMatch: boolean, inPlayoff: boolean): number {
  if (place <= PLACE_POINTS.length) return PLACE_POINTS[place - 1];
  return wonGroupMatch || inPlayoff ? PROGRESS_POINTS : PARTICIPATION_POINTS;
}

export interface Placing {
  playerId: string;
  place: number;
  /** очки рейтинга за этот турнир */
  points: number;
}

/**
 * Итоговые места.
 * Плей-офф: 1 и 2 — финал; 3 и 4 — матч за 3 место (без него оба проигравших в 1/2 делят 3 место);
 * проигравшие в 1/4 делят 5 место, в 1/8 — 9 место и т.д.
 * Не вышедшие из группы — дальше, по месту в группе, затем по показателям.
 */
export function finalPlacings(t: Tournament): Placing[] {
  const st = allStandings(t);
  const rowOf = new Map<string, StandingRow>();
  for (const g of activeGroups(t)) for (const r of st[g]) rowOf.set(r.playerId, r);
  const byStats = (a: string, b: string) => {
    const ra = rowOf.get(a);
    const rb = rowOf.get(b);
    if (!ra || !rb) return 0;
    return ra.place - rb.place || compareAcrossGroups(ra, rb);
  };

  const out: Placing[] = [];
  const used = new Set<string>();
  const inPlayoff = new Set((t.playoff?.slots ?? []).filter((x): x is string => Boolean(x)));
  const pts = (id: string, place: number) => pointsFor(place, (rowOf.get(id)?.wins ?? 0) > 0, inPlayoff.has(id));
  const push = (ids: string[], place: number) => {
    for (const id of ids.filter((x) => !used.has(x)).sort(byStats)) {
      out.push({ playerId: id, place, points: pts(id, place) });
      used.add(id);
    }
  };

  const b = resolveBracket(t);
  if (b) {
    const R = b.rounds.length;
    // финал
    if (b.final.winner) {
      push([b.final.winner], 1);
      if (b.final.loser) push([b.final.loser], 2);
    } else {
      push([b.final.p1, b.final.p2].filter(Boolean) as string[], 1);
    }
    // полуфиналы и матч за 3 место
    if (R >= 2) {
      const semiLosers = b.rounds[R - 2].map((m) => m.loser).filter(Boolean) as string[];
      if (b.third?.winner) {
        push([b.third.winner], 3);
        if (b.third.loser) push([b.third.loser], 4);
      } else {
        push(semiLosers, 3);
      }
    }
    // проигравшие в более ранних кругах делят место
    for (let r = R - 2; r >= 1; r--) {
      const losers = b.rounds[r - 1].map((m) => m.loser).filter(Boolean) as string[];
      push(losers, out.length + 1);
    }
    // те, кто ещё в сетке, но не доиграл
    const stillIn = b.rounds.flat().flatMap((m) => [m.p1, m.p2]).filter((x): x is string => Boolean(x) && !used.has(x as string));
    push([...new Set(stillIn)], out.length + 1);
  }

  const rest = [...rowOf.keys()].filter((id) => !used.has(id)).sort(byStats);
  for (const id of rest) {
    out.push({ playerId: id, place: out.length + 1, points: pts(id, out.length + 1) });
    used.add(id);
  }
  return out;
}

export interface PlayerMatchRecord {
  wins: number;
  losses: number;
  setsFor: number;
  setsAgainst: number;
  gamesFor: number;
  gamesAgainst: number;
}

/** Победы/поражения, сеты и геймы игрока за весь турнир (группа + плей-офф, без BYE). */
export function playerRecord(t: Tournament, playerId: string): PlayerMatchRecord {
  const rec: PlayerMatchRecord = { wins: 0, losses: 0, setsFor: 0, setsAgainst: 0, gamesFor: 0, gamesAgainst: 0 };
  const add = (p1: string | null, p2: string | null, sets: { a: number; b: number }[]) => {
    if (!p1 || !p2 || (p1 !== playerId && p2 !== playerId)) return;
    const s = matchState(sets, t.bestOf);
    if (!s.complete) return;
    const first = p1 === playerId;
    rec.setsFor += first ? s.setsA : s.setsB;
    rec.setsAgainst += first ? s.setsB : s.setsA;
    rec.gamesFor += first ? s.gamesA : s.gamesB;
    rec.gamesAgainst += first ? s.gamesB : s.gamesA;
    if ((s.winner === 1) === first) rec.wins++;
    else rec.losses++;
  };
  for (const m of Object.values(t.matches)) add(m.p1, m.p2, m.sets);
  const b = resolveBracket(t);
  if (b) for (const m of [...b.rounds.flat(), ...(b.third ? [b.third] : [])]) add(m.p1, m.p2, m.sets);
  return rec;
}

export function tournamentPlayerIds(t: Pick<Tournament, 'groups'>): string[] {
  return activeGroups(t).flatMap((g) => t.groups[g] ?? []);
}

export interface SeasonRow {
  playerId: string;
  name: string;
  points: number;
  tournaments: number;
  titles: number;
  silvers: number;
  podiums: number;
  wins: number;
  losses: number;
  /** процент выигранных матчей, 0–100; null — не сыграл ни одного */
  winPct: number | null;
  gamesDiff: number;
  best: number;
}

/** Рейтинг сезона: только завершённые турниры выбранного сезона. */
export function seasonRating(tournaments: Tournament[], season: string, currentNames: Record<string, string>): SeasonRow[] {
  const rows = new Map<string, SeasonRow>();
  for (const t of tournaments) {
    if (t.season !== season || t.status !== 'finished') continue;
    for (const pl of finalPlacings(t)) {
      const id = pl.playerId;
      let r = rows.get(id);
      if (!r) {
        r = {
          playerId: id,
          name: currentNames[id] ?? t.playerNames[id] ?? '—',
          points: 0,
          tournaments: 0,
          titles: 0,
          silvers: 0,
          podiums: 0,
          wins: 0,
          losses: 0,
          winPct: null,
          gamesDiff: 0,
          best: Infinity,
        };
        rows.set(id, r);
      }
      const rec = playerRecord(t, id);
      r.points += pl.points;
      r.tournaments++;
      if (pl.place === 1) r.titles++;
      if (pl.place === 2) r.silvers++;
      if (pl.place <= 3) r.podiums++;
      r.best = Math.min(r.best, pl.place);
      r.wins += rec.wins;
      r.losses += rec.losses;
      r.gamesDiff += rec.gamesFor - rec.gamesAgainst;
    }
  }
  for (const r of rows.values()) {
    const n = r.wins + r.losses;
    r.winPct = n ? Math.round((r.wins / n) * 100) : null;
  }
  return [...rows.values()].sort(
    (a, b) => b.points - a.points || b.titles - a.titles || b.silvers - a.silvers || b.wins - a.wins || b.gamesDiff - a.gamesDiff || a.name.localeCompare(b.name, 'ru'),
  );
}

export interface H2HRow {
  opponentId: string;
  wins: number;
  losses: number;
}

/** Личные встречи игрока со всеми соперниками по всем турнирам (только законченные матчи, без BYE). */
export function headToHead(tournaments: Tournament[], playerId: string): H2HRow[] {
  const map = new Map<string, H2HRow>();
  const add = (t: Tournament, p1: string | null, p2: string | null, sets: { a: number; b: number }[]) => {
    if (!p1 || !p2 || (p1 !== playerId && p2 !== playerId)) return;
    const s = matchState(sets, t.bestOf);
    if (!s.complete) return;
    const first = p1 === playerId;
    const opp = first ? p2 : p1;
    const row = map.get(opp) ?? { opponentId: opp, wins: 0, losses: 0 };
    if ((s.winner === 1) === first) row.wins++;
    else row.losses++;
    map.set(opp, row);
  };
  for (const t of tournaments) {
    for (const m of Object.values(t.matches)) add(t, m.p1, m.p2, m.sets);
    const b = resolveBracket(t);
    if (b) for (const m of [...b.rounds.flat(), ...(b.third ? [b.third] : [])]) add(t, m.p1, m.p2, m.sets);
  }
  return [...map.values()].sort((a, b) => b.wins + b.losses - (a.wins + a.losses) || b.wins - a.wins);
}

export interface SeasonPoint {
  tournamentId: string;
  date: string;
  name: string;
  points: number;
  total: number;
}

/** Очки игрока по завершённым турнирам сезона, по порядку дат, с нарастающим итогом — для графика. */
export function seasonProgress(tournaments: Tournament[], season: string, playerId: string): SeasonPoint[] {
  let total = 0;
  return tournaments
    .filter((t) => t.season === season && t.status === 'finished' && tournamentPlayerIds(t).includes(playerId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((t) => {
      const pts = finalPlacings(t).find((p) => p.playerId === playerId)?.points ?? 0;
      total += pts;
      return { tournamentId: t.id, date: t.date, name: t.name, points: pts, total };
    });
}
