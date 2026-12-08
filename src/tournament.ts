import { useEffect, useReducer } from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type Side = 0 | 1;
export type Round = "r16" | "qf" | "sf" | "third" | "final";

type Source =
  | { kind: "player"; index: number }
  | { kind: "winner"; match: string }
  | { kind: "loser"; match: string };

export interface MatchDef {
  id: string;
  /** Short code shown on the bracket, e.g. "M3", "QF2". */
  code: string;
  /** Full name for accessibility labels. */
  title: string;
  round: Round;
  sources: [Source, Source];
}

export interface MatchState {
  winner: Side | null;
}

export interface TournamentState {
  players: string[];
  matches: Record<string, MatchState>;
}

export interface ResolvedMatch extends MatchDef {
  state: MatchState;
  /** Player index in each slot, or null while the feeder match is undecided. */
  slots: [number | null, number | null];
  /** Text shown while a slot is undecided, e.g. "Winner M1". */
  placeholders: [string, string];
  winnerIdx: number | null;
  loserIdx: number | null;
  /** Both participants are known. */
  ready: boolean;
}

export type Resolved = Record<string, ResolvedMatch>;

/* -------------------------------------------------------------------------- */
/* Bracket structure                                                          */
/* -------------------------------------------------------------------------- */

export const PLAYER_COUNT = 16;

function buildDefs(): MatchDef[] {
  const defs: MatchDef[] = [];
  for (let i = 1; i <= 8; i++) {
    defs.push({
      id: `r16-${i}`,
      code: `M${i}`,
      title: `Round of 16 · Match ${i}`,
      round: "r16",
      sources: [
        { kind: "player", index: i * 2 - 2 },
        { kind: "player", index: i * 2 - 1 },
      ],
    });
  }
  for (let i = 1; i <= 4; i++) {
    defs.push({
      id: `qf-${i}`,
      code: `QF${i}`,
      title: `Quarter-Final ${i}`,
      round: "qf",
      sources: [
        { kind: "winner", match: `r16-${i * 2 - 1}` },
        { kind: "winner", match: `r16-${i * 2}` },
      ],
    });
  }
  for (let i = 1; i <= 2; i++) {
    defs.push({
      id: `sf-${i}`,
      code: `SF${i}`,
      title: `Semi-Final ${i}`,
      round: "sf",
      sources: [
        { kind: "winner", match: `qf-${i * 2 - 1}` },
        { kind: "winner", match: `qf-${i * 2}` },
      ],
    });
  }
  defs.push({
    id: "third",
    code: "3RD",
    title: "Third-Place Match",
    round: "third",
    sources: [
      { kind: "loser", match: "sf-1" },
      { kind: "loser", match: "sf-2" },
    ],
  });
  defs.push({
    id: "final",
    code: "FINAL",
    title: "Final",
    round: "final",
    sources: [
      { kind: "winner", match: "sf-1" },
      { kind: "winner", match: "sf-2" },
    ],
  });
  return defs;
}

/** Ordered so every match appears after the matches that feed it. */
export const MATCH_DEFS: MatchDef[] = buildDefs();

const DEF_BY_ID: Record<string, MatchDef> = Object.fromEntries(
  MATCH_DEFS.map((d) => [d.id, d]),
);

/** Matches whose participants depend on the result of a given match. */
const DEPENDENTS: Record<string, string[]> = Object.fromEntries(
  MATCH_DEFS.map((d) => [
    d.id,
    MATCH_DEFS.filter((other) =>
      other.sources.some((s) => s.kind !== "player" && s.match === d.id),
    ).map((other) => other.id),
  ]),
);

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const freshMatch = (): MatchState => ({ winner: null });

export function createInitialState(): TournamentState {
  return {
    players: Array.from({ length: PLAYER_COUNT }, (_, i) => `Player ${i + 1}`),
    matches: Object.fromEntries(MATCH_DEFS.map((d) => [d.id, freshMatch()])),
  };
}

function createDemoState(): TournamentState {
  const state = createInitialState();
  state.players = [
    "Arif Rahman",
    "Leo Martins",
    "Kenji Sato",
    "Omar Haddad",
    "Diego Ruiz",
    "Tunde Bello",
    "Ivan Petrov",
    "Sam Carter",
    "Nabil Khan",
    "Luca Moretti",
    "Jonas Weber",
    "Yusuf Demir",
    "Mateo Silva",
    "Ryan Okafor",
    "Hugo Laurent",
    "Aiden Park",
  ];
  const pick = (id: string, winner: Side) => {
    state.matches[id] = { winner };
  };
  pick("r16-1", 0);
  pick("r16-2", 1);
  pick("r16-3", 1);
  pick("r16-4", 0);
  pick("r16-5", 0);
  pick("r16-6", 1);
  pick("r16-7", 0);
  pick("r16-8", 1);
  pick("qf-1", 0);
  return state;
}

/* -------------------------------------------------------------------------- */
/* Derived data                                                               */
/* -------------------------------------------------------------------------- */

export function resolve(state: TournamentState): Resolved {
  const out: Resolved = {};
  for (const def of MATCH_DEFS) {
    const slots = def.sources.map((src) => {
      if (src.kind === "player") return src.index;
      const feeder = out[src.match];
      return src.kind === "winner" ? feeder.winnerIdx : feeder.loserIdx;
    }) as [number | null, number | null];

    const placeholders = def.sources.map((src) => {
      if (src.kind === "player") return "";
      const code = DEF_BY_ID[src.match].code;
      return `${src.kind === "winner" ? "Winner" : "Loser"} ${code}`;
    }) as [string, string];

    const st = state.matches[def.id];
    const ready = slots[0] !== null && slots[1] !== null;
    const decided = ready && st.winner !== null;

    out[def.id] = {
      ...def,
      state: st,
      slots,
      placeholders,
      ready,
      winnerIdx: decided ? slots[st.winner as Side] : null,
      loserIdx: decided ? slots[st.winner === 0 ? 1 : 0] : null,
    };
  }
  return out;
}

export function playerName(state: TournamentState, index: number): string {
  return state.players[index]?.trim() || `Player ${index + 1}`;
}

export interface Standings {
  champion: number | null;
  runnerUp: number | null;
  third: number | null;
}

export function standings(resolved: Resolved): Standings {
  return {
    champion: resolved.final.winnerIdx,
    runnerUp: resolved.final.loserIdx,
    third: resolved.third.winnerIdx,
  };
}

const STAGES: { label: string; rounds: Round[] }[] = [
  { label: "Round of 16", rounds: ["r16"] },
  { label: "Quarter-Finals", rounds: ["qf"] },
  { label: "Semi-Finals", rounds: ["sf"] },
  { label: "Finals", rounds: ["third", "final"] },
];

export function currentStageLabel(resolved: Resolved): string {
  const stage = STAGES.find((s) =>
    Object.values(resolved).some(
      (m) => s.rounds.includes(m.round) && m.state.winner === null,
    ),
  );
  return stage?.label ?? "Tournament Complete";
}

/* -------------------------------------------------------------------------- */
/* Reducer                                                                    */
/* -------------------------------------------------------------------------- */

export type Action =
  | { type: "player"; index: number; name: string }
  | { type: "advance"; id: string; side: Side }
  | { type: "reset" }
  | { type: "demo" }
  | { type: "hydrate"; state: TournamentState };

function resetDependents(matches: Record<string, MatchState>, id: string) {
  for (const dep of DEPENDENTS[id]) {
    matches[dep] = freshMatch();
    resetDependents(matches, dep);
  }
}

export function reducer(state: TournamentState, action: Action): TournamentState {
  switch (action.type) {
    case "player": {
      if (action.index < 0 || action.index >= PLAYER_COUNT) return state;
      const players = state.players.slice();
      players[action.index] = action.name.slice(0, 28);
      return { ...state, players };
    }
    case "advance": {
      const m = state.matches[action.id];
      if (!m || !resolve(state)[action.id].ready) return state;
      const nextWinner = m.winner === action.side ? null : action.side;
      const matches = { ...state.matches, [action.id]: { winner: nextWinner } };
      // Changing or clearing a winner invalidates later rounds that depended on it.
      if (m.winner !== null) resetDependents(matches, action.id);
      return { ...state, matches };
    }
    case "reset":
      return createInitialState();
    case "demo":
      return createDemoState();
    case "hydrate":
      return action.state;
    default:
      return state;
  }
}

/* -------------------------------------------------------------------------- */
/* LocalStorage                                                               */
/* -------------------------------------------------------------------------- */

const STORAGE_KEY = "sparktech.efootball.bracket.v2";

function parseState(raw: string | null): TournamentState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<TournamentState> | null;
    if (!data || !Array.isArray(data.players) || !data.matches) return null;
    if (data.players.length !== PLAYER_COUNT) return null;
    if (!data.players.every((p) => typeof p === "string")) return null;

    const matches: Record<string, MatchState> = {};
    for (const def of MATCH_DEFS) {
      const m = data.matches[def.id];
      if (!m || typeof m !== "object") return null;
      const winner = m.winner === 0 || m.winner === 1 ? m.winner : null;
      matches[def.id] = { winner };
    }
    return { players: data.players.slice(), matches };
  } catch {
    return null;
  }
}

function loadState(): TournamentState {
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY)) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

export function useTournament() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage unavailable (private mode / quota) — keep working in memory.
    }
  }, [state]);

  // Keep a second window in the same browser (e.g. a projector view) in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = parseState(e.newValue);
      if (next) dispatch({ type: "hydrate", state: next });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return [state, dispatch] as const;
}
