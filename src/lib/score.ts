import type { BestOf, SetScore } from '../types';

export interface MatchState {
  setsA: number;
  setsB: number;
  gamesA: number;
  gamesB: number;
  /** 1 или 2 — кто выиграл матч; null — матч не окончен */
  winner: 1 | 2 | null;
  complete: boolean;
  started: boolean;
}

export const setsToWin = (bestOf: BestOf) => (bestOf === 3 ? 2 : 1);

/** Итог матча по сетам. Матч окончен, когда кто-то выиграл нужное число сетов. */
export function matchState(sets: SetScore[] | undefined, bestOf: BestOf): MatchState {
  const need = setsToWin(bestOf);
  const s: MatchState = { setsA: 0, setsB: 0, gamesA: 0, gamesB: 0, winner: null, complete: false, started: false };
  for (const set of sets ?? []) {
    if (s.complete) break;
    s.started = true;
    s.gamesA += set.a;
    s.gamesB += set.b;
    if (set.a > set.b) s.setsA++;
    else if (set.b > set.a) s.setsB++;
    if (s.setsA === need) s.winner = 1;
    if (s.setsB === need) s.winner = 2;
    s.complete = s.winner != null;
  }
  return s;
}

export type SetErrorCode = 'tooMany' | 'notInt' | 'tie' | 'tbNotInt' | 'tbTie' | 'tbWinner' | 'extra';
/** Ошибка ввода: код и номер сета (для tooMany — максимум сетов). Текст — в словаре i18n (match.errors). */
export interface SetError {
  code: SetErrorCode;
  n: number;
}

/** Проверка введённого счёта. Возвращает ошибку или null. Незаконченный матч допустим. */
export function validateSets(sets: SetScore[], bestOf: BestOf): SetError | null {
  if (sets.length > bestOf) return { code: 'tooMany', n: bestOf };
  const need = setsToWin(bestOf);
  let a = 0;
  let b = 0;
  const ok = (v: number) => Number.isInteger(v) && v >= 0 && v <= 99;
  for (let i = 0; i < sets.length; i++) {
    const n = i + 1;
    const { a: x, b: y, tb } = sets[i];
    if (!ok(x) || !ok(y)) return { code: 'notInt', n };
    if (x === y) return { code: 'tie', n };
    if (tb) {
      if (!ok(tb.a) || !ok(tb.b)) return { code: 'tbNotInt', n };
      if (tb.a === tb.b) return { code: 'tbTie', n };
      if (tb.a > tb.b !== x > y) return { code: 'tbWinner', n };
    }
    if (a === need || b === need) return { code: 'extra', n };
    if (x > y) a++;
    else b++;
  }
  return null;
}

/** Очки проигравшего тай-брейк — их по традиции пишут в скобках: 7:6(5). */
export function tiebreakLoserPoints(set: SetScore): number | null {
  if (!set.tb) return null;
  return Math.min(set.tb.a, set.tb.b);
}

/** «6:3 4:6 7:6(5)». flip — показать со стороны второго игрока. */
export function formatSets(sets: SetScore[], flip = false): string {
  return sets
    .map((s) => {
      const tb = tiebreakLoserPoints(s);
      return (flip ? `${s.b}:${s.a}` : `${s.a}:${s.b}`) + (tb != null ? `(${tb})` : '');
    })
    .join(' ');
}
