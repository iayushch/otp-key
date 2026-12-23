/**
 * Fixed geometry of the key mechanism, in px of the 340-wide mechanism box (card 380, 20 px side padding).
 *
 *   boxes      40×54 every 48 px (x 0…280), y 8…62
 *   blade      tip x −6 … x 306, y 168…202            (notch i sits right under box i)
 *   key head   shoulder stop x 304…312, collar 314…320, three-lobed head centred (334, 185)
 *   lock body  gold body −18…298 × 68…258 (r 32) with a glass window −4…284 × 84…226 (r 18):
 *              the six boxes fuse into that window
 *   inside     springs from y 112 → steel driver pins → shear line y 158 (top of the plug) → chrome key
 *              pins down to each notch floor; the plug band 158…212 holds the blade
 *   shackle    gold tube, legs x 42 / 238, arch top y −2
 */
export const MECH_W = 340
export const MECH_H = 268
export const SLOT_COUNT = 6
export const PITCH = 48
export const SLOT_W = 40
export const SLOT_H = 54
export const SLOT_TOP = 8
export const slotX = (i: number) => i * PITCH
export const cx = (i: number) => i * PITCH + SLOT_W / 2

/** The glass window the boxes fuse into (each box becomes one 48-wide chamber). */
export const BODY_TOP = 84
export const BODY_H = 142
export const bodyX = (i: number) => i * PITCH - 4
export const WINDOW = { x: -4, y: BODY_TOP, w: 288, h: BODY_H, r: 18 }
/** The gold body around it. */
export const LOCK = { x: -18, y: 68, w: 316, h: 190, r: 32 }
export const LOCK_CX = LOCK.x + LOCK.w / 2
export const LOCK_CY = LOCK.y + LOCK.h / 2

/**
 * The key sticks out to the right of the lock (its head), so at rest the lock body sits 30 px left of the card's
 * centre. When the lock forms, the whole mechanism settles: it scales about the lock's centre and shifts so the
 * lock is exactly centred (horizontally on the card, vertically between the subtitle and the status line), with
 * the key head still inside the card.
 */
export const FIT = { x: MECH_W / 2 - LOCK_CX, y: -12, scale: 0.83 }

/** Blade. */
export const BLADE_TOP = 168
export const BLADE_BOTTOM = 202
export const TIP_X = -6
export const SHOULDER_X = 306
/** Three-lobed key head. */
export const HEAD = { cx: 334, cy: 185, r: 14, lobe: 11, off: 14 }
/** The plug (blade + key pins) turns about the blade's centre line. */
export const PLUG_CY = (BLADE_TOP + BLADE_BOTTOM) / 2
export const PLUG = { top: 158, bottom: 212 }

/** Pins, springs and shear line. */
export const PIN_W = 11
export const DRIVER_LEN = 20
export const SPRING_TOP = 112
export const SHEAR_Y = PLUG.top
/** Seeded offsets of each split from the shear line while the lock is still closed. */
export const LOCKED_OFFSET = [-7, 6, -4, 8, -6, 5]

/** Shackle centre line (tube 22 px). Left leg is long: it stays in the body when the shackle opens. */
export const SHACKLE_D = 'M42 140 V60 A98 62 0 0 1 238 60 V84'
/** Anything of the shackle below this line is inside the lock body. */
export const SHACKLE_CLIP_Y = 78
export const SHACKLE_W = 22

/** Notch depth for a digit: 0 → 5 px, 9 → ~21 px of the 34 px blade. */
export const depthFor = (digit: number) => 5 + digit * 1.8
export const NOTCH_HALF_TOP = 13
export const NOTCH_HALF_FLOOR = 4

/** The key's outline for the current notch depths (0 = uncut). */
export function bladePath(depths: number[]) {
  const t = BLADE_TOP
  const b = BLADE_BOTTOM
  let d = `M${TIP_X} ${t + 15} Q${TIP_X + 1} ${t + 3} ${TIP_X + 11} ${t}`
  for (let i = 0; i < SLOT_COUNT; i++) {
    const c = cx(i)
    const dep = Math.max(0, depths[i] ?? 0)
    d += ` L${c - NOTCH_HALF_TOP} ${t} L${c - NOTCH_HALF_FLOOR} ${(t + dep).toFixed(2)} L${c + NOTCH_HALF_FLOOR} ${(t + dep).toFixed(2)} L${c + NOTCH_HALF_TOP} ${t}`
  }
  d += ` L${SHOULDER_X} ${t} L${SHOULDER_X} ${b} L${TIP_X + 12} ${b} Q${TIP_X + 1} ${b} ${TIP_X} ${b - 9} Z`
  return d
}

/**
 * The blade breaks into three shards along jagged lines through the lands between notches, plus the bow
 * piece that snaps off where the key leaves the lock. Clip polygons in mechanism coordinates.
 */
const T = BLADE_TOP - 12
const B = BLADE_BOTTOM + 12
const CRACK_A = [
  [92, T],
  [88, 176],
  [96, 188],
  [90, B],
]
const CRACK_B = [
  [188, T],
  [184, 175],
  [193, 187],
  [186, B],
]
/** Just outside the lock body, where the key leaves it. */
const CRACK_C = [
  [303, T],
  [299, 176],
  [304, 186],
  [300, B],
]
const pts = (list: number[][]) => list.map((p) => p.join(',')).join(' ')
const rev = (list: number[][]) => [...list].reverse()
export const SHARDS = [
  { id: 'a', clip: pts([[-30, T], ...CRACK_A, [-30, B]]) },
  { id: 'b', clip: pts([...CRACK_A, ...rev(CRACK_B)]) },
  { id: 'c', clip: pts([...CRACK_B, ...rev(CRACK_C)]) },
  { id: 'bow', clip: pts([...CRACK_C, [372, B + 14], [372, T - 14]]) },
] as const
export const CRACKS = [CRACK_A, CRACK_B, CRACK_C].map((c) => `M${c.map((p) => p.join(' ')).join(' L')}`)
