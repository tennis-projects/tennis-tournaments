import { useState } from 'react';
import { Link } from 'react-router';
import * as api from '../api';
import { useData, usePaths } from '../hooks/data';
import { useT } from '../i18n';
import { tournamentPlayerIds } from '../lib/results';
import type { Player } from '../types';

export default function Players() {
  const { players, tournaments, isAdmin, playerSlug } = useData();
  const { t } = useT();
  const paths = usePaths();
  const [q, setQ] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [year, setYear] = useState('');
  const [editId, setEditId] = useState<string | null>(null);

  const count = new Map<string, number>();
  for (const t of tournaments) for (const id of tournamentPlayerIds(t)) count.set(id, (count.get(id) ?? 0) + 1);

  const list = players.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-5">{t.players.title}</h1>

      {isAdmin && (
        <form
          className="card p-4 mb-4 grid gap-3 grid-cols-2 sm:grid-cols-[1.5fr_1.5fr_1fr_auto] items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!first.trim()) return;
            await api.addPlayer(first, last, year ? Number(year) : null, Object.values(playerSlug));
            setFirst('');
            setLast('');
            setYear('');
          }}
        >
          <label>
            <span className="label">{t.players.firstName}</span>
            <input className="field" value={first} onChange={(e) => setFirst(e.target.value)} placeholder={t.players.firstPh} required />
          </label>
          <label>
            <span className="label">{t.players.lastName}</span>
            <input className="field" value={last} onChange={(e) => setLast(e.target.value)} placeholder={t.players.lastPh} />
          </label>
          <label>
            <span className="label">{t.players.birthYear}</span>
            <input className="field" type="number" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2016" />
          </label>
          <button className="btn btn-primary">{t.common.add}</button>
          <p className="text-xs text-muted col-span-2 sm:col-span-4 -mt-1">
            {t.players.shortHint}
          </p>
        </form>
      )}

      <input className="field mb-3" placeholder={t.players.search} value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="card divide-y divide-line">
        {list.map((p) =>
          editId === p.id ? (
            <EditRow key={p.id} p={p} slug={playerSlug[p.id]} onDone={() => setEditId(null)} played={count.get(p.id) ?? 0} />
          ) : (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <Link to={paths.player(p.id)} className="flex-1 min-w-0 hover:underline">
                <span className="font-semibold">{p.name}</span>
                {p.birthYear ? <span className="text-muted text-sm"> · {p.birthYear}</span> : null}
              </Link>
              <span className="text-xs text-muted">{t.players.tournamentsShort(count.get(p.id) ?? 0)}</span>
              {isAdmin && (
                <button className="text-sm text-court-600 hover:underline" onClick={() => setEditId(p.id)}>
                  {t.common.edit}
                </button>
              )}
            </div>
          ),
        )}
        {list.length === 0 && <p className="px-4 py-6 text-center text-muted text-sm">{t.common.nothingFound}</p>}
      </div>
    </div>
  );
}

function EditRow({ p, slug, onDone, played }: { p: Player; slug?: string; onDone: () => void; played: number }) {
  const { t } = useT();
  const [first, setFirst] = useState(p.firstName);
  const [last, setLast] = useState(p.lastName);
  const [year, setYear] = useState(p.birthYear ? String(p.birthYear) : '');
  return (
    <form
      className="px-4 py-3 grid gap-2 grid-cols-2 sm:grid-cols-[1.5fr_1.5fr_1fr_auto_auto_auto] items-center bg-court-50/60"
      onSubmit={async (e) => {
        e.preventDefault();
        await api.updatePlayer(p.id, { firstName: first, lastName: last, birthYear: year ? Number(year) : null, currentSlug: slug });
        onDone();
      }}
    >
      <input className="field" value={first} onChange={(e) => setFirst(e.target.value)} placeholder={t.players.firstName} aria-label={t.players.firstName} required />
      <input className="field" value={last} onChange={(e) => setLast(e.target.value)} placeholder={t.players.lastName} aria-label={t.players.lastName} />
      <input className="field" type="number" value={year} onChange={(e) => setYear(e.target.value)} placeholder={t.players.yearPh} />
      <button className="btn btn-primary">{t.common.save}</button>
      <button type="button" className="btn btn-ghost" onClick={onDone}>
        {t.common.cancel}
      </button>
      <button
        type="button"
        className="btn btn-danger"
        onClick={async () => {
          const warn = played
            ? t.players.deleteConfirmPlayed(p.name, played)
            : t.players.deleteConfirm(p.name);
          if (confirm(warn)) {
            await api.deletePlayer(p.id);
            onDone();
          }
        }}
      >
        {t.common.delete}
      </button>
    </form>
  );
}
