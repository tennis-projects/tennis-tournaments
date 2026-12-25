import type { TournamentStatus } from '../types';
import { formatDateL, useT } from '../i18n';

const CLS: Record<TournamentStatus, string> = {
  groups: 'bg-court-100 text-court-700',
  playoff: 'bg-ball text-court-900',
  finished: 'bg-paper text-muted border border-line',
};

export default function StatusBadge({ status }: { status: TournamentStatus }) {
  const { t } = useT();
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${CLS[status]}`}>{t.status[status]}</span>;
}

/** Дата турнира на выбранном языке: «24 октября 2026 г.» / «24. oktobar 2026.» / «24 October 2026». */
export function useFormatDate() {
  const { t } = useT();
  return (iso: string) => formatDateL(iso, t.locale);
}
