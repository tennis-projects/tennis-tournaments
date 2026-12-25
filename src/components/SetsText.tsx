import type { SetScore } from '../types';
import { tiebreakLoserPoints } from '../lib/score';

interface Props {
  sets: SetScore[];
  /** показать со стороны второго игрока */
  flip?: boolean;
  /** на телефоне — каждый сет с новой строки, на компьютере — в строку */
  stackOnMobile?: boolean;
}

/** Счёт по сетам: «6:3 7:6(5)», тай-брейк мелким шрифтом в скобках. */
export default function SetsText({ sets, flip, stackOnMobile }: Props) {
  return (
    <span className={stackOnMobile ? 'inline-flex flex-col sm:flex-row sm:gap-1.5 leading-tight' : 'inline-flex gap-1.5'}>
      {sets.map((s, i) => {
        const tb = tiebreakLoserPoints(s);
        return (
          <span key={i} className="whitespace-nowrap">
            {flip ? `${s.b}:${s.a}` : `${s.a}:${s.b}`}
            {tb != null && <span className="text-[0.72em] align-super ml-px">({tb})</span>}
          </span>
        );
      })}
    </span>
  );
}
