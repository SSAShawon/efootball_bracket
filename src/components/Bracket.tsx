import { useEffect, useRef, useState, type CSSProperties, type Dispatch } from "react";
import { cn } from "../utils/cn";
import {
  playerName,
  standings,
  type Action,
  type Resolved,
  type ResolvedMatch,
  type Round,
  type Side,
  type TournamentState,
} from "../tournament";

type BracketSide = "left" | "right";
type Tone = "idle" | "winner" | "loser";
type AdvanceDir = "right" | "left" | "check";

const LABEL =
  "font-stretch-condensed text-[length:var(--fs-label)] font-semibold uppercase leading-none tracking-[0.14em]";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-spark";

/* -------------------------------------------------------------------------- */
/* Icons & Celebration Sparks                                                 */
/* -------------------------------------------------------------------------- */

function AdvanceIcon({ dir, selected }: { dir: AdvanceDir; selected: boolean }) {
  if (selected || dir === "check") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="h-3.5 w-3.5"
      >
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("h-3.5 w-3.5", dir === "left" && "rotate-180")}
    >
      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
    </svg>
  );
}

const SPARKS: { tx: string; ty: string; rot: string; color: string; delay: string; size: string }[] = [
  { tx: "-96px", ty: "-44px", rot: "-45deg", color: "#5ad2ee", delay: "0ms", size: "h-2 w-2" },
  { tx: "-68px", ty: "-68px", rot: "25deg", color: "#ffffff", delay: "40ms", size: "h-1.5 w-1.5" },
  { tx: "-32px", ty: "-82px", rot: "-20deg", color: "#fbbf24", delay: "20ms", size: "h-2 w-2" },
  { tx: "0px", ty: "-88px", rot: "45deg", color: "#5ad2ee", delay: "60ms", size: "h-2.5 w-2.5" },
  { tx: "36px", ty: "-80px", rot: "30deg", color: "#ffffff", delay: "30ms", size: "h-1.5 w-1.5" },
  { tx: "72px", ty: "-66px", rot: "-35deg", color: "#fbbf24", delay: "50ms", size: "h-2 w-2" },
  { tx: "98px", ty: "-40px", rot: "55deg", color: "#5ad2ee", delay: "15ms", size: "h-2 w-2" },
  { tx: "-110px", ty: "6px", rot: "-60deg", color: "#fbbf24", delay: "70ms", size: "h-1.5 w-1.5" },
  { tx: "110px", ty: "8px", rot: "60deg", color: "#5ad2ee", delay: "45ms", size: "h-1.5 w-1.5" },
  { tx: "-86px", ty: "42px", rot: "-25deg", color: "#ffffff", delay: "80ms", size: "h-1.5 w-1.5" },
  { tx: "86px", ty: "42px", rot: "25deg", color: "#fbbf24", delay: "65ms", size: "h-2 w-2" },
  { tx: "-48px", ty: "56px", rot: "40deg", color: "#5ad2ee", delay: "55ms", size: "h-1.5 w-1.5" },
  { tx: "48px", ty: "56px", rot: "-40deg", color: "#ffffff", delay: "35ms", size: "h-1.5 w-1.5" },
];

function CelebrationBurst() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-5 z-20 -translate-x-1/2"
    >
      <span className="animate-trophy-ring absolute -left-5 -top-5 h-10 w-10 rounded-full border-2 border-spark/80" />
      {SPARKS.map((s, i) => (
        <span
          key={i}
          className={cn(
            "animate-spark-particle absolute left-0 top-0 rounded-xs shadow-[0_0_8px_currentColor]",
            s.size,
          )}
          style={
            {
              "--tx": s.tx,
              "--ty": s.ty,
              "--rot": s.rot,
              backgroundColor: s.color,
              color: s.color,
              animationDelay: s.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Match card                                                                 */
/* -------------------------------------------------------------------------- */

function StatusLabel({ match }: { match: ResolvedMatch }) {
  if (match.state.winner !== null) {
    return <span className="text-spark">Decided</span>;
  }
  if (match.ready) {
    return <span className="text-muted">Ready</span>;
  }
  return <span className="text-dim">Waiting</span>;
}

interface RowProps {
  round: Round;
  slotIdx: number | null;
  name: string | null;
  rawName: string | null;
  placeholder: string;
  tone: Tone;
  mirrored: boolean;
  large: boolean;
  canAdvance: boolean;
  advanceDir: AdvanceDir;
  onAdvance: () => void;
  onRename?: (name: string) => void;
}

function PlayerRow({
  round,
  slotIdx,
  name,
  rawName,
  placeholder,
  tone,
  mirrored,
  large,
  canAdvance,
  advanceDir,
  onAdvance,
  onRename,
}: RowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const prevSlotRef = useRef<number | null>(slotIdx);
  const prevToneRef = useRef<Tone>(tone);
  const [justArrived, setJustArrived] = useState(false);
  const [justWon, setJustWon] = useState(false);

  // Trigger arrival shimmer when a player advances into a later round slot.
  useEffect(() => {
    if (round !== "r16" && slotIdx !== null && prevSlotRef.current !== slotIdx) {
      setJustArrived(true);
      const timer = window.setTimeout(() => setJustArrived(false), 950);
      prevSlotRef.current = slotIdx;
      return () => window.clearTimeout(timer);
    }
    prevSlotRef.current = slotIdx;
  }, [round, slotIdx]);

  // Trigger a brief flash when this row is marked as the match winner.
  useEffect(() => {
    if (tone === "winner" && prevToneRef.current !== "winner") {
      setJustWon(true);
      const timer = window.setTimeout(() => setJustWon(false), 700);
      prevToneRef.current = tone;
      return () => window.clearTimeout(timer);
    }
    prevToneRef.current = tone;
  }, [tone]);

  const height = large ? "calc(var(--row-h) * 1.3)" : "var(--row-h)";
  const style: CSSProperties = {
    height,
    fontSize: large ? "calc(var(--fs-name) * 1.2)" : "var(--fs-name)",
  };

  const isWinner = tone === "winner";
  const isLoser = tone === "loser";

  const startEdit = () => {
    if (!onRename || name === null) return;
    setDraft(rawName ?? name);
    setEditing(true);
  };

  const commitEdit = () => {
    if (onRename) onRename(draft);
    setEditing(false);
  };

  const nameContent =
    name === null ? (
      <span className="min-w-0 truncate leading-none font-normal text-dim">
        {placeholder}
      </span>
    ) : (
      <span
        key={justArrived ? `arrive-${slotIdx}` : "steady"}
        className={cn(
          "relative inline-block max-w-full truncate leading-tight",
          justArrived && (mirrored ? "animate-advance-pop-rtl" : "animate-advance-pop"),
          isWinner && "font-bold text-white drop-shadow-[0_0_8px_rgba(90,210,238,0.28)]",
          isLoser && "font-medium text-[#b5cde4]/80",
          tone === "idle" && "font-semibold text-white",
        )}
      >
        {name}
        {isLoser && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 top-1/2 h-[2px] rounded-full bg-loss shadow-[0_0_6px_rgba(255,77,94,0.75)]",
              mirrored ? "animate-strike-rtl" : "animate-strike",
            )}
          />
        )}
      </span>
    );

  return (
    <div
      className={cn(
        "relative flex items-center gap-1.5 overflow-hidden transition-colors duration-300",
        mirrored && "flex-row-reverse",
        isWinner && "bg-spark/[0.1]",
        isLoser && "bg-loss/[0.06]",
        justArrived && "animate-advance-glow",
        justWon && "animate-win-flash",
      )}
      style={style}
    >
      {/* Sweeping cyan highlight when advancing into a new round */}
      {justArrived && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-spark/40 to-transparent",
            mirrored ? "animate-advance-sweep-rtl" : "animate-advance-sweep",
          )}
        />
      )}

      {/* Left/right winner or elimination bar */}
      {isWinner && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 w-[2.5px] bg-spark shadow-[0_0_10px_rgba(90,210,238,0.85)]",
            mirrored ? "right-0" : "left-0",
          )}
        />
      )}
      {isLoser && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 w-[2px] bg-loss/85",
            mirrored ? "right-0" : "left-0",
          )}
        />
      )}

      <div
        className={cn(
          "relative z-10 flex min-w-0 flex-1 items-center px-2.5",
          mirrored && "justify-end",
        )}
      >
        {editing ? (
          <input
            type="text"
            value={draft}
            maxLength={28}
            autoFocus
            aria-label="Edit player name"
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitEdit();
              else if (e.key === "Escape") setEditing(false);
            }}
            className={cn(
              "h-7 w-full min-w-0 rounded border border-spark/80 bg-ink px-1.5 text-[inherit] font-semibold leading-none text-white outline-none",
              mirrored && "text-right",
            )}
          />
        ) : onRename && name !== null ? (
          <button
            type="button"
            onClick={startEdit}
            title="Click to edit player name"
            className={cn(
              "inline-flex min-w-0 max-w-full items-center rounded px-0.5 transition-colors hover:text-spark",
              FOCUS,
            )}
          >
            {nameContent}
          </button>
        ) : (
          <div className="min-w-0 max-w-full" title={name ?? undefined}>
            {nameContent}
          </div>
        )}
      </div>

      {canAdvance && name !== null && (
        <button
          type="button"
          onClick={onAdvance}
          aria-pressed={isWinner}
          aria-label={
            isWinner ? `Undo ${name} advancing` : `Advance ${name} to next round`
          }
          title={isWinner ? "Undo winner" : `Advance ${name}`}
          className={cn(
            "relative z-10 flex shrink-0 items-center justify-center rounded border transition-all duration-200 active:scale-90",
            mirrored ? "ml-1.5" : "mr-1.5",
            FOCUS,
            isWinner
              ? "border-spark bg-spark text-ink shadow-[0_0_14px_rgba(90,210,238,0.55)] hover:bg-spark/85"
              : "border-line bg-raised/90 text-muted hover:border-spark hover:text-spark hover:shadow-[0_0_8px_rgba(90,210,238,0.28)]",
          )}
          style={{
            width: "calc(var(--row-h) - 10px)",
            height: "calc(var(--row-h) - 10px)",
          }}
        >
          <AdvanceIcon dir={advanceDir} selected={isWinner} />
        </button>
      )}
    </div>
  );
}

function toneFor(match: ResolvedMatch, side: Side): Tone {
  const { winner } = match.state;
  if (winner === null) return "idle";
  return winner === side ? "winner" : "loser";
}

interface MatchCardProps {
  match: ResolvedMatch;
  state: TournamentState;
  dispatch: Dispatch<Action>;
  mirrored?: boolean;
  variant?: "default" | "final";
  advanceDir?: AdvanceDir;
  label?: string;
}

function MatchCard({
  match,
  state,
  dispatch,
  mirrored = false,
  variant = "default",
  advanceDir = mirrored ? "left" : "right",
  label,
}: MatchCardProps) {
  const { winner } = match.state;
  const isFinal = variant === "final";
  const names = match.slots.map((idx) =>
    idx === null ? null : playerName(state, idx),
  );

  const summary =
    `${label ?? match.title}: ` +
    `${names[0] ?? match.placeholders[0]} vs ${names[1] ?? match.placeholders[1]}` +
    (winner !== null && names[winner] ? ` — Winner: ${names[winner]}` : "");

  return (
    <div className="relative w-full" role="group" aria-label={summary}>
      <div
        className={cn(
          "absolute inset-x-0 bottom-full mb-1.5 flex items-center justify-between gap-2 whitespace-nowrap",
          LABEL,
          mirrored && "flex-row-reverse",
        )}
      >
        <span className={isFinal ? "text-spark" : "text-muted"}>
          {label ?? match.code}
        </span>
        <StatusLabel match={match} />
      </div>
      <div
        className={cn(
          "overflow-hidden rounded-md border bg-panel/90 shadow-[0_6px_20px_rgba(2,12,26,0.45)] backdrop-blur-[2px] transition-colors duration-300",
          isFinal
            ? "border-line-strong/80 shadow-[0_8px_28px_rgba(90,210,238,0.14)]"
            : match.ready && winner === null
              ? "border-line-strong/65"
              : "border-line",
        )}
      >
        {isFinal && (
          <div
            aria-hidden
            className="h-[2px] bg-gradient-to-r from-spark/40 via-spark to-spark/40"
          />
        )}
        {([0, 1] as Side[]).map((side) => {
          const slotIdx = match.slots[side];
          const editable = match.round === "r16" && slotIdx !== null;
          return (
            <div key={side} className={cn(side === 1 && "border-t border-line/90")}>
              <PlayerRow
                round={match.round}
                slotIdx={slotIdx}
                name={names[side]}
                rawName={slotIdx !== null ? state.players[slotIdx] : null}
                placeholder={match.placeholders[side]}
                tone={toneFor(match, side)}
                mirrored={mirrored}
                large={isFinal}
                canAdvance={match.ready}
                advanceDir={advanceDir}
                onAdvance={() => dispatch({ type: "advance", id: match.id, side })}
                onRename={
                  editable
                    ? (nextName) =>
                        dispatch({ type: "player", index: slotIdx, name: nextName })
                    : undefined
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Columns                                                                    */
/* -------------------------------------------------------------------------- */

interface ColumnProps {
  ids: string[];
  side: BracketSide;
  resolved: Resolved;
  state: TournamentState;
  dispatch: Dispatch<Action>;
}

function RoundColumn({ ids, side, resolved, state, dispatch }: ColumnProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      {ids.map((id, i) => {
        const match = resolved[id];
        const link = ids.length === 1 ? "straight" : i % 2 === 0 ? "down" : "up";
        const incoming =
          match.round === "r16"
            ? "none"
            : match.slots.some((s) => s !== null)
              ? "done"
              : "open";
        return (
          <div
            key={id}
            className="cell"
            data-side={side}
            data-link={link}
            data-in={incoming}
            data-done={match.winnerIdx !== null}
          >
            <MatchCard
              match={match}
              state={state}
              dispatch={dispatch}
              mirrored={side === "right"}
            />
          </div>
        );
      })}
    </div>
  );
}

function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M8 4h8v6a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3" />
      <path d="M12 14v4M9 20h6M10 18h4" />
    </svg>
  );
}

function Podium({ resolved, state }: { resolved: Resolved; state: TournamentState }) {
  const s = standings(resolved);
  const name = (idx: number | null) => (idx === null ? null : playerName(state, idx));
  const champion = name(s.champion);
  const runnerUp = name(s.runnerUp);
  const third = name(s.third);

  const prevChampionRef = useRef<number | null>(s.champion);
  const [celebrating, setCelebrating] = useState(false);

  // Celebrate with spark particles whenever a Champion is crowned.
  useEffect(() => {
    if (s.champion !== null && prevChampionRef.current !== s.champion) {
      setCelebrating(true);
      const timer = window.setTimeout(() => setCelebrating(false), 1600);
      prevChampionRef.current = s.champion;
      return () => window.clearTimeout(timer);
    }
    prevChampionRef.current = s.champion;
  }, [s.champion]);

  return (
    <section aria-label="Final standings" className="relative text-center">
      {celebrating && <CelebrationBurst key={`burst-${s.champion}`} />}

      {/* 1st Place — Champion hero showcase */}
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border px-3 py-2.5 transition-all duration-300",
          champion
            ? "animate-podium-card border-spark/70 bg-gradient-to-b from-spark/[0.18] via-panel/95 to-panel/95 shadow-[0_0_28px_rgba(90,210,238,0.22)]"
            : "border-line/80 bg-panel/60",
        )}
      >
        {champion && (
          <span
            aria-hidden
            className="animate-advance-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-spark/25 to-transparent"
          />
        )}

        <div className="relative flex items-center justify-center gap-2">
          <TrophyIcon
            className={cn(
              "h-[clamp(18px,2.5vh,26px)] w-[clamp(18px,2.5vh,26px)] transition-all duration-300",
              champion
                ? "scale-110 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.75)]"
                : "text-dim",
            )}
          />
          <span
            className={cn(
              LABEL,
              "rounded-full border px-2 py-0.5 text-[10px]",
              champion
                ? "border-amber-300/50 bg-amber-300/15 text-amber-200"
                : "border-line text-spark/80",
            )}
          >
            1st · Champion
          </span>
        </div>

        {champion ? (
          <p
            key={`champ-${s.champion}`}
            title={champion}
            className="animate-champion-burst relative mt-1.5 line-clamp-2 text-balance break-words font-stretch-semi-condensed text-[clamp(18px,1.05vw+1.25vh,34px)] font-extrabold uppercase leading-[1.08] tracking-tight text-white"
          >
            {champion}
          </p>
        ) : (
          <p className="mt-1.5 truncate font-stretch-semi-condensed text-[clamp(16px,0.9vw+1vh,28px)] font-medium uppercase leading-[1.1] tracking-tight text-dim">
            To be decided
          </p>
        )}
      </div>

      {/* 2nd & 3rd Place podium cards */}
      <dl className="mt-2 grid grid-cols-2 gap-2">
        <div
          key={`runner-box-${s.runnerUp}`}
          className={cn(
            "min-w-0 rounded-md border px-2 py-2 transition-all duration-300",
            runnerUp
              ? "animate-podium-card border-line-strong/70 bg-panel/90 shadow-[0_4px_14px_rgba(2,12,26,0.45)]"
              : "border-line/70 bg-panel/45",
          )}
        >
          <dt className={cn(LABEL, "text-[10px] text-slate-200/90")}>
            2nd · Runner-up
          </dt>
          <dd
            title={runnerUp ?? undefined}
            className={cn(
              "mt-1 line-clamp-2 break-words text-[length:var(--fs-name)] font-bold leading-tight",
              runnerUp ? "text-white" : "text-dim",
            )}
          >
            {runnerUp ?? "—"}
          </dd>
        </div>

        <div
          key={`third-box-${s.third}`}
          className={cn(
            "min-w-0 rounded-md border px-2 py-2 transition-all duration-300",
            third
              ? "animate-podium-card border-amber-400/50 bg-panel/90 shadow-[0_4px_14px_rgba(2,12,26,0.45)]"
              : "border-line/70 bg-panel/45",
          )}
        >
          <dt className={cn(LABEL, "text-[10px] text-amber-300/90")}>
            3rd · Third place
          </dt>
          <dd
            title={third ?? undefined}
            className={cn(
              "mt-1 line-clamp-2 break-words text-[length:var(--fs-name)] font-bold leading-tight",
              third ? "text-white" : "text-dim",
            )}
          >
            {third ?? "—"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function CenterColumn({
  resolved,
  state,
  dispatch,
}: {
  resolved: Resolved;
  state: TournamentState;
  dispatch: Dispatch<Action>;
}) {
  return (
    <div className="relative grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      {/* Centre circle — a quiet nod to the pitch, sitting behind the Final. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square h-[96%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-spark/[0.12] shadow-[inset_0_0_40px_rgba(90,210,238,0.04)]"
      />
      <div className="flex min-h-0 flex-col justify-center pb-[calc(var(--fs-label)+16px)]">
        <Podium resolved={resolved} state={state} />
      </div>
      <MatchCard
        match={resolved.final}
        state={state}
        dispatch={dispatch}
        variant="final"
        advanceDir="check"
        label="Final"
      />
      <div className="flex min-h-0 flex-col justify-center pt-[calc(var(--fs-label)+12px)]">
        <div className="mx-auto w-[88%]">
          <MatchCard
            match={resolved.third}
            state={state}
            dispatch={dispatch}
            advanceDir="check"
            label="Third-place match"
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Bracket                                                                    */
/* -------------------------------------------------------------------------- */

const HEADINGS: { text: string; align: string }[] = [
  { text: "Round of 16", align: "text-left" },
  { text: "Quarter-Finals", align: "text-left" },
  { text: "Semi-Final", align: "text-left" },
  { text: "", align: "" },
  { text: "Semi-Final", align: "text-right" },
  { text: "Quarter-Finals", align: "text-right" },
  { text: "Round of 16", align: "text-right" },
];

interface BracketProps {
  state: TournamentState;
  resolved: Resolved;
  dispatch: Dispatch<Action>;
  className?: string;
}

export function Bracket({ state, resolved, dispatch, className }: BracketProps) {
  const shared = { resolved, state, dispatch };
  return (
    <div className={cn("bracket px-[clamp(16px,2vw,44px)] pb-4 pt-4", className)}>
      {HEADINGS.map((h, i) =>
        h.text ? (
          <h2 key={i} className={cn(LABEL, "pb-2 text-muted", h.align)}>
            {h.text}
          </h2>
        ) : (
          <div key={i} aria-hidden />
        ),
      )}

      <RoundColumn ids={["r16-1", "r16-2", "r16-3", "r16-4"]} side="left" {...shared} />
      <RoundColumn ids={["qf-1", "qf-2"]} side="left" {...shared} />
      <RoundColumn ids={["sf-1"]} side="left" {...shared} />
      <CenterColumn {...shared} />
      <RoundColumn ids={["sf-2"]} side="right" {...shared} />
      <RoundColumn ids={["qf-3", "qf-4"]} side="right" {...shared} />
      <RoundColumn ids={["r16-5", "r16-6", "r16-7", "r16-8"]} side="right" {...shared} />
    </div>
  );
}
