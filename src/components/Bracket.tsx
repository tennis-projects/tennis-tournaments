import { useState } from 'react';
import type { BestOf } from '../types';
import { type BracketMatch, type ResolvedBracket } from '../lib/playoff';
import { roundLabel, useT } from '../i18n';
import MatchLines from './MatchLines';

interface Props {
  bracket: ResolvedBracket;
  bestOf: BestOf;
  name: (id: string | null) => string;
  onOpen?: (matchId: string) => void;
}

const GAP = 16; // половина расстояния между кругами, px

/**
 * Сетка плей-офф.
 * Компьютер: круги слева направо, линии соединяют пары матчей.
 * Телефон: сетка на 4 (1/2 и финал) ужимается по ширине экрана;
 * сетка больше показывается по кругам — переключатель «1/4 · 1/2 · Финал» и список матчей круга.
 */
export default function Bracket(props: Props) {
  const R = props.bracket.rounds.length;
  return (
    <>
      <div className="hidden sm:block">
        <Tree {...props} fluid={false} />
      </div>
      <div className="sm:hidden">{R <= 2 ? <Tree {...props} fluid /> : <ByRound {...props} />}</div>
    </>
  );
}

function MatchBox({ m, R, bestOf, name, onOpen, full }: { m: BracketMatch; R: number; full: boolean } & Omit<Props, 'bracket'>) {
  const empty = !m.p1 && !m.p2;
  const isBye = m.bye1 || m.bye2;
  const clickable = Boolean(onOpen) && !isBye && !empty;
  const Tag = clickable ? 'button' : 'div';
  return (
    <Tag
      onClick={clickable ? () => onOpen!(m.id) : undefined}
      className={`${full ? 'w-full' : 'w-56'} rounded-xl border bg-white px-2 py-1.5 text-left ${
        m.round === R && !m.isThird ? 'border-court-500 border-2' : 'border-line'
      } ${clickable ? 'hover:border-court-500 hover:shadow-sm transition cursor-pointer' : ''} ${isBye ? 'opacity-70' : ''}`}
    >
      <MatchLines p1={m.p1} p2={m.p2} bye1={m.bye1} bye2={m.bye2} name={name} sets={m.sets} bestOf={bestOf} reserveSets={!isBye} compact />
    </Tag>
  );
}

function Tree({ bracket, bestOf, name, onOpen, fluid }: Props & { fluid: boolean }) {
  const { t } = useT();
  const R = bracket.rounds.length;
  const firstCount = bracket.rounds[0].length;
  const unit = 84; // высота одной ячейки первого круга
  const height = firstCount * unit;
  const gap = fluid ? 10 : GAP;

  return (
    <div className={fluid ? '' : 'overflow-x-auto -mx-4 px-4 pb-2'}>
      <div className="flex" style={{ gap: gap * 2 }}>
        {bracket.rounds.map((round, r) => (
          <div key={r} className={fluid ? 'flex-1 min-w-0' : 'shrink-0'}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2 h-4">
              {round[0].round === R ? '🏆 ' : ''}
              {roundLabel(t, r + 1, R)}
            </div>
            <div className="flex flex-col" style={{ height }}>
              {round.map((m, i) => (
                <div key={m.id} className="flex-1 relative flex items-center">
                  {r > 0 && <div className="absolute border-t border-court-200" style={{ left: -gap, width: gap, top: '50%' }} />}
                  {r < R - 1 && (
                    <div
                      className={`absolute border-r border-court-200 ${i % 2 === 0 ? 'border-t' : 'border-b'}`}
                      style={{ right: -gap, width: gap, top: i % 2 === 0 ? '50%' : 0, height: '50%' }}
                    />
                  )}
                  <MatchBox m={m} R={R} bestOf={bestOf} name={name} onOpen={onOpen} full={fluid} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {bracket.third && (
        <div className={`mt-6 ${fluid ? 'w-1/2 pr-2.5' : ''}`}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">{t.round.third}</div>
          <MatchBox m={bracket.third} R={R} bestOf={bestOf} name={name} onOpen={onOpen} full={fluid} />
        </div>
      )}
    </div>
  );
}

function ByRound({ bracket, bestOf, name, onOpen }: Props) {
  const { t } = useT();
  const R = bracket.rounds.length;
  // по умолчанию — первый круг, где есть несыгранный матч
  const firstOpen = bracket.rounds.findIndex((round) => round.some((m) => m.p1 && m.p2 && !m.state.complete));
  const [r, setR] = useState(firstOpen >= 0 ? firstOpen : R - 1);
  const isFinal = r === R - 1;

  return (
    <div>
      <div className="flex gap-1 mb-3">
        {bracket.rounds.map((_, i) => (
          <button
            key={i}
            onClick={() => setR(i)}
            className={`flex-1 px-2 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
              i === r ? 'bg-court-700 text-white' : 'bg-white border border-line text-ink'
            }`}
          >
            {i === R - 1 ? '🏆 ' : ''}
            {roundLabel(t, i + 1, R)}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {bracket.rounds[r].map((m) => (
          <MatchBox key={m.id} m={m} R={R} bestOf={bestOf} name={name} onOpen={onOpen} full />
        ))}
      </div>
      {isFinal && bracket.third && (
        <div className="mt-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">{t.round.third}</div>
          <MatchBox m={bracket.third} R={R} bestOf={bestOf} name={name} onOpen={onOpen} full />
        </div>
      )}
      {!isFinal && <p className="text-xs text-muted mt-3">{t.round.switchHint}</p>}
    </div>
  );
}
