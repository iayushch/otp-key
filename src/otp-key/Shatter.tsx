import { useId } from 'react'
import { createRandom } from './lib/random'
import { BODY_D, FRAME_D, WINDOW_D, rrect } from './Mechanism'
import { LOCK, LOCK_CX, MECH_H, MECH_W, SHACKLE_D, SHACKLE_W, WINDOW } from './layout'

/** How far the shackle has sprung open when the lock breaks (matches choreography). */
export const SHACKLE_LIFT = 32
/** Where the break starts (centre of the window). */
export const BREAK = { x: LOCK_CX, y: 150 }

/** Glowing cracks that run from the window out to the edges of the body. */
const CRACKS = [
  'M140 150 L118 132 L96 126 L70 104 L40 92 L8 78',
  'M140 150 L164 128 L190 120 L214 96 L246 86 L282 74',
  'M140 150 L112 166 L84 172 L52 196 L18 214 L-10 230',
  'M140 150 L170 170 L200 178 L232 204 L262 222 L290 242',
  'M140 150 L136 178 L142 204 L132 232 L138 256',
  'M140 150 L146 120 L138 96 L146 70',
  'M96 126 L92 100 L100 74',
  'M214 96 L222 72',
  'M84 172 L80 204 L92 238',
  'M200 178 L206 210 L196 248',
  'M52 196 L28 184 L-14 176',
  'M246 86 L262 106 L294 116',
]

/** The lock face is broken into a jittered grid of triangles (deterministic). */
function makeShards() {
  const cols = 5
  const rows = 4
  const r = createRandom(21)
  const pts: number[][][] = []
  for (let j = 0; j <= rows; j++) {
    pts[j] = []
    for (let i = 0; i <= cols; i++) {
      const edgeX = i === 0 || i === cols
      const edgeY = j === 0 || j === rows
      const x = LOCK.x + (LOCK.w * i) / cols + (edgeX ? 0 : r.range(-11, 11))
      const y = LOCK.y + (LOCK.h * j) / rows + (edgeY ? 0 : r.range(-9, 9))
      pts[j][i] = [x, y]
    }
  }
  const tris: number[][][] = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = pts[j][i]
      const b = pts[j][i + 1]
      const c = pts[j + 1][i + 1]
      const d = pts[j + 1][i]
      if ((i + j) % 2) tris.push([a, b, c], [a, c, d])
      else tris.push([a, b, d], [b, c, d])
    }
  return tris.map((t) => ({
    points: t.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '),
    cx: (t[0][0] + t[1][0] + t[2][0]) / 3,
    cy: (t[0][1] + t[1][1] + t[2][1]) / 3,
  }))
}
const SHARDS = makeShards()
/** Three pieces of the (open) shackle. */
const SHACKLE_PIECES = [
  { points: '-20,-80 92,-80 86,20 40,40 -20,40', cx: 46, cy: 10 },
  { points: '92,-80 192,-80 186,30 86,20', cx: 140, cy: -16 },
  { points: '192,-80 300,-80 300,40 186,30', cx: 236, cy: 10 },
]

/**
 * Drawn above the glass boxes: the green cracks, flash and shockwave of the break, and the shards the lock
 * turns into. All hidden until `Mech.success` breaks the lock.
 */
export function Shatter() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `okeyx-${uid}-${n}`
  const url = (n: string) => `url(#${id(n)})`

  return (
    <svg aria-hidden className="sl-okey__svg" width={MECH_W} height={MECH_H} viewBox={`0 0 ${MECH_W} ${MECH_H}`} overflow="visible">
      <defs>
        <linearGradient id={id('gold')} x1="0" y1={LOCK.y} x2="0" y2={LOCK.y + LOCK.h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE9AC" />
          <stop offset="0.07" stopColor="#F4CC6C" />
          <stop offset="0.32" stopColor="#DDA53B" />
          <stop offset="0.58" stopColor="#B27B19" />
          <stop offset="0.8" stopColor="#D49E36" />
          <stop offset="1" stopColor="#6E4806" />
        </linearGradient>
        <linearGradient id={id('tube')} x1="40" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A06C16" />
          <stop offset="0.22" stopColor="#F7D88C" />
          <stop offset="0.5" stopColor="#C38B26" />
          <stop offset="0.76" stopColor="#FFE9AE" />
          <stop offset="1" stopColor="#8A5A0C" />
        </linearGradient>
        <radialGradient id={id('flash')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="0.25" stopColor="#F0FDF4" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#4ADE80" stopOpacity="0.55" />
          <stop offset="1" stopColor="#22C55E" stopOpacity="0" />
        </radialGradient>
        <filter id={id('glow')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <clipPath id={id('body')}>
          <path d={BODY_D} />
        </clipPath>
        {/* what a shard looks like: the gold face with its window */}
        <g id={id('face')}>
          <path d={FRAME_D} fillRule="evenodd" fill={url('gold')} />
          <path d={rrect(LOCK.x + 6.5, LOCK.y + 6.5, LOCK.w - 13, LOCK.h - 13, LOCK.r - 6.5)} fill="none" stroke="#FFF0C2" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="0 7.4" />
          <path d={WINDOW_D} fill="#120E08" fillOpacity={0.94} />
          <path d={rrect(WINDOW.x + 8, WINDOW.y + 6, WINDOW.w * 0.35, 3, 1.5)} fill="rgba(255,255,255,0.18)" />
          <path d={WINDOW_D} fill="none" stroke="#FFF1C8" strokeOpacity={0.7} strokeWidth={2} />
        </g>
        <g id={id('shackle')}>
          <path d={SHACKLE_D} fill="none" stroke="#6E4706" strokeWidth={SHACKLE_W} strokeLinecap="round" />
          <path d={SHACKLE_D} fill="none" stroke={url('tube')} strokeWidth={SHACKLE_W - 3} strokeLinecap="round" />
          <path d={SHACKLE_D} fill="none" stroke="#FFF1C6" strokeWidth={5} strokeLinecap="round" transform="translate(-3.5 -2.5)" opacity={0.85} />
        </g>
        {SHACKLE_PIECES.map((p, k) => (
          <clipPath key={k} id={id(`sp${k}`)}>
            <polygon points={p.points} />
          </clipPath>
        ))}
        {SHARDS.map((s, k) => (
          <clipPath key={k} id={id(`s${k}`)}>
            <polygon points={s.points} />
          </clipPath>
        ))}
      </defs>

      {/* cracks of green light */}
      <g data-part="lock-cracks">
        {CRACKS.map((d, i) => (
          <g key={i}>
            <path data-part="lock-crack" d={d} fill="none" stroke="#22C55E" strokeWidth={i < 6 ? 6 : 4} strokeLinejoin="round" strokeLinecap="round" filter={url('glow')} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} opacity={0} />
            <path data-part="lock-crack" d={d} fill="none" stroke="#F0FDF4" strokeWidth={i < 6 ? 1.8 : 1.2} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} opacity={0} />
          </g>
        ))}
      </g>

      {/* the lock in pieces */}
      {SHARDS.map((s, k) => (
        <g key={k} data-part="lock-shard" data-cx={s.cx.toFixed(1)} data-cy={s.cy.toFixed(1)} opacity={0}>
          <g clipPath={url('body')}>
            <g clipPath={url(`s${k}`)}>
              <use href={`#${id('face')}`} />
            </g>
            <polygon points={s.points} fill="none" stroke="#FFF7DE" strokeOpacity={0.85} strokeWidth={1.1} strokeLinejoin="round" />
          </g>
        </g>
      ))}
      {SHACKLE_PIECES.map((p, k) => (
        <g key={`p${k}`} data-part="lock-shard" data-cx={p.cx} data-cy={p.cy - SHACKLE_LIFT} opacity={0}>
          <g transform={`translate(0 ${-SHACKLE_LIFT})`}>
            <g clipPath={url(`sp${k}`)}>
              <use href={`#${id('shackle')}`} />
            </g>
          </g>
        </g>
      ))}

      <circle data-part="flash" cx={BREAK.x} cy={BREAK.y} r={150} fill={url('flash')} opacity={0} />
      <g data-part="shockwave" opacity={0}>
        <circle cx={BREAK.x} cy={BREAK.y} r={60} fill="none" stroke="#4ADE80" strokeWidth={7} filter={url('glow')} />
        <circle cx={BREAK.x} cy={BREAK.y} r={60} fill="none" stroke="#F0FDF4" strokeWidth={1.6} />
      </g>
    </svg>
  )
}
