import type { User } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, orderBy, query } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { db, firebaseConfigured, loadAuth } from '../firebase';
import { joinName, shortFromFull, shortName, splitName } from '../lib/names';
import { normalizeTournament } from '../lib/normalize';
import { assignSlugs, playerBaseSlug, tournamentBaseSlug } from '../lib/slug';
import type { Player, Tournament } from '../types';

interface DataState {
  user: User | null;
  isAdmin: boolean;
  /** подпись роли из поля role документа admins/{uid}: 'coach' → тренер, иначе админ */
  role: 'admin' | 'coach' | null;
  authReady: boolean;
  players: Player[];
  playerNames: Record<string, string>;
  /** «Варвара Б.» — для узких таблиц и сетки */
  playerShort: Record<string, string>;
  /** id → короткий адрес и обратно */
  tournamentSlug: Record<string, string>;
  playerSlug: Record<string, string>;
  tournamentBySlug: Record<string, string>;
  playerBySlug: Record<string, string>;
  tournaments: Tournament[];
  loading: boolean;
  error: string | null;
}

const Ctx = createContext<DataState | null>(null);

/**
 * Одна живая подписка на игроков и турниры на всё приложение.
 * Изменения, внесённые админом, сразу появляются у родителей без перезагрузки.
 */
export function DataProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [role, setRole] = useState<'admin' | 'coach' | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loaded, setLoaded] = useState({ p: false, t: false });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseConfigured) {
      setAuthReady(true);
      return;
    }
    let unsub: (() => void) | undefined;
    let cancelled = false;
    loadAuth().then(({ auth, mod }) => {
      if (cancelled) return;
      unsub = mod.onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const snap = await getDoc(doc(db, 'admins', u.uid));
          setIsAdmin(snap.exists());
          setRole(snap.exists() ? (snap.data().role === 'coach' ? 'coach' : 'admin') : null);
        } catch {
          setIsAdmin(false);
          setRole(null);
        }
      } else {
        setIsAdmin(false);
        setRole(null);
      }
      setAuthReady(true);
      });
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  useEffect(() => {
    if (!firebaseConfigured) return;
    const onErr = (e: Error) => setError(e.message);
    const unP = onSnapshot(
      query(collection(db, 'players'), orderBy('name')),
      (s) => {
        setPlayers(
          s.docs
            .map((d) => normalizePlayer(d.id, d.data()))
            .sort((a, b) => a.firstName.localeCompare(b.firstName, 'ru') || a.lastName.localeCompare(b.lastName, 'ru')),
        );
        setLoaded((l) => ({ ...l, p: true }));
      },
      onErr,
    );
    const unT = onSnapshot(
      query(collection(db, 'tournaments'), orderBy('date', 'desc')),
      (s) => {
        setTournaments(s.docs.map((d) => normalizeTournament(d.id, d.data())));
        setLoaded((l) => ({ ...l, t: true }));
      },
      onErr,
    );
    return () => {
      unP();
      unT();
    };
  }, []);

  const value = useMemo<DataState>(() => {
    const tournamentSlug = assignSlugs(
      tournaments.map((t) => ({ id: t.id, slug: t.slug, base: tournamentBaseSlug(t.name, t.date), createdAt: t.createdAt })),
    );
    const playerSlug = assignSlugs(players.map((p) => ({ id: p.id, slug: p.slug, base: playerBaseSlug(p.name), createdAt: p.createdAt })));
    const flip = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]));
    return {
      user,
      isAdmin,
      role,
      authReady,
      players,
      playerNames: Object.fromEntries(players.map((p) => [p.id, p.name])),
      playerShort: Object.fromEntries(players.map((p) => [p.id, shortName(p.firstName, p.lastName)])),
      tournamentSlug,
      playerSlug,
      tournamentBySlug: flip(tournamentSlug),
      playerBySlug: flip(playerSlug),
      tournaments,
      loading: firebaseConfigured && !(loaded.p && loaded.t) && !error,
      error,
    };
  }, [user, isAdmin, role, authReady, players, tournaments, loaded, error]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData вне DataProvider');
  return v;
}

/** Старые игроки хранили только name — делим его на имя и фамилию. */
function normalizePlayer(id: string, raw: Record<string, unknown>): Player {
  const name = (raw.name as string) ?? '';
  const split = splitName(name);
  const firstName = (raw.firstName as string) ?? split.firstName;
  const lastName = (raw.lastName as string) ?? split.lastName;
  return {
    id,
    name: joinName(firstName, lastName) || name,
    firstName,
    lastName,
    birthYear: (raw.birthYear as number | null) ?? null,
    gender: raw.gender === 'm' || raw.gender === 'f' ? raw.gender : null,
    createdAt: raw.createdAt as number | undefined,
    slug: (raw.slug as string) || undefined,
  };
}

/** Короткое имя «Варвара Б.»: из базы, иначе из имени, сохранённого в турнире. */
export function useShortNameOf(t?: Tournament) {
  const { playerShort } = useData();
  return (id: string | null | undefined) =>
    id ? playerShort[id] ?? (t?.playerNames[id] ? shortFromFull(t.playerNames[id]) : '—') : '—';
}

/** Имя игрока: текущее из базы, иначе сохранённое в турнире. */
export function useNameOf(t?: Tournament) {
  const { playerNames } = useData();
  return (id: string | null | undefined) => (id ? playerNames[id] ?? t?.playerNames[id] ?? '—' : '—');
}

/** Адреса страниц: короткие, если есть, иначе по id (для удалённых игроков). */
export function usePaths() {
  const { tournamentSlug, playerSlug } = useData();
  return {
    tournament: (id: string) => `/t/${tournamentSlug[id] ?? id}`,
    player: (id: string) => `/players/${playerSlug[id] ?? id}`,
  };
}
