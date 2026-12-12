import { forwardRef, useId, useImperativeHandle, useRef } from "react";

export type TideHandle = {
  setLevel: (swell: number, drift: number, driftEnabled: boolean) => void;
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
  { resting: boolean; phaseLabel: string; caption: string }
>(function TidePool({ resting, phaseLabel, caption }, ref) {
  const clipId = `tide-${useId().replace(/:/g, "")}`;
  const back = useRef<SVGPathElement>(null);
  const mid = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);
  const ring = useRef<SVGCircleElement>(null);

  useImperativeHandle(ref, () => ({
    setLevel(swell: number, drift: number, driftEnabled: boolean) {
      const shift = driftEnabled ? drift : 0;
      const amount = Math.min(1, Math.max(0, swell));
      back.current?.setAttribute("d", wavePath(Math.max(0.05, amount - 0.14), shift * 0.72 + 0.4, 7, 1.15));
      mid.current?.setAttribute("d", wavePath(Math.max(0.08, amount - 0.05), shift * 0.9 + 1.1, 9, 1));
      front.current?.setAttribute("d", wavePath(amount, shift, 6, 1.35));
      if (ring.current) {
        ring.current.style.strokeDashoffset = String(RING * (1 - amount));
      }
    },
  }));

  return (
    <div className={resting ? "tide-stage tide-rest" : "tide-stage"}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="tide-svg" aria-hidden="true">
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
          <path ref={back} className="tide-back" d={wavePath(0.28, 0.4, 7, 1.15)} />
          <path ref={mid} className="tide-mid" d={wavePath(0.36, 1.1, 9, 1)} />
          <path
            ref={front}
            fill={`url(#${clipId}-water)`}
            d={wavePath(0.42, 0.2, 6, 1.35)}
          />
        </g>
      </svg>
      <p className="phase-readout" aria-live="polite" aria-atomic="true">
        {phaseLabel}
      </p>
      <p className="phase-caption">{caption}</p>
    </div>
  );
});
