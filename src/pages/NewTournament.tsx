import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import * as api from '../api';
import { useData } from '../hooks/data';
import PlayoffSizeSelect from '../components/PlayoffSizeSelect';
import { splitName } from '../lib/names';
import { useT } from '../i18n';
import { GROUP_KEYS, type BestOf, type GroupKey } from '../types';

const MIN_PER_GROUP = 2;
const MAX_PER_GROUP = 8;
/** по умолчанию: 1 группа — без плей-офф, 2–3 группы — 4 игрока, 4 группы — 8 */
const DEFAULT_PLAYOFF: Record<number, number> = { 1: 0, 2: 4, 3: 4, 4: 8 };

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function NewTournament() {
  const { players, tournaments, tournamentSlug, playerSlug } = useData();
  const { t } = useT();
  const navigate = useNavigate();
  const lastSeason = tournaments[0]?.season;

  const [name, setName] = useState('');
  const [date, setDate] = useState(today());
  const [season, setSeason] = useState(lastSeason ?? String(new Date().getFullYear()));
  const [groupCount, setGroupCount] = useState(2);
  const [groups, setGroups] = useState<Record<GroupKey, string[]>>({ A: [], B: [], C: [], D: [] });
  const [newNames, setNewNames] = useState<Record<GroupKey, string>>({ A: '', B: '', C: '', D: '' });
  const [bestOf, setBestOf] = useState<BestOf>(3);
  const [playoffSize, setPlayoffSize] = useState(DEFAULT_PLAYOFF[2]);
  const [thirdPlace, setThirdPlace] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const active = GROUP_KEYS.slice(0, groupCount);
  const chosen = new Set(active.flatMap((g) => groups[g]));
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '—';
  const available = players.filter((p) => !chosen.has(p.id));

  const add = (g: GroupKey, id: string) => setGroups((s) => ({ ...s, [g]: [...s[g], id] }));
  const remove = (g: GroupKey, id: string) => setGroups((s) => ({ ...s, [g]: s[g].filter((x) => x !== id) }));
  const move = (g: GroupKey, i: number, d: -1 | 1) =>
    setGroups((s) => {
      const list = [...s[g]];
      const j = i + d;
      if (j < 0 || j >= list.length) return s;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...s, [g]: list };
    });

  async function addNew(g: GroupKey) {
    const n = newNames[g].trim();
    if (!n) return;
    const existing = players.find((p) => p.name.toLowerCase() === n.toLowerCase());
    if (existing) {
      if (!chosen.has(existing.id)) add(g, existing.id);
    } else {
      const { firstName, lastName } = splitName(n);
      const id = await api.addPlayer(firstName, lastName, null, Object.values(playerSlug));
      add(g, id);
    }
    setNewNames((s) => ({ ...s, [g]: '' }));
  }

  /** Перемешать всех выбранных игроков и разложить по группам поровну (змейкой). */
  function shuffle() {
    const all = [...chosen];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    const next: Record<GroupKey, string[]> = { A: [], B: [], C: [], D: [] };
    all.forEach((id, i) => next[active[i % active.length]].push(id));
    setGroups(next);
  }

  const problems: string[] = [];
  for (const g of active) {
    const n = groups[g].length;
    if (n < MIN_PER_GROUP) problems.push(t.create.minPlayers(g, MIN_PER_GROUP));
    if (n > MAX_PER_GROUP) problems.push(t.create.maxPlayers(g, MAX_PER_GROUP));
  }
  if (playoffSize > chosen.size && chosen.size > 0) problems.push(t.create.tooManyPlayoff(playoffSize, chosen.size));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (problems.length) return;
    setBusy(true);
    setErr('');
    try {
      const g: Partial<Record<GroupKey, string[]>> = {};
      for (const k of active) g[k] = groups[k];
      const playerNames = Object.fromEntries([...chosen].map((id) => [id, nameOf(id)]));
      const slug = await api.createTournament({
        name: name || t.create.defaultName(date),
        date,
        season,
        bestOf,
        playoffSize,
        thirdPlace: thirdPlace && playoffSize >= 4,
        groups: g,
        playerNames,
        takenSlugs: Object.values(tournamentSlug),
      });
      navigate(`/t/${slug}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Link to="/" className="text-sm text-muted hover:text-ink">
        {t.common.allTournaments}
      </Link>
      <h1 className="font-display text-2xl font-black mt-2 mb-5">{t.create.title}</h1>

      <div className="card p-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr] mb-4">
        <label>
          <span className="label">{t.admin.name}</span>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.create.namePlaceholder} />
        </label>
        <label>
          <span className="label">{t.admin.date}</span>
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label>
          <span className="label">{t.admin.seasonForRating}</span>
          <input className="field" value={season} onChange={(e) => setSeason(e.target.value)} placeholder="2026" required />
        </label>
      </div>

      <div className="card p-4 mb-4">
        <span className="label">{t.create.groupCount}</span>
        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => {
                setGroupCount(n);
                setPlayoffSize(DEFAULT_PLAYOFF[n]);
              }}
              className={`btn ${groupCount === n ? 'btn-primary' : 'btn-ghost'}`}
            >
              {n}
            </button>
          ))}

        </div>
      </div>

      <div className="card p-4 mb-4 grid gap-4 sm:grid-cols-3 items-end">
        <label className="block">
          <span className="label">{t.admin.format}</span>
          <select className="field" value={bestOf} onChange={(e) => setBestOf(Number(e.target.value) as BestOf)}>
            <option value={3}>{t.match.bestOf3}</option>
            <option value={1}>{t.match.bestOf1}</option>
          </select>
        </label>
        <label className="block">
          <span className="label">{t.admin.playoffCount}</span>
          <PlayoffSizeSelect value={playoffSize} max={Math.max(chosen.size, 16)} onChange={setPlayoffSize} />
        </label>
        <label className="flex items-center gap-2 text-sm pb-2.5">
          <input type="checkbox" checked={thirdPlace && playoffSize >= 4} disabled={playoffSize < 4} onChange={(e) => setThirdPlace(e.target.checked)} />
          {t.admin.thirdPlace}
        </label>
        <p className="text-xs text-muted sm:col-span-3 -mt-1">
          {t.create.playoffExplain}
        </p>
      </div>

      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold">{t.create.playersByGroup}</h2>
        {active.length > 1 && chosen.size > 1 && (
          <button type="button" className="btn btn-ghost text-xs py-1.5" onClick={shuffle}>
            {t.create.shuffle}
          </button>
        )}
      </div>

      <div className={`grid gap-4 mb-5 ${groupCount === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : groupCount === 3 ? 'md:grid-cols-3' : groupCount === 2 ? 'md:grid-cols-2' : ''}`}>
        {active.map((g) => (
          <div key={g} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-extrabold text-court-700">
                {t.common.group} {g}
              </h3>
              <span className="text-xs text-muted">{t.create.countShort(groups[g].length)}</span>
            </div>
            <ol className="mb-3">
              {groups[g].map((id, i) => (
                <li key={id} className="flex items-center gap-2 py-1.5 border-b border-line text-sm">
                  <span className="text-muted w-4">{i + 1}</span>
                  <span className="flex-1 font-semibold truncate">{nameOf(id)}</span>
                  <button type="button" className="text-muted px-1 hover:text-ink" onClick={() => move(g, i, -1)} title={t.create.up}>
                    ↑
                  </button>
                  <button type="button" className="text-muted px-1 hover:text-ink" onClick={() => move(g, i, 1)} title={t.create.down}>
                    ↓
                  </button>
                  <button type="button" className="text-clay-600 px-1" onClick={() => remove(g, id)} title={t.create.remove}>
                    ×
                  </button>
                </li>
              ))}
              {groups[g].length === 0 && <li className="text-sm text-muted py-1.5">{t.create.empty}</li>}
            </ol>

            {available.length > 0 && (
              <select
                className="field mb-2"
                value=""
                onChange={(e) => e.target.value && add(g, e.target.value)}
                aria-label={t.create.addTo(g)}
              >
                <option value="">{t.create.pick}</option>
                {available.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.birthYear ? ` (${p.birthYear})` : ''}
                  </option>
                ))}
              </select>
            )}
            <div className="flex gap-2">
              <input
                className="field"
                placeholder={t.create.newPlaceholder}
                value={newNames[g]}
                onChange={(e) => setNewNames((s) => ({ ...s, [g]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addNew(g);
                  }
                }}
              />
              <button type="button" className="btn btn-ghost" onClick={() => addNew(g)}>
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted mb-4">
        {t.create.orderHint}
      </p>

      {problems.length > 0 && chosen.size > 0 && (
        <ul className="text-sm text-clay-600 mb-3 list-disc pl-5">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {err && <p className="text-sm text-clay-600 mb-3">{err}</p>}

      <button className="btn btn-primary w-full sm:w-auto" disabled={busy || problems.length > 0}>
        {busy ? t.create.submitting : t.create.submit}
      </button>
    </form>
  );
}
