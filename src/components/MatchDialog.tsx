import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { BestOf, SetScore } from '../types';
import { matchState, validateSets } from '../lib/score';
import { usePaths } from '../hooks/data';
import { useT } from '../i18n';

interface Props {
  title: string;
  subtitle?: string;
  p1: string | null;
  p2: string | null;
  name: (id: string | null) => string;
  /** короткое имя для подписей у сетов */
  short?: (id: string | null) => string;
  sets: SetScore[];
  bestOf: BestOf;
  editable: boolean;
  /** почему счёт нельзя менять (показывается админу) */
  lockedReason?: string;
  onSave: (sets: SetScore[]) => Promise<void>;
  /** вернуть предупреждение перед сохранением (например, о сбросе следующих матчей) или null */
  confirmText?: (sets: SetScore[]) => string | null;
  onClose: () => void;
}

/** Черновик ввода: геймы сета и, если включён, тай-брейк. */
type Draft = { a: string; b: string; tb: boolean; ta: string; tbb: string }[];

const toDraft = (sets: SetScore[], n: number): Draft =>
  Array.from({ length: n }, (_, i) => {
    const s = sets[i];
    return {
      a: s ? String(s.a) : '',
      b: s ? String(s.b) : '',
      tb: Boolean(s?.tb),
      ta: s?.tb ? String(s.tb.a) : '',
      tbb: s?.tb ? String(s.tb.b) : '',
    };
  });

/** Карточка матча: статус, счёт по сетам, для админа — ввод счёта и тай-брейка. */
export default function MatchDialog(props: Props) {
  const { title, subtitle, p1, p2, name, sets, bestOf, editable, lockedReason, onSave, confirmText, onClose } = props;
  const short = props.short ?? name;
  const paths = usePaths();
  const { t } = useT();
  const E = t.match.errors;
  const [draft, setDraft] = useState<Draft>(() => toDraft(sets, bestOf));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = Boolean(p1 && p2);
  const canEdit = editable && ready;

  // если счёт поменял второй админ — подтягиваем
  const key = JSON.stringify(sets);
  useEffect(() => setDraft(toDraft(sets, bestOf)), [key, bestOf]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const st = matchState(sets, bestOf);
  const status = !ready ? t.match.waiting : st.complete ? t.match.finished : st.started ? t.match.inProgress : t.match.notPlayed;
  // для матча в 1 сет крупно показываем геймы, для 3 сетов — счёт по сетам
  const big = bestOf === 1 ? [sets[0]?.a, sets[0]?.b] : st.started ? [st.setsA, st.setsB] : [undefined, undefined];

  function parse(): SetScore[] | string {
    const out: SetScore[] = [];
    let gap = false;
    for (let i = 0; i < draft.length; i++) {
      const n = i + 1;
      const { a, b, tb, ta, tbb } = draft[i];
      if (a === '' && b === '') {
        if (tb && (ta !== '' || tbb !== '')) return E.tbNoSet(n);
        gap = true;
        continue;
      }
      if (a === '' || b === '') return E.both(n);
      if (gap) return E.gap(n);
      const set: SetScore = { a: Number(a), b: Number(b) };
      if (tb) {
        if (ta === '' || tbb === '') return E.tbEmpty(n);
        set.tb = { a: Number(ta), b: Number(tbb) };
      }
      out.push(set);
    }
    const v = validateSets(out, bestOf);
    return v ? E[v.code](v.n) : out;
  }

  async function save(next: SetScore[]) {
    const warn = confirmText?.(next);
    if (warn && !confirm(warn)) return;
    setBusy(true);
    setErr('');
    try {
      await onSave(next);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : E.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  const trySave = () => {
    const r = parse();
    if (typeof r === 'string') setErr(r);
    else save(r);
  };

  const update = (i: number, patch: Partial<Draft[number]>) => {
    const next = draft.map((x) => ({ ...x }));
    next[i] = { ...next[i], ...patch };
    setDraft(next);
    setErr('');
  };

  const sideCls = (side: 1 | 2) =>
    `font-bold leading-tight ${st.winner === side ? 'text-court-900' : st.winner ? 'text-muted' : 'text-ink'}`;

  const Avatar = ({ id }: { id: string | null }) => (
    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-court-100 text-court-700 grid place-items-center font-display font-extrabold text-xl mx-auto">
      {id ? name(id).slice(0, 1).toUpperCase() : '?'}
    </div>
  );

  const numInput =
    'text-center rounded-lg border border-line bg-paper font-display font-extrabold focus:outline-2 focus:outline-court-500 focus:bg-white';

  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-end sm:place-items-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-5 pb-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{title}</div>
            {subtitle && <div className="text-xs text-muted">{subtitle}</div>}
          </div>
          <button className="text-muted hover:text-ink text-2xl leading-none -mt-1" onClick={onClose} aria-label={t.common.close}>
            ×
          </button>
        </div>

        <div className="text-center text-sm font-semibold mb-3">{status}</div>

        {/* игроки и крупный счёт */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-4">
          {([1, 2] as const).map((side) => {
            const id = side === 1 ? p1 : p2;
            const player = (
              <div key={side} className="text-center min-w-0">
                <Avatar id={id} />
                <div className={`${sideCls(side)} mt-2 truncate`}>
                  {id ? (
                    <Link to={paths.player(id)} className="hover:underline">
                      {name(id)}
                    </Link>
                  ) : (
                    '—'
                  )}
                </div>
              </div>
            );
            if (side === 1) return player;
            return [
              <div key="score" className="font-display font-extrabold text-4xl sm:text-5xl tabular-nums whitespace-nowrap">
                <span className={st.winner === 2 ? 'text-muted' : ''}>{big[0] ?? '–'}</span>
                <span className="text-muted mx-2">:</span>
                <span className={st.winner === 1 ? 'text-muted' : ''}>{big[1] ?? '–'}</span>
              </div>,
              player,
            ];
          })}
        </div>

        {/* сеты */}
        <div className="flex justify-center">
          <table className="tabular-nums">
            <tbody>
              {([1, 2] as const).map((side) => (
                <tr key={side}>
                  <td className="pr-3 text-xs text-muted max-w-24 truncate">{short(side === 1 ? p1 : p2)}</td>
                  {draft.map((d, i) => {
                    const v = side === 1 ? d.a : d.b;
                    const saved = sets[i];
                    const mine = saved ? (side === 1 ? saved.a : saved.b) : null;
                    const theirs = saved ? (side === 1 ? saved.b : saved.a) : null;
                    const tbMine = saved?.tb ? (side === 1 ? saved.tb.a : saved.tb.b) : null;
                    return (
                      <td key={i} className="p-1">
                        {canEdit ? (
                          <input
                            className={`w-12 h-11 text-lg ${numInput}`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={v}
                            aria-label={t.match.setLabel(i + 1, short(side === 1 ? p1 : p2))}
                            onChange={(e) => update(i, side === 1 ? { a: e.target.value } : { b: e.target.value })}
                            onKeyDown={(e) => e.key === 'Enter' && trySave()}
                          />
                        ) : (
                          <div
                            className={`w-11 h-10 grid place-items-center rounded-lg bg-paper text-base ${
                              mine == null ? 'text-muted' : mine > (theirs ?? 0) ? 'font-bold' : 'text-muted'
                            }`}
                          >
                            <span>
                              {mine ?? '-'}
                              {tbMine != null && <sup className="text-[10px] font-normal text-muted ml-0.5">({tbMine})</sup>}
                            </span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td />
                {draft.map((d, i) => (
                  <td key={i} className="text-center text-xs text-muted pt-1 align-top">
                    <div>{i + 1}</div>
                    {canEdit && !d.tb && (
                      <button
                        type="button"
                        className="mt-1 text-[11px] font-semibold text-court-600 hover:underline whitespace-nowrap"
                        title={t.match.tbAddTitle(i + 1)}
                        onClick={() => update(i, { tb: true })}
                      >
                        {t.match.tbButton}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* тай-брейки */}
        {canEdit &&
          draft.map((d, i) =>
            d.tb ? (
              <div key={i} className="mt-3 flex items-center justify-center gap-2 text-sm">
                <span className="text-muted text-xs w-28 text-right">{t.match.tbRow(i + 1)}</span>
                <input
                  className={`w-11 h-9 ${numInput}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={d.ta}
                  aria-label={`${t.match.tbRow(i + 1)}, ${short(p1)}`}
                  onChange={(e) => update(i, { ta: e.target.value })}
                />
                <span className="text-muted">:</span>
                <input
                  className={`w-11 h-9 ${numInput}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={d.tbb}
                  aria-label={`${t.match.tbRow(i + 1)}, ${short(p2)}`}
                  onChange={(e) => update(i, { tbb: e.target.value })}
                />
                <button
                  type="button"
                  className="text-clay-600 text-lg leading-none px-1"
                  title={t.match.tbRemove}
                  onClick={() => update(i, { tb: false, ta: '', tbb: '' })}
                >
                  ×
                </button>
              </div>
            ) : null,
          )}
        {!canEdit && sets.some((x) => x.tb) && <p className="text-center text-xs text-muted mt-2">{t.match.tiebreakNote}</p>}
        <p className="text-center text-xs text-muted mt-2">
          {t.match.format}: {bestOf === 3 ? t.match.bestOf3 : t.match.bestOf1}
        </p>

        {canEdit && (
          <div className="mt-5">
            {err && <p className="text-sm text-clay-600 mb-2 text-center">{err}</p>}
            <div className="flex gap-2">
              <button className="btn btn-primary flex-1" disabled={busy} onClick={trySave}>
                {busy ? t.common.saving : t.match.saveScore}
              </button>
              {sets.length > 0 && (
                <button className="btn btn-danger" disabled={busy} onClick={() => confirm(t.match.clearConfirm) && save([])}>
                  {t.match.clear}
                </button>
              )}
            </div>
            <p className="text-xs text-muted mt-2 text-center">{t.match.liveHint}</p>
          </div>
        )}
        {editable && !ready && <p className="text-xs text-muted mt-4 text-center">{t.match.waitBoth}</p>}
        {!editable && lockedReason && <p className="text-xs text-muted mt-4 text-center">{lockedReason}</p>}
      </div>
    </div>
  );
}
