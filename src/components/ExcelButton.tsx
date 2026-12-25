import { useState } from 'react';
import { useT } from '../i18n';

/** Кнопка выгрузки в Excel: показывает «Готовлю файл…», пока файл собирается. */
export default function ExcelButton({ run, label }: { run: () => Promise<void>; label?: string }) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost text-xs py-1.5"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await run();
        } catch (e) {
          console.error(e);
          alert(t.excel.failed);
        } finally {
          setBusy(false);
        }
      }}
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M8 8l8 8M16 8l-8 8" />
      </svg>
      {busy ? t.excel.making : label ?? t.excel.button}
    </button>
  );
}
