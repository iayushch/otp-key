import { useId } from 'react'
import {
  BLADE_BOTTOM,
  BLADE_TOP,
  CRACKS,
  HEAD,
  LOCK,
  LOCK_CX,
  MECH_H,
  MECH_W,
  PIN_W,
  PLUG,
  SHACKLE_CLIP_Y,
  SHACKLE_D,
  SHACKLE_W,
  SHARDS,
  SHEAR_Y,
  SHOULDER_X,
  SLOT_COUNT,
  SLOT_H,
  SLOT_TOP,
  SPRING_TOP,
  TIP_X,
  WINDOW,
  bladePath,
  cx,
} from './layout'

const range = Array.from({ length: SLOT_COUNT }, (_, i) => i)
const BLANK = bladePath(Array(SLOT_COUNT).fill(0))

/** Rounded rectangle as a path (so it can be combined into even-odd shapes). */
export function rrect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`
}
const inset = (b: { x: number; y: number; w: number; h: number; r: number }, d: number) => rrect(b.x + d, b.y + d, b.w - 2 * d, b.h - 2 * d, Math.max(1, b.r - d))

export const BODY_D = inset(LOCK, 0)
export const WINDOW_D = inset(WINDOW, 0)
/** Gold body with the window cut out. */
export const FRAME_D = `${BODY_D} ${WINDOW_D}`

/** A four-point sparkle (engravings, the gem's glint). */
function sparkle(x: number, y: number, r: number) {
  const k = r * 0.16
  return `M${x} ${y - r} C${x + k} ${y - k} ${x + k} ${y - k} ${x + r} ${y} C${x + k} ${y + k} ${x + k} ${y + k} ${x} ${y + r} C${x - k} ${y + k} ${x - k} ${y + k} ${x - r} ${y} C${x - k} ${y - k} ${x - k} ${y - k} ${x} ${y - r}Z`
}

/** Centre + three lobes of the antique key head. */
const LOBES = [
  { x: HEAD.cx, y: HEAD.cy, r: HEAD.r },
  { x: HEAD.cx, y: HEAD.cy - HEAD.off, r: HEAD.lobe },
  { x: HEAD.cx + HEAD.off, y: HEAD.cy, r: HEAD.lobe },
  { x: HEAD.cx, y: HEAD.cy + HEAD.off, r: HEAD.lobe },
]

/**
 * The SVG scene: dotted guides and cutting beams, the golden key (four breakable pieces), and the treasure
 * padlock the boxes fuse into (back: window interior + plug; front: the gold body with the window cut out).
 * Everything that moves is driven by `Mech` in choreography.ts.
 */
export function Mechanism({ accent }: { accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `okey-${uid}-${n}`
  const url = (n: string) => `url(#${id(n)})`
  const use = (n: string) => `#${id(n)}`

  return (
    <svg aria-hidden className="sl-okey__svg" width={MECH_W} height={MECH_H} viewBox={`0 0 ${MECH_W} ${MECH_H}`} overflow="visible">
      <defs>
        <path id={id('blade')} data-part="blade" d={BLANK} />
        <path id={id('cut-faces')} data-part="cut-faces" d="" />

        {/* ---- golds ---- */}
        <linearGradient id={id('key-gold')} x1="0" y1={BLADE_TOP} x2="0" y2={BLADE_BOTTOM} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF6D8" />
          <stop offset="0.12" stopColor="#F9DB8A" />
          <stop offset="0.38" stopColor="#E2AE3E" />
          <stop offset="0.62" stopColor="#B9821F" />
          <stop offset="0.8" stopColor="#E8BF5E" />
          <stop offset="1" stopColor="#8E5F0C" />
        </linearGradient>
        <linearGradient id={id('bevel')} x1="0" y1={BLADE_TOP} x2="0" y2={BLADE_BOTTOM} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFDF2" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#FFF4D0" stopOpacity="0.25" />
          <stop offset="0.6" stopColor="#5A3700" stopOpacity="0.15" />
          <stop offset="1" stopColor="#4A2D00" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={id('polish')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF7DC" />
          <stop offset="0.28" stopColor="#F3C960" />
          <stop offset="0.55" stopColor="#B47A12" />
          <stop offset="0.8" stopColor="#F0C35A" />
          <stop offset="1" stopColor="#7C5208" />
        </linearGradient>
        <linearGradient id={id('polish-h')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A5A0A" />
          <stop offset="0.3" stopColor="#FFEFC0" />
          <stop offset="0.55" stopColor="#E0AA3C" />
          <stop offset="1" stopColor="#7C5208" />
        </linearGradient>
        <radialGradient id={id('head')} cx={HEAD.cx - 9} cy={HEAD.cy - 12} r="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF8E0" />
          <stop offset="0.3" stopColor="#F6D27A" />
          <stop offset="0.65" stopColor="#C98F24" />
          <stop offset="1" stopColor="#8A5A0A" />
        </radialGradient>
        <radialGradient id={id('rivet')} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFF8E0" />
          <stop offset="0.4" stopColor="#F2C45C" />
          <stop offset="1" stopColor="#7C5208" />
        </radialGradient>
        <radialGradient id={id('gem')} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#FFF9E6" />
          <stop offset="0.25" stopColor="#FFD97A" />
          <stop offset="0.6" stopColor="#F29A1E" />
          <stop offset="1" stopColor="#9A4A00" />
        </radialGradient>
        <linearGradient id={id('body')} x1="0" y1={LOCK.y} x2="0" y2={LOCK.y + LOCK.h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE9AC" />
          <stop offset="0.07" stopColor="#F4CC6C" />
          <stop offset="0.32" stopColor="#DDA53B" />
          <stop offset="0.58" stopColor="#B27B19" />
          <stop offset="0.8" stopColor="#D49E36" />
          <stop offset="1" stopColor="#6E4806" />
        </linearGradient>
        <linearGradient id={id('body-edge')} x1="0" y1={LOCK.y} x2="0" y2={LOCK.y + LOCK.h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFBEA" stopOpacity="1" />
          <stop offset="0.3" stopColor="#FFE9A8" stopOpacity="0.35" />
          <stop offset="0.7" stopColor="#5A3700" stopOpacity="0.2" />
          <stop offset="1" stopColor="#3F2600" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={id('lip')} x1="0" y1={WINDOW.y} x2="0" y2={WINDOW.y + WINDOW.h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3A2300" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#7A5210" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFF1C8" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={id('shackle')} x1="40" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A06C16" />
          <stop offset="0.22" stopColor="#F7D88C" />
          <stop offset="0.5" stopColor="#C38B26" />
          <stop offset="0.76" stopColor="#FFE9AE" />
          <stop offset="1" stopColor="#8A5A0C" />
        </linearGradient>

        {/* ---- steels for the mechanism ---- */}
        <linearGradient id={id('chrome')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5E6672" />
          <stop offset="0.32" stopColor="#F6F8FB" />
          <stop offset="0.58" stopColor="#B7BEC8" />
          <stop offset="1" stopColor="#4F5661" />
        </linearGradient>
        <linearGradient id={id('gunmetal')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2C3138" />
          <stop offset="0.34" stopColor="#A9B1BC" />
          <stop offset="0.6" stopColor="#636B76" />
          <stop offset="1" stopColor="#262A30" />
        </linearGradient>
        <linearGradient id={id('interior')} x1="0" y1={WINDOW.y} x2="0" y2={WINDOW.y + WINDOW.h} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1A150D" />
          <stop offset="0.5" stopColor="#0F0C08" />
          <stop offset="1" stopColor="#17120B" />
        </linearGradient>
        <linearGradient id={id('plug')} x1="0" y1={PLUG.top} x2="0" y2={PLUG.bottom} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3B3122" />
          <stop offset="0.22" stopColor="#6B5A3C" />
          <stop offset="0.5" stopColor="#3A3021" />
          <stop offset="1" stopColor="#1C1710" />
        </linearGradient>
        <radialGradient id={id('treasure')} cx={LOCK_CX} cy={PLUG.top - 6} r="170" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F0FDF4" stopOpacity="1" />
          <stop offset="0.25" stopColor="#86EFAC" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#22C55E" stopOpacity="0.4" />
          <stop offset="1" stopColor="#22C55E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('ray')} cx={LOCK_CX} cy={150} r="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCFCE7" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#4ADE80" stopOpacity="0.32" />
          <stop offset="1" stopColor="#22C55E" stopOpacity="0" />
        </radialGradient>

        {/* ---- light ---- */}
        <linearGradient id={id('beam')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="0.2" />
          <stop offset="0.7" stopColor={accent} />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id={id('glint')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFFDF0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        {/* brushed metal: horizontal streaks of light */}
        <filter id={id('brushed')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.035" numOctaves="2" seed="4" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.85  0 0 0 1.5 -0.62" />
        </filter>

        <clipPath id={id('blade-clip')}>
          <use href={use('blade')} />
        </clipPath>
        <clipPath id={id('body-clip')}>
          <path d={FRAME_D} fillRule="evenodd" clipRule="evenodd" />
        </clipPath>
        <clipPath id={id('window-clip')}>
          <path d={WINDOW_D} />
        </clipPath>
        <clipPath id={id('above-body')}>
          <rect x={-60} y={-120} width={460} height={SHACKLE_CLIP_Y + 120} />
        </clipPath>
        {SHARDS.map((s) => (
          <clipPath key={s.id} id={id(`shard-${s.id}`)}>
            <polygon points={s.clip} />
          </clipPath>
        ))}
      </defs>

      <path data-part="body-glow" d={BODY_D} fill="#22C55E" filter={url('glow')} opacity={0} />
      <path data-part="body-glow-err" d={BODY_D} fill="#EF4444" filter={url('glow')} opacity={0} />

      {/* dotted guides: which box cuts which notch */}
      {range.map((i) => (
        <line key={i} data-part="guide" className="sl-okey__guide" x1={cx(i)} x2={cx(i)} y1={SLOT_TOP + SLOT_H + 6} y2={BLADE_TOP - 6} strokeDasharray="1.5 5" strokeLinecap="round" />
      ))}

      {/* cutting beams */}
      {range.map((i) => (
        <g key={i} data-part="beam" opacity={0}>
          <rect x={cx(i) - 3} y={62} width={6} height={BLADE_TOP + 8 - 62} rx={3} fill={url('beam')} filter={url('soft')} />
          <rect x={cx(i) - 0.9} y={62} width={1.8} height={BLADE_TOP + 8 - 62} rx={0.9} fill="#FFFFFF" />
        </g>
      ))}

      {/* ================= lock: back (behind the key) ================= */}
      <g data-part="lock-back" opacity={0}>
        <path d={BODY_D} fill="rgba(0,0,0,0.55)" filter={url('soft')} transform="translate(0 9)" />
        <path d={BODY_D} fill="rgba(0,0,0,0.25)" filter={url('glow')} transform="translate(0 22)" />
        <path d={WINDOW_D} fill={url('interior')} />
        <g clipPath={url('window-clip')}>
          {/* spring retainer */}
          <rect x={WINDOW.x} y={SPRING_TOP - 5} width={WINDOW.w} height={5} fill={url('gunmetal')} opacity={0.55} />
          {/* pin chambers */}
          {range.map((i) => (
            <g key={i}>
              <rect x={cx(i) - 9} y={SPRING_TOP - 1} width={18} height={PLUG.top - SPRING_TOP + 5} rx={4} fill="#221C12" />
              <rect x={cx(i) - 9} y={SPRING_TOP - 1} width={1.2} height={PLUG.top - SPRING_TOP + 5} fill="rgba(255,214,140,0.16)" />
              <rect x={cx(i) + 7.8} y={SPRING_TOP - 1} width={1.2} height={PLUG.top - SPRING_TOP + 5} fill="rgba(0,0,0,0.5)" />
            </g>
          ))}
          {/* the plug the key turns in */}
          <rect x={WINDOW.x} y={PLUG.top} width={WINDOW.w + 20} height={PLUG.bottom - PLUG.top} fill={url('plug')} />
          <rect x={WINDOW.x} y={PLUG.top + 2} width={WINDOW.w + 20} height={1} fill="rgba(255,224,160,0.3)" />
          <rect x={WINDOW.x} y={PLUG.bottom - 2} width={WINDOW.w + 20} height={1} fill="rgba(0,0,0,0.6)" />
          {range.map((i) => (
            <rect key={i} x={cx(i) - 8} y={PLUG.top} width={16} height={BLADE_TOP - PLUG.top + 1} fill="#161209" />
          ))}
          <rect data-part="treasure-light" x={WINDOW.x} y={WINDOW.y} width={WINDOW.w} height={WINDOW.h} fill={url('treasure')} opacity={0} />
        </g>
      </g>

      {/* ================= shackle (polished gold tube) ================= */}
      <g clipPath={url('above-body')}>
        <g data-part="shackle" opacity={0}>
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={SHACKLE_W + 3} strokeLinecap="round" transform="translate(1 5)" filter={url('soft')} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke="#6E4706" strokeWidth={SHACKLE_W} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke={url('shackle')} strokeWidth={SHACKLE_W - 3} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke="rgba(110,68,4,0.55)" strokeWidth={5} strokeLinecap="round" transform="translate(3.5 2.5)" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke="#FFF1C6" strokeWidth={5} strokeLinecap="round" transform="translate(-3.5 -2.5)" opacity={0.85} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
          <path data-part="shackle-path" d={SHACKLE_D} fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" transform="translate(-4.5 -3.5)" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
        </g>
      </g>

      {/* ================= the golden key ================= */}
      <g data-part="key">
        <g data-part="key-nudge">
          <g data-part="plug">
            {SHARDS.map((s) => (
              <g key={s.id} data-shard={s.id}>
                <g clipPath={url(`shard-${s.id}`)}>
                  <use href={use('blade')} fill="rgba(0,0,0,0.4)" transform="translate(0 3)" filter={url('soft')} />
                  <use href={use('blade')} fill={url('key-gold')} />
                  <g clipPath={url('blade-clip')}>
                    <rect x={TIP_X} y={BLADE_TOP} width={SHOULDER_X - TIP_X} height={BLADE_BOTTOM - BLADE_TOP} filter={url('brushed')} opacity={0.32} />
                    {/* two milled grooves */}
                    <rect x={TIP_X + 16} y={BLADE_TOP + 23} width={SHOULDER_X - TIP_X - 24} height={3.4} rx={1.7} fill="rgba(96,58,0,0.55)" />
                    <rect x={TIP_X + 16} y={BLADE_TOP + 26.4} width={SHOULDER_X - TIP_X - 24} height={1} fill="rgba(255,244,210,0.8)" />
                    <rect x={TIP_X + 22} y={BLADE_TOP + 29.5} width={SHOULDER_X - TIP_X - 34} height={2.2} rx={1.1} fill="rgba(96,58,0,0.4)" />
                    <rect x={TIP_X + 22} y={BLADE_TOP + 31.7} width={SHOULDER_X - TIP_X - 34} height={0.8} fill="rgba(255,244,210,0.6)" />
                    {/* bevel on every edge, including the cuts */}
                    <use href={use('blade')} fill="none" stroke={url('bevel')} strokeWidth={3.2} />
                    {/* freshly cut faces shine brighter */}
                    <use href={use('cut-faces')} fill="none" stroke="#FFFBEA" strokeWidth={2.2} strokeLinecap="round" opacity={0.95} />
                  </g>
                  <use href={use('blade')} fill="none" stroke="rgba(92,56,0,0.55)" strokeWidth={0.7} />
                  {s.id === 'bow' && <KeyHead url={url} />}
                </g>
              </g>
            ))}
            <g clipPath={url('blade-clip')}>
              <rect data-part="glint" x={-80} y={BLADE_TOP - 4} width={64} height={BLADE_BOTTOM - BLADE_TOP + 8} fill={url('glint')} opacity={0} transform="skewX(-20)" />
              <rect data-part="turn-shade" x={TIP_X} y={BLADE_TOP} width={SHOULDER_X - TIP_X} height={BLADE_BOTTOM - BLADE_TOP} fill="#1A0F00" opacity={0} />
            </g>
            {/* key pins ride on the blade and turn with it */}
            <g data-part="pins" style={{ opacity: 0 }}>
              {range.map((i) => (
                <path key={i} data-part="keypin" fill={url('chrome')} stroke="rgba(30,34,42,0.6)" strokeWidth={0.6} d="" />
              ))}
            </g>
            {CRACKS.map((d, i) => (
              <path key={i} data-part="crack" d={d} fill="none" stroke="#FFF4E5" strokeWidth={1.6} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} opacity={0} />
            ))}
          </g>
        </g>
      </g>

      {/* springs + driver pins stay above the shear line */}
      <g data-part="pins" style={{ opacity: 0 }}>
        {range.map((i) => (
          <g key={i} data-part="stack">
            <path data-part="spring-shadow" d="" fill="none" stroke="#14110B" strokeWidth={2.8} strokeLinejoin="round" strokeLinecap="round" />
            <path data-part="spring" d="" fill="none" stroke="#D9DEE5" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
            <rect data-part="driver" x={cx(i) - PIN_W / 2} y={120} width={PIN_W} height={20} rx={2.6} fill={url('gunmetal')} stroke="rgba(0,0,0,0.55)" strokeWidth={0.6} />
          </g>
        ))}
      </g>
      <rect data-part="shear" x={WINDOW.x + 2} y={SHEAR_Y - 1} width={WINDOW.w - 4} height={2} rx={1} opacity={0} style={{ fill: '#F6C453' }} />

      {/* ================= lock: front (the gold body around the window) ================= */}
      <g data-part="lock-front" opacity={0}>
        <path d={FRAME_D} fillRule="evenodd" fill={url('body')} />
        <g clipPath={url('body-clip')}>
          <rect x={LOCK.x} y={LOCK.y} width={LOCK.w} height={LOCK.h} filter={url('brushed')} opacity={0.4} />
          {/* raised rim: edge bevel, milgrain beads, inner step */}
          <path d={inset(LOCK, 1)} fill="none" stroke={url('body-edge')} strokeWidth={2.2} />
          <path d={inset(LOCK, 6.5)} fill="none" stroke="#6B4405" strokeWidth={2.8} strokeLinecap="round" strokeDasharray="0 7.4" transform="translate(0.5 0.8)" opacity={0.8} />
          <path d={inset(LOCK, 6.5)} fill="none" stroke="#FFF0C2" strokeWidth={2.4} strokeLinecap="round" strokeDasharray="0 7.4" />
          <path d={inset(LOCK, 11)} fill="none" stroke="rgba(80,48,0,0.45)" strokeWidth={1} />
          <path d={inset(LOCK, 12)} fill="none" stroke="rgba(255,240,196,0.55)" strokeWidth={0.8} />
          {/* beads around the window */}
          <path d={rrect(WINDOW.x - 5.5, WINDOW.y - 5.5, WINDOW.w + 11, WINDOW.h + 11, WINDOW.r + 5.5)} fill="none" stroke="#6B4405" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="0 6.2" transform="translate(0.4 0.7)" opacity={0.75} />
          <path d={rrect(WINDOW.x - 5.5, WINDOW.y - 5.5, WINDOW.w + 11, WINDOW.h + 11, WINDOW.r + 5.5)} fill="none" stroke="#FFF2C9" strokeWidth={1.9} strokeLinecap="round" strokeDasharray="0 6.2" />
          {/* body sheen (swept when the lock forms) */}
          <rect data-part="body-sheen" x={-140} y={LOCK.y - 20} width={70} height={LOCK.h + 40} fill={url('glint')} opacity={0} transform="skewX(-22)" />
        </g>
        {/* recessed window lip */}
        <path d={WINDOW_D} fill="none" stroke={url('lip')} strokeWidth={3.2} />
        <path d={rrect(WINDOW.x + 1.8, WINDOW.y + 1.8, WINDOW.w - 3.6, WINDOW.h - 3.6, WINDOW.r - 1.8)} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={1.6} />

        {/* collars where the shackle enters */}
        {[42, 238].map((x) => (
          <g key={x}>
            <rect x={x - 16} y={LOCK.y - 5} width={32} height={10} rx={5} fill="rgba(0,0,0,0.35)" filter={url('soft')} transform="translate(0 2)" />
            <rect x={x - 16} y={LOCK.y - 6} width={32} height={10} rx={5} fill={url('polish-h')} />
            <rect x={x - 13} y={LOCK.y - 5} width={26} height={1.6} rx={0.8} fill="rgba(255,250,230,0.9)" />
          </g>
        ))}

        {/* rivets + engraving in the bottom band */}
        {[LOCK.x + 22, LOCK.x + LOCK.w - 22].map((x) => (
          <g key={x}>
            <circle cx={x} cy={LOCK.y + LOCK.h - 16} r={5.2} fill="rgba(70,42,0,0.55)" transform="translate(0.4 0.9)" />
            <circle cx={x} cy={LOCK.y + LOCK.h - 16} r={4.6} fill={url('rivet')} />
            <circle cx={x - 1.4} cy={LOCK.y + LOCK.h - 17.6} r={1.4} fill="#FFFBEB" />
          </g>
        ))}
        <g style={{ fontFamily: 'var(--font-display)' }} fontSize={11.5} fontWeight={700} letterSpacing={4.2} textAnchor="middle">
          <text x={LOCK_CX + 2.1} y={LOCK.y + LOCK.h - 11.3} fill="rgba(255,240,196,0.6)">STARLOOM</text>
          <text x={LOCK_CX + 2.1} y={LOCK.y + LOCK.h - 12.2} fill="rgba(74,44,0,0.72)">STARLOOM</text>
        </g>
        {[LOCK_CX - 58, LOCK_CX + 58].map((x) => (
          <g key={x}>
            <path d={sparkle(x, LOCK.y + LOCK.h - 16 + 0.7, 4.4)} fill="rgba(255,240,196,0.6)" />
            <path d={sparkle(x, LOCK.y + LOCK.h - 16, 4.4)} fill="rgba(74,44,0,0.72)" />
          </g>
        ))}
      </g>
    </svg>
  )
}

/** The antique key head: shoulder stop, collar rings and a three-lobed bow with filigree holes and an amber gem. */
function KeyHead({ url }: { url: (n: string) => string }) {
  const { cx: hx, cy: hy } = HEAD
  return (
    <g>
      {/* shaft + collar */}
      <rect x={SHOULDER_X - 4} y={hy - 9} width={22} height={18} rx={3} fill="rgba(0,0,0,0.35)" filter={url('soft')} transform="translate(0 3)" />
      <rect x={SHOULDER_X - 4} y={hy - 8} width={20} height={16} rx={2} fill={url('polish')} />
      <rect x={SHOULDER_X - 3} y={BLADE_TOP - 7} width={9} height={BLADE_BOTTOM - BLADE_TOP + 11} rx={3} fill={url('polish')} stroke="rgba(92,56,0,0.6)" strokeWidth={0.6} />
      <rect x={SHOULDER_X - 1.6} y={BLADE_TOP - 5.6} width={1.4} height={BLADE_BOTTOM - BLADE_TOP + 8} rx={0.7} fill="rgba(255,250,230,0.85)" />
      {[0, 5.5].map((dx) => (
        <g key={dx}>
          <rect x={SHOULDER_X + 8 + dx} y={hy - 12 + dx * 0.4} width={4} height={24 - dx * 0.8} rx={2} fill={url('polish')} stroke="rgba(92,56,0,0.55)" strokeWidth={0.5} />
          <rect x={SHOULDER_X + 8.8 + dx} y={hy - 11 + dx * 0.4} width={1} height={22 - dx * 0.8} rx={0.5} fill="rgba(255,250,230,0.8)" />
        </g>
      ))}

      {/* the bow: shadow, dark outline, light rim, gold face (circles share one gradient so the union is seamless) */}
      {LOBES.map((l, k) => (
        <circle key={`s${k}`} cx={l.x} cy={l.y + 3.5} r={l.r + 0.5} fill="rgba(0,0,0,0.45)" filter={url('soft')} />
      ))}
      {LOBES.map((l, k) => (
        <circle key={`o${k}`} cx={l.x} cy={l.y} r={l.r + 1} fill="#6E4706" />
      ))}
      {LOBES.map((l, k) => (
        <circle key={`h${k}`} cx={l.x - 0.6} cy={l.y - 0.8} r={l.r + 0.2} fill="#FFF3CC" />
      ))}
      {LOBES.map((l, k) => (
        <circle key={`f${k}`} cx={l.x} cy={l.y} r={l.r - 0.7} fill={url('head')} />
      ))}
      {/* filigree holes in the three lobes */}
      {LOBES.slice(1).map((l, k) => {
        const hxo = l.x + (l.x - hx) * 0.18
        const hyo = l.y + (l.y - hy) * 0.18
        return (
          <g key={`hole${k}`}>
            <circle cx={hxo} cy={hyo} r={4.6} fill="#FFF0C2" transform="translate(0.5 0.8)" />
            <circle cx={hxo} cy={hyo} r={4.6} fill="#2A1A02" />
            <circle cx={hxo - 0.6} cy={hyo - 0.8} r={3.4} fill="#120B00" />
          </g>
        )
      })}
      {/* engraved ring + amber gem */}
      <circle cx={hx} cy={hy} r={10.2} fill="none" stroke="rgba(255,244,210,0.8)" strokeWidth={0.9} transform="translate(0.4 0.6)" />
      <circle cx={hx} cy={hy} r={10.2} fill="none" stroke="rgba(92,56,0,0.6)" strokeWidth={1} />
      <circle cx={hx} cy={hy} r={7.6} fill="#5C3500" />
      <circle cx={hx} cy={hy} r={6.8} fill={url('gem')} />
      <path d={`M${hx} ${hy - 6.8} L${hx + 2.4} ${hy - 1.2} L${hx + 6.8} ${hy} L${hx + 2.4} ${hy + 1.2} L${hx} ${hy + 6.8} L${hx - 2.4} ${hy + 1.2} L${hx - 6.8} ${hy} L${hx - 2.4} ${hy - 1.2}Z`} fill="none" stroke="rgba(255,250,230,0.45)" strokeWidth={0.5} />
      <path d={sparkle(hx - 2.2, hy - 2.4, 3.2)} fill="#FFFFFF" opacity={0.95} />
    </g>
  )
}
