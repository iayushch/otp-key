import { useId } from 'react'

/** A scalloped "verified" seal: `n` round bumps on a circle of radius `r`. */
function rosette(r: number, n: number) {
  const pt = (k: number) => {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2
    return [Math.cos(a) * r, Math.sin(a) * r].map((v) => v.toFixed(2)).join(' ')
  }
  const bump = r * Math.sin(Math.PI / n) * 1.12
  let d = `M${pt(0)}`
  for (let k = 1; k <= n; k++) d += ` A${bump.toFixed(2)} ${bump.toFixed(2)} 0 0 1 ${pt(k)}`
  return d + 'Z'
}
const SEAL = rosette(38, 12)
const BACK = rosette(45, 12)
export const SEAL_DOTS = 12
/** Rendered size of the seal's 104-unit viewBox, in px (the seal itself is ~124 px across). */
export const SEAL_PX = 168
const TICK = 'M-19 1 L-6 14 L20 -13'
const WORD = 'Verified'

/**
 * What is left once the lock has broken: a green verified seal with a tick, and a "Verified" pill.
 * Hidden until `Mech.success` plays its entrance (spring + twist, back rosette, rings, dots, tick, pop, gloss,
 * the pill unfolding and its letters rising).
 */
export function Verified() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `okeyv-${uid}-${n}`
  const url = (n: string) => `url(#${id(n)})`

  return (
    <div data-part="verified" className="sl-okey__verified" aria-hidden>
      <div data-part="seal-wrap" className="sl-okey__seal">
        <span data-part="seal-ring" className="sl-okey__seal-ring" />
        <span data-part="seal-ring" className="sl-okey__seal-ring" />
        {Array.from({ length: SEAL_DOTS }, (_, k) => (
          <span key={k} data-part="seal-dot" className="sl-okey__seal-dot" />
        ))}
        <svg width={SEAL_PX} height={SEAL_PX} viewBox="-52 -52 104 104" overflow="visible">
          <defs>
            <radialGradient id={id('face')} cx="-12" cy="-16" r="62" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#86EFAC" />
              <stop offset="0.45" stopColor="#22C55E" />
              <stop offset="1" stopColor="#15803D" />
            </radialGradient>
            <linearGradient id={id('gloss')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <filter id={id('blur')} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <clipPath id={id('clip')}>
              <path d={SEAL} />
            </clipPath>
          </defs>
          <path data-part="seal-back" d={BACK} fill="#4ADE80" fillOpacity={0.28} stroke="#86EFAC" strokeOpacity={0.5} strokeWidth={1} />
          <g data-part="seal-front">
            <path d={SEAL} fill="#15803D" opacity={0.55} transform="translate(0 6)" filter={url('blur')} />
            <path d={SEAL} fill={url('face')} />
            <path d={SEAL} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={1.2} transform="scale(0.97)" />
            <circle r={27} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.2} />
            <ellipse cx={-6} cy={-21} rx={20} ry={8} fill="rgba(255,255,255,0.28)" />
            <g clipPath={url('clip')}>
              <rect data-part="seal-gloss" x={-90} y={-60} width={26} height={120} fill={url('gloss')} transform="skewX(-18)" />
            </g>
            <path d={TICK} fill="none" stroke="rgba(0,70,25,0.35)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 2)" data-part="seal-check" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
            <path data-part="seal-check" d={TICK} fill="none" stroke="#FFFFFF" strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          </g>
        </svg>
      </div>
      <div data-part="verified-pill" className="sl-okey__verified-pill">
        {WORD.split('').map((ch, k) => (
          <span key={k} data-part="verified-letter" className="inline-block">
            {ch}
          </span>
        ))}
      </div>
    </div>
  )
}
