import { useEffect, type CSSProperties } from "react";
import { playerName, standings, type Resolved, type TournamentState } from "../tournament";

interface WinnersOverlayProps {
  state: TournamentState;
  resolved: Resolved;
  onClose: () => void;
}

const CONFETTI: {
  left: string;
  drift: string;
  spin: string;
  dur: string;
  delay: string;
  color: string;
  size: string;
}[] = [
  { left: "6%", drift: "24px", spin: "320deg", dur: "4.6s", delay: "0s", color: "#5ad2ee", size: "h-2.5 w-1.5" },
  { left: "12%", drift: "-28px", spin: "-280deg", dur: "5.2s", delay: "0.4s", color: "#fbbf24", size: "h-2 w-2" },
  { left: "18%", drift: "18px", spin: "420deg", dur: "4.1s", delay: "0.9s", color: "#ffffff", size: "h-2 w-1" },
  { left: "24%", drift: "-18px", spin: "-360deg", dur: "4.8s", delay: "0.2s", color: "#5ad2ee", size: "h-2.5 w-2" },
  { left: "31%", drift: "30px", spin: "260deg", dur: "5.4s", delay: "1.1s", color: "#fbbf24", size: "h-2 w-1.5" },
  { left: "38%", drift: "-24px", spin: "-310deg", dur: "4.3s", delay: "0.6s", color: "#ffffff", size: "h-1.5 w-1.5" },
  { left: "44%", drift: "20px", spin: "390deg", dur: "4.9s", delay: "0.1s", color: "#5ad2ee", size: "h-2.5 w-1.5" },
  { left: "51%", drift: "-22px", spin: "-420deg", dur: "4.4s", delay: "0.8s", color: "#fbbf24", size: "h-2.5 w-2" },
  { left: "57%", drift: "26px", spin: "300deg", dur: "5.1s", delay: "0.3s", color: "#ffffff", size: "h-2 w-1.5" },
  { left: "63%", drift: "-30px", spin: "-290deg", dur: "4.2s", delay: "1.3s", color: "#5ad2ee", size: "h-2 w-2" },
  { left: "70%", drift: "16px", spin: "350deg", dur: "5.0s", delay: "0.5s", color: "#fbbf24", size: "h-2.5 w-1.5" },
  { left: "77%", drift: "-20px", spin: "-380deg", dur: "4.5s", delay: "1.0s", color: "#ffffff", size: "h-1.5 w-1.5" },
  { left: "83%", drift: "22px", spin: "280deg", dur: "4.7s", delay: "0.15s", color: "#5ad2ee", size: "h-2.5 w-2" },
  { left: "90%", drift: "-26px", spin: "-340deg", dur: "5.3s", delay: "0.7s", color: "#fbbf24", size: "h-2 w-1.5" },
  { left: "95%", drift: "14px", spin: "400deg", dur: "4.3s", delay: "1.2s", color: "#ffffff", size: "h-2 w-1" },
];

function TrophyHeroIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="h-[clamp(44px,6vh,68px)] w-[clamp(44px,6vh,68px)] text-amber-300 drop-shadow-[0_0_24px_rgba(251,191,36,0.85)]"
    >
      <path d="M8 4h8v6a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3" />
      <path d="M12 14v4M9 20h6M10 18h4" />
    </svg>
  );
}

export function WinnersOverlay({ state, resolved, onClose }: WinnersOverlayProps) {
  const s = standings(resolved);
  const name = (idx: number | null) => (idx === null ? null : playerName(state, idx));
  const champion = name(s.champion);
  const runnerUp = name(s.runnerUp);
  const third = name(s.third);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tournament Winners"
      onClick={onClose}
      className="animate-overlay-in fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#031224]/92 px-6 py-8 backdrop-blur-md"
    >
      {/* Glowing radial spotlight behind Champion */}
      <div
        aria-hidden
        className="animate-halo-pulse pointer-events-none absolute left-1/2 top-[44%] h-[min(78vw,680px)] w-[min(78vw,680px)] rounded-full bg-[radial-gradient(circle,rgba(90,210,238,0.28)_0%,rgba(16,86,148,0.16)_42%,transparent_72%)]"
      />

      {/* Full-screen floating celebratory sparks */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            className={`animate-confetti-float absolute top-0 rounded-xs shadow-[0_0_8px_currentColor] ${c.size}`}
            style={
              {
                left: c.left,
                backgroundColor: c.color,
                color: c.color,
                "--drift": c.drift,
                "--spin": c.spin,
                "--dur": c.dur,
                "--delay": c.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Content container — clicks inside won't dismiss accidentally except Close button */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex w-full max-w-4xl flex-col items-center text-center"
      >
        <p className="font-stretch-expanded text-[clamp(11px,1vw,14px)] font-bold uppercase tracking-[0.28em] text-spark">
          Tech Spark Season 2 · eFootball Tournament
        </p>

        {/* 1st Place — Champion */}
        <div className="animate-winner-hero relative mt-5 w-full overflow-hidden rounded-2xl border border-spark/75 bg-gradient-to-b from-spark/[0.22] via-panel/95 to-panel/95 px-6 py-8 shadow-[0_0_64px_rgba(90,210,238,0.28)] sm:px-10 sm:py-10">
          <span
            aria-hidden
            className="animate-advance-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />

          <div className="relative flex flex-col items-center">
            <TrophyHeroIcon />
            <span className="mt-3 rounded-full border border-amber-300/60 bg-amber-300/15 px-4 py-1 font-stretch-condensed text-[clamp(12px,1vw,15px)] font-bold uppercase tracking-[0.22em] text-amber-200">
              1st Place · Champion
            </span>
            <h2 className="mt-4 max-w-full break-words font-stretch-semi-condensed text-[clamp(34px,5.2vw,76px)] font-extrabold uppercase leading-[1.03] tracking-tight text-white drop-shadow-[0_0_24px_rgba(90,210,238,0.45)]">
              {champion ?? "To be decided"}
            </h2>
          </div>
        </div>

        {/* 2nd & 3rd Place */}
        <div className="mt-5 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            style={{ animationDelay: "180ms" }}
            className="animate-podium-tier relative overflow-hidden rounded-xl border border-line-strong/80 bg-panel/90 px-5 py-5 shadow-[0_12px_36px_rgba(2,12,26,0.6)]"
          >
            <span className="inline-block rounded-full border border-slate-200/40 bg-slate-200/10 px-3 py-0.5 font-stretch-condensed text-[12px] font-bold uppercase tracking-[0.18em] text-slate-100">
              2nd Place · Runner-up
            </span>
            <p className="mt-3 break-words font-stretch-semi-condensed text-[clamp(22px,2.4vw,38px)] font-extrabold uppercase leading-tight tracking-tight text-white">
              {runnerUp ?? "—"}
            </p>
          </div>

          <div
            style={{ animationDelay: "320ms" }}
            className="animate-podium-tier relative overflow-hidden rounded-xl border border-amber-400/55 bg-panel/90 px-5 py-5 shadow-[0_12px_36px_rgba(2,12,26,0.6)]"
          >
            <span className="inline-block rounded-full border border-amber-300/45 bg-amber-400/10 px-3 py-0.5 font-stretch-condensed text-[12px] font-bold uppercase tracking-[0.18em] text-amber-200">
              3rd Place · Third Winner
            </span>
            <p className="mt-3 break-words font-stretch-semi-condensed text-[clamp(22px,2.4vw,38px)] font-extrabold uppercase leading-tight tracking-tight text-white">
              {third ?? "Pending"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-7 inline-flex h-10 items-center justify-center rounded-lg border border-spark/60 bg-raised/90 px-6 font-stretch-condensed text-[13px] font-bold uppercase tracking-[0.16em] text-white transition-all hover:border-spark hover:bg-spark hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark"
        >
          Back to Bracket
        </button>
      </div>
    </div>
  );
}
