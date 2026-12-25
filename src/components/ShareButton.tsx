import { useState } from 'react';
import { useData, useNameOf, usePaths } from '../hooks/data';
import { guessKid, kidOf } from '../lib/gender';
import { useT } from '../i18n';
import { finalPlacings, playerRecord } from '../lib/results';
import { drawShareCard, shareImage } from '../lib/shareCard';
import { slugify } from '../lib/slug';
import type { Tournament } from '../types';
import { useFormatDate } from './StatusBadge';

/** Кнопка «Поделиться»: делает карточку результата игрока в турнире и отдаёт её в меню телефона. */
export default function ShareButton({ tour, playerId, compact }: { tour: Tournament; playerId: string; compact?: boolean }) {
  const { t } = useT();
  const name = useNameOf(tour);
  const fmt = useFormatDate();
  const paths = usePaths();
  const { players } = useData();
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      const pl = finalPlacings(tour).find((p) => p.playerId === playerId);
      const r = playerRecord(tour, playerId);
      const done = tour.status === 'finished';
      const place = done && pl ? pl.place : null;
      const blob = await drawShareCard({
        tournament: tour.name,
        date: fmt(tour.date),
        player: name(playerId),
        place,
        placeText: place ? t.share.place(place) : t.share.participant,
        stats: [
          { label: t.share.matches, value: `${r.wins}–${r.losses}` },
          { label: t.share.sets, value: `${r.setsFor}–${r.setsAgainst}` },
          { label: t.share.games, value: `${r.gamesFor}–${r.gamesAgainst}` },
        ],
        points: done && pl ? `+${pl.points} ${t.share.points}` : null,
        site: location.host,
        slogan: place === 1 ? t.share.winSlogan : t.share.playSlogan,
        sloganSub: place === 1 ? t.share.winSub : t.share.playSub,
        kid: (() => {
          const p = players.find((x) => x.id === playerId);
          return p ? kidOf(p) : guessKid(name(playerId));
        })(),
      });
      const url = location.origin + paths.player(playerId);
      await shareImage(blob, `${slugify(name(playerId)) || 'player'}-${slugify(tour.name) || 'tournament'}.png`, `${name(playerId)} · ${tour.name}`, url);
    } catch {
      alert(t.share.failed);
    } finally {
      setBusy(false);
    }
  }

  const icon = (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );

  if (compact) {
    return (
      <button
        onClick={go}
        disabled={busy}
        title={t.share.button}
        aria-label={t.share.button}
        className="inline-grid place-items-center w-8 h-8 rounded-full text-court-600 hover:bg-court-50 disabled:opacity-40"
      >
        {busy ? '…' : icon}
      </button>
    );
  }
  return (
    <button onClick={go} disabled={busy} className="btn btn-ghost text-xs py-1.5">
      {icon}
      {busy ? t.share.making : t.share.button}
    </button>
  );
}
