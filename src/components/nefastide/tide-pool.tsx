import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from "react";

export type TideHandle = {
  setLevel: (swell: number, drift: number, driftEnabled: boolean) => void;
  setSettle: (progress: number | null) => void;
};

const WIDTH = 240;
const HEIGHT = 240;
const RING_R = 112;
const RING = 2 * Math.PI * RING_R;

function wavePath(level: number, drift: number, amplitude: number, waves: number) {
  const base = HEIGHT - 28 - level * 150;
  const steps = 8;
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * WIDTH;
    const y = base + Math.sin((i / steps) * Math.PI * 2 * waves + drift) * amplitude;
    if (i === 0) {
      d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      continue;
    }
    const prevX = ((i - 1) / steps) * WIDTH;
    const midX = (prevX + x) / 2;
    const prevAngle = ((i - 1) / steps) * Math.PI * 2 * waves + drift;
    const angle = (i / steps) * Math.PI * 2 * waves + drift;
    const prevY = base + Math.sin(prevAngle) * amplitude;
    const crest = (prevY + y) / 2 - Math.cos((prevAngle + angle) / 2) * amplitude * 0.35;
    d += ` Q ${midX.toFixed(1)} ${crest.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`;
}

export const TidePool = forwardRef<
  TideHandle,
  { resting: boolean; phaseLabel: string; caption: string; compact?: boolean; reduced?: boolean }
>(function TidePool({ resting, phaseLabel, caption, compact = false, reduced = false }, ref) {
  const clipId = `tide-${useId().replace(/:/g, "")}`;
  const back = useRef<SVGPathElement>(null);
  const offset = useRef<SVGPathElement>(null);
  const mid = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const reducedNow = useRef(reduced);
  reducedNow.current = reduced;
  const target = useRef({ swell: 0.42, driftEnabled: false });
  const shown = useRef(0.42);
  const drift = useRef(0.2);
  const settle = useRef<number | null>(null);
  const last = useRef(0);

  useImperativeHandle(ref, () => ({
    setLevel(swell: number, _drift: number, driftEnabled: boolean) {
      target.current.swell = Math.min(1, Math.max(0, swell));
      target.current.driftEnabled = driftEnabled;
      if (!reducedNow.current || !bar.current) return;
      shown.current = target.current.swell;
      const amount = settle.current == null ? shown.current : settle.current;
      bar.current.style.width = `${Math.round(amount * 100)}%`;
    },
    setSettle(progress: number | null) {
      if (progress == null || !Number.isFinite(progress)) {
        settle.current = null;
      } else {
        settle.current = Math.min(1, Math.max(0, progress));
      }
      if (!reducedNow.current || !bar.current) return;
      const amount = settle.current == null ? shown.current : settle.current;
      bar.current.style.width = `${Math.round(amount * 100)}%`;
    },
  }));

  useEffect(() => {
    let frame = 0;
    const draw = (now: number) => {
      if (reducedNow.current) {
        shown.current = target.current.swell;
        if (bar.current) {
          const amount = settle.current == null ? shown.current : settle.current;
          bar.current.style.width = `${Math.round(amount * 100)}%`;
        }
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(draw);
      const dt = last.current ? Math.min(0.05, (now - last.current) / 1000) : 0.016;
      last.current = now;
      const goal = target.current.swell;
      const before = shown.current;
      const driftOn = target.current.driftEnabled;
      if (!driftOn && settle.current == null && Math.abs(before - goal) < 0.0005) return;
      if (driftOn) {
        const blend = 1 - Math.exp(-dt / 0.18);
        shown.current += (goal - shown.current) * blend;
        drift.current += dt * 0.55;
      } else {
        shown.current = goal;
      }
      const amount = shown.current;
      const shift = driftOn ? drift.current : 0;
      if (!reducedNow.current && (driftOn || Math.abs(before - goal) >= 0.0005)) {
        back.current?.setAttribute(
          "d",
          wavePath(Math.max(0.05, amount - 0.16), shift * 0.7 + 0.4, 7, 1.1),
        );
        offset.current?.setAttribute(
          "d",
          wavePath(Math.max(0.08, amount - 0.08), shift * 0.85 + 2.4, 8, 1.25),
        );
        mid.current?.setAttribute("d", wavePath(Math.max(0.1, amount - 0.02), shift + 1.15, 9, 1));
        front.current?.setAttribute("d", wavePath(amount, shift * 1.05, 6, 1.35));
      }
      if (ring.current) {
        const ringAmount = settle.current == null ? amount : settle.current;
        ring.current.style.strokeDashoffset = String(RING * (1 - ringAmount));
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  return (
    <div className={resting ? "tide-stage tide-rest" : "tide-stage"}>
      <div
        className={reduced ? "tide-fallback" : "tide-fallback tide-fallback-off"}
        aria-hidden="true"
      >
        <div ref={bar} className="tide-fallback-fill" />
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={reduced ? "tide-svg tide-svg-off" : "tide-svg"}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="120" cy="120" r="100" />
          </clipPath>
          <linearGradient id={`${clipId}-water`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-tide-foam)" />
            <stop offset="1" stopColor="var(--color-tide)" />
          </linearGradient>
        </defs>
        <circle className="tide-ring-track" cx="120" cy="120" r={RING_R} />
        <circle
          ref={ring}
          className="tide-ring"
          cx="120"
          cy="120"
          r={RING_R}
          strokeDasharray={RING}
          strokeDashoffset={RING * 0.62}
        />
        <g clipPath={`url(#${clipId})`}>
          <circle cx="120" cy="120" r="100" className="tide-well" />
          <path ref={back} className="tide-back" d={wavePath(0.26, 0.4, 7, 1.1)} />
          <path ref={offset} className="tide-offset" d={wavePath(0.32, 2.4, 8, 1.25)} />
          <path ref={mid} className="tide-mid" d={wavePath(0.36, 1.15, 9, 1)} />
          <path ref={front} fill={`url(#${clipId}-water)`} d={wavePath(0.42, 0.2, 6, 1.35)} />
        </g>
      </svg>
      <p className={compact ? "phase-readout phase-readout-compact" : "phase-readout"}>
        {phaseLabel}
      </p>
      <p className="phase-caption">{caption}</p>
    </div>
  );
});
