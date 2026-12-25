import { useEffect, useState } from 'react';
import { Boy, Coach, Girl, Logo } from './Art';
import { detectDevice, useInstall } from '../hooks/install';
import { LANGS, useT } from '../i18n';

const SEEN_KEY = 'welcomeSeen';

/**
 * Приветствие при первом открытии сайта (например, по ссылке из мессенджера):
 * короткая инструкция, выбор языка и предложение поставить значок на телефон.
 * Показывается один раз; потом то же самое открывается кнопкой «?» в шапке.
 */
export default function WelcomeDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === '1';
    } catch {
      seen = true; // нет хранилища (приватный режим и т.п.) — не надоедаем при каждом открытии
    }
    if (!seen && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/help')) setOpen(true);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* не страшно */
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-end sm:place-items-center sm:p-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.help.welcome}
        className="bg-paper w-full sm:max-w-lg rounded-t-[1.75rem] sm:rounded-[1.75rem] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-court-700 text-white px-5 pt-5 pb-0 rounded-t-[1.75rem] relative overflow-hidden">
          <button className="absolute right-4 top-3 text-court-100 hover:text-white text-2xl" onClick={close} aria-label={t.common.close}>
            ×
          </button>
          <div className="flex items-center gap-2.5">
            <Logo className="w-14 h-auto shrink-0" />
            <h2 className="font-display font-black text-xl">{t.help.welcome}</h2>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-sm text-court-100 mt-2 pb-4 flex-1">{t.help.intro}</p>
            <Girl className="h-24 w-auto shrink-0 -mb-1" />
            <Boy className="h-24 w-auto shrink-0 -mb-1 -ml-4" />
            <Coach className="h-28 w-auto shrink-0 -mb-1 -ml-4" />
          </div>
        </div>
        <div className="p-5">
          <HelpContent compact />
          <button className="btn btn-primary w-full mt-5" onClick={close}>
            {t.help.start}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Инструкция: язык, родителям, тренеру, значок на телефоне. Используется в приветствии и на странице «?». */
export function HelpContent({ compact = false }: { compact?: boolean }) {
  const { t, lang, setLang } = useT();
  const section = (title: string, note: string, items: [string, string][], tone: 'parent' | 'coach') => (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        <span
          className={`font-display font-extrabold rounded-full px-3 py-1 text-sm ${
            tone === 'parent' ? 'bg-ball text-court-900' : 'bg-clay-500 text-white'
          }`}
        >
          {title}
        </span>
        <span className="text-xs text-muted font-semibold">{note}</span>
      </div>
      <ol className="space-y-2.5">
        {items.map(([h, d], i) => (
          <li key={i} className="grid grid-cols-[28px_1fr] gap-2.5">
            <span
              className={`w-7 h-7 rounded-full grid place-items-center font-display font-extrabold text-xs ${
                tone === 'parent' ? 'bg-court-100 text-court-700' : 'bg-clay-100 text-clay-600'
              }`}
            >
              {i + 1}
            </span>
            <div className="text-sm leading-snug">
              <b>{h}</b>
              <span className="text-muted"> — {d}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{t.help.language}</span>
        <div className="flex gap-1">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              title={l.full}
              aria-pressed={lang === l.code}
              className={`min-w-11 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                lang === l.code ? 'bg-court-700 text-white border-court-700' : 'bg-white border-line text-ink'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      {section(t.help.parentsTitle, t.help.parentsNote, t.help.parents, 'parent')}
      <InstallCard />
      {!compact && section(t.help.coachTitle, t.help.coachNote, t.help.coach, 'coach')}
    </div>
  );
}

/** Значок на телефоне: кнопка установки (где браузер умеет) и инструкции для всех телефонов. */
export function InstallCard() {
  const { t } = useT();
  const inst = useInstall();
  const mine = detectDevice();
  if (inst.installed) return null;
  // инструкция для этого устройства — первой и открытой, остальные свёрнуты
  const guides = [...t.install.guides].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  return (
    <section className="card p-4 sm:p-5 bg-court-50">
      <div className="flex items-start gap-3">
        <img src="/icon-192.png" alt="" className="w-11 h-11 shrink-0 rounded-xl" />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-sm">{t.help.installTitle}</h3>
          <p className="text-sm text-muted leading-snug mt-0.5">{t.help.installText}</p>
          {inst.canPrompt && (
            <>
              <button className="btn btn-primary mt-3" onClick={() => inst.prompt()}>
                {t.install.button}
              </button>
              <p className="text-xs text-muted mt-3">{t.install.orManual}</p>
            </>
          )}
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {guides.map((g) => (
          <details key={g.id} open={g.id === mine} className="rounded-xl bg-white border border-line group">
            <summary className="list-none cursor-pointer px-3 py-2 flex items-center gap-2 text-sm font-semibold">
              <span className="flex-1">{g.title}</span>
              {g.id === mine && <span className="text-[10px] font-bold rounded-full bg-ball text-court-900 px-2 py-0.5">{t.install.yourDevice}</span>}
              <span className="text-muted text-xs group-open:rotate-180 transition">▾</span>
            </summary>
            <ol className="px-3 pb-3 pl-8 text-sm text-muted list-decimal space-y-1">
              {g.steps.map((st, i) => (
                <li key={i}>{st}</li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </section>
  );
}
