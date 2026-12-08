import { useEffect, useMemo, useRef, useState } from "react";
import { Bracket } from "./components/Bracket";
import { WinnersOverlay } from "./components/WinnersOverlay";
import { currentStageLabel, resolve, standings, useTournament } from "./tournament";

const GUTTER = "px-[clamp(16px,2vw,44px)]";
const LABEL =
  "font-stretch-condensed text-[clamp(11px,0.4vw+0.5vh,13px)] font-semibold uppercase leading-none tracking-[0.14em]";
const HEADER_BTN =
  "h-7 rounded border border-line bg-panel/70 px-2.5 font-stretch-condensed text-[11px] font-semibold uppercase tracking-[0.12em] text-muted transition-colors hover:border-spark/60 hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark";

function SparkMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 shrink-0 text-spark drop-shadow-[0_0_8px_rgba(90,210,238,0.55)]">
      <path
        fill="currentColor"
        d="M12 1.5 14.2 9.8 22.5 12l-8.3 2.2L12 22.5l-2.2-8.3L1.5 12l8.3-2.2L12 1.5Z"
      />
    </svg>
  );
}

/** Subtle circuit-board traces echoing the Tech Spark banner aesthetic. */
function CircuitBackdrop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.18]"
    >
      <g
        fill="none"
        stroke="#5ad2ee"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Left traces */}
        <path d="M0 110 H240 L290 160 H420" />
        <circle cx="428" cy="160" r="6" />
        <path d="M0 240 H150 L205 295 H310 L340 265 H480" />
        <circle cx="150" cy="240" r="5" />
        <circle cx="488" cy="265" r="5" />
        <path d="M70 0 V140 L125 195 V370" />
        <circle cx="125" cy="378" r="6" />
        <path d="M0 640 H190 L250 580 H380" />
        <circle cx="388" cy="580" r="6" />
        <path d="M0 780 H260 L320 720 H470 L515 765 H620" />
        <circle cx="628" cy="765" r="5" />
        <path d="M180 900 V790 L220 750" />
        <circle cx="225" cy="745" r="5" />

        {/* Right traces */}
        <path d="M1600 130 H1360 L1305 185 H1160" />
        <circle cx="1152" cy="185" r="6" />
        <path d="M1600 280 H1440 L1380 340 H1250" />
        <circle cx="1242" cy="340" r="5" />
        <path d="M1480 0 V165 L1420 225 V420" />
        <circle cx="1420" cy="428" r="6" />
        <path d="M1600 610 H1400 L1340 550 H1210" />
        <circle cx="1202" cy="550" r="6" />
        <path d="M1600 760 H1330 L1270 700 H1120 L1075 745 H980" />
        <circle cx="972" cy="745" r="5" />
        <path d="M1410 900 V775 L1365 730" />
        <circle cx="1360" cy="725" r="5" />

        {/* Center subtle lines */}
        <path d="M680 0 V75 L730 125 H870 L920 75 V0" opacity="0.65" />
        <path d="M690 900 V830 L740 780 H860 L910 830 V900" opacity="0.65" />
      </g>
    </svg>
  );
}

export default function App() {
  const [state, dispatch] = useTournament();
  const [confirming, setConfirming] = useState<"reset" | "demo" | null>(null);
  const [showWinners, setShowWinners] = useState(false);

  const resolved = useMemo(() => resolve(state), [state]);
  const stage = currentStageLabel(resolved);
  const { champion, third } = standings(resolved);

  const prevChampRef = useRef<number | null>(champion);
  const prevThirdRef = useRef<number | null>(third);

  // Automatically bring up the full-screen Winners Celebration when Champion is crowned
  // (and again if 3rd place finishes afterwards so all 3 winners appear together).
  useEffect(() => {
    const champChanged = champion !== null && prevChampRef.current !== champion;
    const thirdCompletedAfterChamp =
      champion !== null && third !== null && prevThirdRef.current !== third;

    if (champion === null) {
      setShowWinners(false);
    } else if (champChanged || thirdCompletedAfterChamp) {
      setShowWinners(true);
    }

    prevChampRef.current = champion;
    prevThirdRef.current = third;
  }, [champion, third]);

  return (
    <div className="tech-bg relative min-h-dvh font-sans text-fg">
      <CircuitBackdrop />

      <main className="relative z-10 flex h-dvh min-h-[540px] flex-col">
        <header
          className={`flex h-[clamp(48px,7vh,64px)] shrink-0 items-center gap-4 border-b border-line/80 bg-ink/45 backdrop-blur-xs ${GUTTER}`}
        >
          <div className="flex flex-1 items-center gap-2.5">
            <SparkMark />
            <span className="flex items-center gap-2 whitespace-nowrap font-stretch-expanded text-[clamp(13px,0.9vw,16px)] font-extrabold uppercase leading-none tracking-[0.14em]">
              <span>
                Tech <span className="text-spark">Spark</span>
              </span>
              <span className="rounded border border-spark/45 bg-spark/15 px-1.5 py-0.5 font-stretch-condensed text-[0.72em] font-bold tracking-[0.12em] text-spark">
                Season 2
              </span>
            </span>
          </div>

          <h1 className="min-w-0 truncate text-center font-stretch-condensed text-[clamp(14px,1.5vw,24px)] font-bold uppercase leading-none tracking-[0.12em] sm:tracking-[0.22em]">
            <span className="normal-case">e</span>Football Tournament
          </h1>

          <div className="flex flex-1 items-center justify-end gap-2.5">
            <span className={`hidden whitespace-nowrap text-muted md:inline ${LABEL}`}>
              {stage}
            </span>

            {champion !== null && !confirming && (
              <button
                type="button"
                onClick={() => setShowWinners(true)}
                className="h-7 rounded border border-spark/70 bg-spark/15 px-2.5 font-stretch-condensed text-[11px] font-bold uppercase tracking-[0.12em] text-spark shadow-[0_0_12px_rgba(90,210,238,0.25)] transition-colors hover:bg-spark hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark"
              >
                Winners
              </button>
            )}

            {confirming ? (
              <div className="flex items-center gap-1.5" role="alert">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: confirming });
                    setConfirming(null);
                  }}
                  className="h-7 rounded border border-spark/80 bg-spark/20 px-2.5 font-stretch-condensed text-[11px] font-semibold uppercase tracking-[0.12em] text-spark transition-colors hover:bg-spark hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spark"
                >
                  {confirming === "reset" ? "Confirm Reset" : "Confirm Demo"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(null)}
                  className={HEADER_BTN}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirming("demo")}
                  className={HEADER_BTN}
                >
                  Demo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming("reset")}
                  className={HEADER_BTN}
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        </header>

        <div
          role="region"
          aria-label="Tournament bracket"
          tabIndex={0}
          className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-spark"
        >
          <Bracket
            state={state}
            resolved={resolved}
            dispatch={dispatch}
            className="h-full min-w-[1180px]"
          />
        </div>
      </main>

      {showWinners && champion !== null && (
        <WinnersOverlay
          state={state}
          resolved={resolved}
          onClose={() => setShowWinners(false)}
        />
      )}
    </div>
  );
}
