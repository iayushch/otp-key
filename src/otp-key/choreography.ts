/**
 * OTP Key choreography (GSAP). One `Mech` per mounted component owns the mechanism's model (notch depths,
 * pin positions) and draws it straight into the SVG, so every visual follows the real state frame by frame.
 *
 * Beat table (seconds from the event):
 *   cut(i)      0.00 beam drops from box i · 0.06 notch carved (0.18) + sparks + glow · key nudges
 *   fuse()      0.00 guides fade · boxes slide down and join into one glass window (0.5) · 0.26 the gold body
 *               forms round them · 0.30 shackle draws · 0.45 seam weld flash · 0.38 springs + pins drop onto
 *               the key · 0.62 a light sweeps the gold · 0.86 the pins test the fit
 *   success()   0.00 pins snap to the shear line L→R (0.07 apart) · 0.50 key turns · 0.62 shackle springs, green
 *               light builds inside · 0.78 green cracks race across the gold, the lock trembles · 1.20 BREAK:
 *               flash, shockwave, the lock flies apart in shards · 1.28 the key turns back flat, 1.50 slides out ·
 *               1.35 verified copy · 1.45 the verified seal springs up, tick draws, the "Verified" pill unfolds
 *   failure()   0.00 red shear line · 0.25 key jams ×3 · 0.90 the lock un-forms (pins lift, shackle undraws,
 *               gold dissolves, boxes rise back) · 1.50 digits drop out and each notch fills back in ·
 *               2.15 retry. Nothing breaks on a wrong code.
 */
import gsap from 'gsap'
import { createRandom } from './lib/random'
import { BREAK, SHACKLE_LIFT } from './Shatter'
import { SEAL_DOTS } from './Verified'
import {
  BLADE_TOP,
  BODY_H,
  BODY_TOP,
  DRIVER_LEN,
  FIT,
  HEAD,
  LOCKED_OFFSET,
  LOCK_CX,
  LOCK_CY,
  PIN_W,
  PLUG_CY,
  SHEAR_Y,
  SLOT_COUNT,
  SLOT_H,
  SLOT_TOP,
  SLOT_W,
  SPRING_TOP,
  bladePath,
  bodyX,
  cx,
  depthFor,
  NOTCH_HALF_FLOOR,
  NOTCH_HALF_TOP,
  slotX,
} from './layout'

const RED = '#EF4444'
/** The seal is born where the lock broke (BREAK, after FIT) and rises to its rest centre (verified group top 6 + 84). */
const SEAL_RISE = LOCK_CY + (BREAK.y - LOCK_CY) * FIT.scale + FIT.y - (6 + 84)
const HOT = ['#FFFFFF', '#FFE7A3', '#FFB547', '#FF8A3D']
const OK_SPARKS = ['#FFFFFF', '#F0FDF4', '#BBF7D0', '#4ADE80', '#22C55E']

const ENTRY_RADIUS = '14px 14px 14px 14px'
const WIN_R = 18
const bodyRadius = (i: number) => (i === 0 ? `${WIN_R}px 0px 0px ${WIN_R}px` : i === SLOT_COUNT - 1 ? `0px ${WIN_R}px ${WIN_R}px 0px` : '0px 0px 0px 0px')
/** Where pins wait before they drop (just above the key). */
const PIN_PARK = BLADE_TOP - 10

interface Spark {
  el: HTMLElement
  tween?: gsap.core.Tween
}

export interface MechOptions {
  particles: boolean
  reduce: boolean
}

/** A coil spring between two heights, drawn as a zig-zag. */
function springPath(c: number, y0: number, y1: number) {
  const coils = 6
  const h = (y1 - y0) / (coils * 2)
  let d = `M${c} ${y0}`
  for (let k = 0; k < coils * 2; k++) d += ` L${(c + (k % 2 ? 4.6 : -4.6)).toFixed(2)} ${(y0 + h * (k + 0.5)).toFixed(2)}`
  return d + ` L${c} ${y1}`
}

export class Mech {
  depths = Array(SLOT_COUNT).fill(0) as number[]
  /** Key-pin tip (y of its point) and key-pin length; split = tip − len. */
  tip = Array(SLOT_COUNT).fill(PIN_PARK) as number[]
  len = Array(SLOT_COUNT).fill(18) as number[]
  pinsOn = 0

  private root: HTMLElement
  private opts: MechOptions
  private sparks: Spark[] = []
  private sparkAt = 0
  private rnd = createRandom(7)
  private live = new Set<gsap.core.Animation>()

  constructor(root: HTMLElement, opts: MechOptions) {
    this.root = root
    this.opts = opts
    this.sparks = this.all('spark').map((el) => ({ el }))
  }

  setOptions(opts: MechOptions) {
    this.opts = opts
  }

  /* ------------------------------------------------------------------ helpers */
  private all<T extends Element = HTMLElement>(part: string) {
    return Array.from(this.root.querySelectorAll<T & Element>(`[data-part="${part}"]`)) as unknown as T[]
  }
  private one<T extends Element = HTMLElement>(part: string) {
    return this.root.querySelector(`[data-part="${part}"]`) as unknown as T
  }
  private track<A extends gsap.core.Animation>(a: A): A {
    this.live.add(a)
    a.eventCallback('onComplete', () => this.live.delete(a))
    return a
  }

  /** Kill every running mechanism animation (reset / unmount). */
  killAll() {
    this.live.forEach((a) => a.kill())
    this.live.clear()
    this.sparks.forEach((s) => s.tween?.kill())
  }

  /** Write the model into the SVG: blade outline, freshly cut faces, springs and pin stacks. */
  draw = () => {
    this.all<SVGPathElement>('blade').forEach((p) => p.setAttribute('d', bladePath(this.depths)))
    let faces = ''
    for (let i = 0; i < SLOT_COUNT; i++) {
      const dep = this.depths[i]
      if (dep < 0.6) continue
      const c = cx(i)
      const t = BLADE_TOP
      faces += `M${c - NOTCH_HALF_TOP + 0.8} ${t + 0.6} L${c - NOTCH_HALF_FLOOR} ${(t + dep).toFixed(2)} L${c + NOTCH_HALF_FLOOR} ${(t + dep).toFixed(2)} `
    }
    this.all<SVGPathElement>('cut-faces').forEach((p) => p.setAttribute('d', faces))

    const drivers = this.all<SVGRectElement>('driver')
    const springs = this.all<SVGPathElement>('spring')
    const springShadows = this.all<SVGPathElement>('spring-shadow')
    const keyPins = this.all<SVGPathElement>('keypin')
    for (let i = 0; i < SLOT_COUNT; i++) {
      const c = cx(i)
      const x0 = c - PIN_W / 2
      const x1 = c + PIN_W / 2
      const tip = this.tip[i]
      const split = Math.max(SPRING_TOP + DRIVER_LEN + 6, tip - this.len[i])
      const driverTop = split - 1.2 - DRIVER_LEN
      drivers[i]?.setAttribute('y', driverTop.toFixed(2))
      drivers[i]?.setAttribute('height', String(DRIVER_LEN))
      const sp = springPath(c, SPRING_TOP, driverTop)
      springs[i]?.setAttribute('d', sp)
      springShadows[i]?.setAttribute('d', sp)
      const kp = keyPins[i]
      if (kp) {
        const top = split + 1.2
        const shoulder = Math.max(top + 3, tip - 4.5)
        kp.setAttribute(
          'd',
          `M${x0} ${top + 2.5} Q${x0} ${top} ${x0 + 2.5} ${top} H${x1 - 2.5} Q${x1} ${top} ${x1} ${top + 2.5} V${shoulder} L${c + 2} ${tip - 0.6} Q${c} ${tip + 0.6} ${c - 2} ${tip - 0.6} L${x0} ${shoulder} Z`,
        )
      }
    }
    this.all('pins').forEach((g) => ((g as unknown as SVGGElement).style.opacity = String(this.pinsOn)))
  }

  /* ------------------------------------------------------------------ sparks */
  /** Ballistic sparks from (x, y) in mechanism px. `dir` is the mean angle (deg, 0 = right, −90 = up). */
  burst(x: number, y: number, o: { count: number; colors: string[]; dir: number; spread: number; speed: [number, number]; life?: number; gravity?: number; size?: number }) {
    if (!this.opts.particles || this.opts.reduce || !this.sparks.length) return
    const g = o.gravity ?? 900
    for (let k = 0; k < o.count; k++) {
      const s = this.sparks[this.sparkAt++ % this.sparks.length]
      s.tween?.kill()
      const ang = ((o.dir + this.rnd.range(-o.spread, o.spread)) * Math.PI) / 180
      const sp = this.rnd.range(o.speed[0], o.speed[1])
      const vx = Math.cos(ang) * sp
      const vy = Math.sin(ang) * sp
      const life = (o.life ?? 0.5) * this.rnd.range(0.7, 1.15)
      const len = (o.size ?? 9) * this.rnd.range(0.6, 1.3)
      s.el.style.setProperty('--c', this.rnd.pick(o.colors))
      s.el.style.width = `${len}px`
      const p = { t: 0 }
      s.tween = gsap.to(p, {
        t: 1,
        duration: life,
        ease: 'none',
        onUpdate: () => {
          const tt = p.t * life
          const px = x + vx * tt
          const py = y + vy * tt + 0.5 * g * tt * tt
          const rot = (Math.atan2(vy + g * tt, vx) * 180) / Math.PI
          gsap.set(s.el, { x: px - len / 2, y: py - 1, rotation: rot, opacity: 1 - p.t * p.t, scaleX: 1 - p.t * 0.5 })
        },
        onComplete: () => gsap.set(s.el, { opacity: 0 }),
      })
    }
  }

  /* ------------------------------------------------------------------ intro */
  /** A fresh blank glides in from the right edge of the card, and a light sweeps along it. */
  keyIn(from = 170, delay = 0) {
    const tl = gsap.timeline({ delay })
    tl.fromTo(this.one('key'), { x: from }, { x: 0, duration: 0.8, ease: 'expo.out', immediateRender: true }, 0)
    tl.add(this.glint(0.75), 0.42)
    return this.track(tl)
  }

  /** A light sweep along the blade. */
  glint(duration = 0.7) {
    const g = this.one<SVGRectElement>('glint')
    return this.track(gsap.fromTo(g, { attr: { x: -80 }, opacity: 1 }, { attr: { x: 380 }, duration, ease: 'power2.inOut', immediateRender: false }))
  }

  /* ------------------------------------------------------------------ cuts */
  /** Digit `digit` landed in box i: a beam drops, the notch is carved, sparks fly. */
  cut(i: number, digit: number, delay = 0) {
    const tl = gsap.timeline({ delay })
    const depth = depthFor(digit)
    const beam = this.all<SVGGElement>('beam')[i]
    const glow = this.all('cut-glow')[i]
    const slot = this.all('slot')[i]
    const c = cx(i)
    const fast = this.opts.reduce
    tl.fromTo(beam, { opacity: 1, scaleY: 0, svgOrigin: `${c} 62` }, { scaleY: 1, duration: fast ? 0.01 : 0.07, ease: 'power2.in', immediateRender: false }, 0)
    tl.to(beam, { opacity: 0, duration: 0.22, ease: 'power1.out' }, 0.09)
    tl.to(this.depths, { [i]: depth, duration: fast ? 0.01 : 0.18, ease: 'power2.out', onUpdate: this.draw }, 0.06)
    tl.fromTo(glow, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.08, ease: 'power2.out', immediateRender: false }, 0.06)
    tl.to(glow, { opacity: 0, scale: 1.5, duration: 0.42, ease: 'power2.out' }, 0.16)
    tl.fromTo(this.one('key-nudge'), { y: 0 }, { y: 1.6, duration: 0.05, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false }, 0.07)
    tl.fromTo(slot, { '--cut': 1 }, { '--cut': 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, 0.02)
    tl.call(() => {
      this.burst(c, BLADE_TOP + depth * 0.6, { count: 9, colors: HOT, dir: -90, spread: 70, speed: [140, 300], life: 0.5 })
      // a few slower flecks of gold falling past the blade
      this.burst(c, BLADE_TOP + depth, { count: 3, colors: ['#FFE7A3', '#F5C55A', '#FFFFFF'], dir: 90, spread: 40, speed: [30, 90], life: 0.55, size: 3, gravity: 700 })
    }, [], 0.07)
    return this.track(tl)
  }

  /** Backspace: the metal grows back. */
  uncut(i: number) {
    return this.track(gsap.to(this.depths, { [i]: 0, duration: 0.22, ease: 'power2.inOut', onUpdate: this.draw }))
  }

  /* ------------------------------------------------------------------ fuse + verifying */
  /** The six boxes slide down onto the key and join into the glass window of a gold padlock. */
  fuse() {
    const tl = gsap.timeline()
    const slots = this.all('slot')
    const boxes = this.all('digit-box')
    const back = this.one('lock-back')
    const front = this.one('lock-front')
    tl.to(this.all<SVGElement>('guide'), { opacity: 0, duration: 0.2 }, 0)
    slots.forEach((s, i) => {
      tl.to(
        s,
        { left: bodyX(i), top: BODY_TOP, width: SLOT_W + 8, height: BODY_H, borderRadius: bodyRadius(i), duration: 0.5, ease: 'power3.inOut' },
        Math.abs(i - 2.5) * -0.02 + 0.05,
      )
    })
    tl.to(this.root, { '--fuse': 1, duration: 0.4, ease: 'power2.inOut' }, 0.1)
    // the lock settles into the centre of the card as it forms
    tl.to(this.one('mech-fit'), { x: FIT.x, y: FIT.y, scale: FIT.scale, duration: 0.6, ease: 'power3.inOut' }, 0.05)
    tl.to(boxes, { x: 4, y: -13, scale: 0.72, duration: 0.45, ease: 'power3.inOut' }, 0.05)
    // the gold body forms round the boxes
    tl.fromTo([back, front], { opacity: 0, scale: 0.9, svgOrigin: `${LOCK_CX} ${LOCK_CY}` }, { opacity: 1, scale: 1, duration: 0.42, ease: 'back.out(1.5)', immediateRender: false }, 0.26)
    tl.fromTo(this.one('frame'), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out', immediateRender: false }, 0.34)
    tl.fromTo(this.all('seam'), { opacity: 0 }, { opacity: 0.95, duration: 0.08, stagger: 0.025, yoyo: true, repeat: 1, repeatDelay: 0.06, immediateRender: false }, 0.45)
    tl.fromTo(this.one('mech-bump'), { y: 0 }, { y: 2.5, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false }, 0.56)
    tl.fromTo(this.one('body-sheen'), { attr: { x: -140 }, opacity: 1 }, { attr: { x: 420 }, duration: 0.75, ease: 'power2.inOut', immediateRender: false }, 0.62)
    tl.set(this.one('shackle'), { opacity: 1 }, 0.28)
    tl.fromTo(this.all('shackle-path'), { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.45, ease: 'power2.inOut', immediateRender: false }, 0.3)
    // springs push the pins down onto the key; each comes to rest on its notch floor, splits out of line
    tl.call(() => {
      this.tip = this.tip.map(() => PIN_PARK)
      this.len = this.depths.map((dep, i) => BLADE_TOP + dep - (SHEAR_Y + LOCKED_OFFSET[i]))
      this.draw()
    }, [], 0.37)
    tl.to(this, { pinsOn: 1, duration: 0.12, onUpdate: this.draw }, 0.38)
    for (let i = 0; i < SLOT_COUNT; i++) {
      tl.to(this.tip, { [i]: BLADE_TOP + this.depths[i], duration: 0.36, ease: 'bounce.out', onUpdate: this.draw }, 0.4 + i * 0.035)
    }
    return this.track(tl)
  }

  /** While the server checks, the pins ride the key (the loader). */
  testing() {
    const tl = gsap.timeline({ repeat: -1 })
    for (let i = 0; i < SLOT_COUNT; i++) {
      const rest = BLADE_TOP + this.depths[i]
      tl.to(this.tip, { [i]: rest - 4, duration: 0.11, ease: 'power2.out', onUpdate: this.draw }, i * 0.06)
      tl.to(this.tip, { [i]: rest, duration: 0.14, ease: 'bounce.out', onUpdate: this.draw }, i * 0.06 + 0.11)
    }
    tl.to({}, { duration: 0.05 })
    return this.track(tl)
  }

  private seat(tl: gsap.core.Timeline, at = 0) {
    for (let i = 0; i < SLOT_COUNT; i++) tl.to(this.tip, { [i]: BLADE_TOP + this.depths[i], duration: 0.1, onUpdate: this.draw }, at)
  }

  /* ------------------------------------------------------------------ results */
  /** Right code: the pins line up, the key turns, the shackle springs — and the lock breaks apart in green. */
  success(onVerified: () => void) {
    const tl = gsap.timeline()
    const shear = this.one<SVGRectElement>('shear')
    const bow = this.root.querySelector('[data-shard="bow"]')
    const BRK = 1.2
    this.seat(tl)
    tl.fromTo(shear, { opacity: 0, fill: '#F6C453' }, { opacity: 1, duration: 0.2, immediateRender: false }, 0)
    for (let i = 0; i < SLOT_COUNT; i++) {
      const at = 0.06 + i * 0.07
      tl.to(this.len, { [i]: BLADE_TOP + this.depths[i] - SHEAR_Y, duration: 0.16, ease: 'back.out(2.2)', onUpdate: this.draw }, at)
      tl.call(() => this.burst(cx(i), SHEAR_Y, { count: 3, colors: ['#FFFFFF', '#BBF7D0'], dir: -90, spread: 80, speed: [60, 130], life: 0.3, size: 5, gravity: 300 }), [], at + 0.12)
    }
    // the key turns: seen side-on the plug narrows, the head goes edge-on and darkens
    tl.to(this.one('plug'), { scaleY: 0.58, svgOrigin: `160 ${PLUG_CY}`, duration: 0.3, ease: 'power2.inOut' }, 0.5)
    tl.to(bow, { scaleY: 0.62, svgOrigin: `${HEAD.cx} ${HEAD.cy}`, duration: 0.3, ease: 'power2.inOut' }, 0.5)
    tl.to(this.one('turn-shade'), { opacity: 0.3, duration: 0.3 }, 0.5)
    tl.to(shear, { fill: '#BBF7D0', duration: 0.3 }, 0.55)
    // the shackle springs and green light builds up inside
    tl.to(this.one('shackle'), { y: -SHACKLE_LIFT, duration: 0.5, ease: 'back.out(2.4)' }, 0.62)
    tl.fromTo(this.one('treasure-light'), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.in', immediateRender: false }, 0.62)
    tl.fromTo(this.one('body-glow'), { opacity: 0 }, { opacity: 0.7, duration: 0.55, ease: 'power2.in', immediateRender: false }, 0.65)
    tl.to(this.root, { '--ok': 1, duration: 0.5, ease: 'power2.out' }, 0.62)
    tl.call(() => this.burst(238, 56, { count: 8, colors: OK_SPARKS, dir: -80, spread: 45, speed: [140, 260], life: 0.5, gravity: 600, size: 6 }), [], 0.68)
    // cracks of green light race across the gold, the lock trembles
    const cracks = this.all<SVGPathElement>('lock-crack')
    tl.set(cracks, { opacity: 1 }, 0.78)
    tl.fromTo(cracks, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.34, stagger: 0.018, ease: 'power2.in', immediateRender: false }, 0.78)
    tl.to(this.one('mech-shake'), { keyframes: { x: [0, -1.2, 1.2, -1.8, 1.8, -2.6, 2.6, -3.2, 3.2, 0], y: [0, 0.8, -0.8, 1, -1, 1.2, -1.2, 1.4, -1.4, 0] }, duration: BRK - 0.8, ease: 'none' }, 0.8)
    // BREAK
    tl.fromTo(this.one('flash'), { opacity: 1, scale: 0.25, svgOrigin: `${BREAK.x} ${BREAK.y}` }, { scale: 1.5, duration: 0.22, ease: 'power2.out', immediateRender: false }, BRK)
    tl.to(this.one('flash'), { opacity: 0, duration: 0.4, ease: 'power2.out' }, BRK + 0.12)
    tl.call(() => {
      gsap.set([this.one('lock-back'), this.one('lock-front'), this.one('shackle'), shear, this.one('frame'), ...this.all('slot')], { opacity: 0 })
      gsap.set(this.one('lock-cracks'), { opacity: 0 })
      this.pinsOn = 0
      this.draw()
      this.shatter()
      this.burst(BREAK.x, BREAK.y, { count: 26, colors: OK_SPARKS, dir: -90, spread: 180, speed: [220, 520], life: 0.8, gravity: 500, size: 10 })
      this.burst(BREAK.x, BREAK.y, { count: 12, colors: ['#FFFFFF', '#F0FDF4'], dir: -90, spread: 180, speed: [120, 260], life: 0.6, gravity: 200, size: 5 })
    }, [], BRK + 0.02)
    tl.fromTo(this.one('shockwave'), { opacity: 1, scale: 0.4, svgOrigin: `${BREAK.x} ${BREAK.y}` }, { opacity: 0, scale: 4.4, duration: 0.75, ease: 'power2.out', immediateRender: false }, BRK + 0.02)
    tl.to([this.one('treasure-light'), this.one('body-glow')], { opacity: 0, duration: 0.3 }, BRK)
    // the key has done its job: it turns back flat and slides out of the card
    tl.to(this.one('plug'), { scaleY: 1, svgOrigin: `160 ${PLUG_CY}`, duration: 0.4, ease: 'back.out(2)' }, BRK + 0.08)
    tl.to(bow, { scaleY: 1, svgOrigin: `${HEAD.cx} ${HEAD.cy}`, duration: 0.4, ease: 'back.out(2)' }, BRK + 0.08)
    tl.to(this.one('turn-shade'), { opacity: 0, duration: 0.3 }, BRK + 0.08)
    tl.to(this.one('key'), { x: 240, opacity: 0, duration: 0.55, ease: 'power2.in' }, BRK + 0.3)
    tl.call(onVerified, [], BRK + 0.15)
    this.verified(tl, BRK + 0.25)
    return this.track(tl)
  }

  /**
   * The verified seal and pill: the seal springs up with a twist (elastic), a lighter rosette turns in behind it,
   * two rings and a ring of dots go out once, the tick draws itself and the seal pops, a gloss sweeps across, then
   * the pill unfolds from its centre and its letters rise in.
   */
  private verified(tl: gsap.core.Timeline, at: number) {
    tl.set(this.one('verified'), { opacity: 1 }, at)
    // it rises out of the break point (lock centre) to its place, springing and twisting open
    tl.fromTo(this.one('seal-wrap'), { y: SEAL_RISE }, { y: 0, duration: 0.6, ease: 'back.out(1.7)', immediateRender: false }, at)
    tl.fromTo(this.one('seal-wrap'), { scale: 0, rotation: -140 }, { scale: 1, rotation: 0, duration: 0.95, ease: 'elastic.out(1, 0.6)', immediateRender: false }, at)
    tl.fromTo(this.one('seal-back'), { scale: 0.5, rotation: 50, opacity: 0, svgOrigin: '0 0' }, { scale: 1, rotation: 0, opacity: 1, duration: 1.0, ease: 'power3.out', immediateRender: false }, at + 0.1)
    this.all('seal-ring').forEach((el, k) =>
      tl.fromTo(el, { scale: 0.7, opacity: 0.8 }, { scale: 2.3, opacity: 0, duration: 0.85, ease: 'power2.out', immediateRender: false }, at + 0.12 + k * 0.18),
    )
    this.all('seal-dot').forEach((el, k) => {
      const a = (k / SEAL_DOTS) * Math.PI * 2 - Math.PI / 2
      tl.fromTo(el, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(a) * 124, y: Math.sin(a) * 124, scale: 0.3, opacity: 0, duration: 0.7, ease: 'power3.out', immediateRender: false }, at + 0.18)
    })
    tl.fromTo(this.all('seal-check'), { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.38, ease: 'power2.inOut', immediateRender: false }, at + 0.38)
    tl.to(this.one('seal-front'), { scale: 1.12, svgOrigin: '0 0', duration: 0.12, ease: 'power2.out' }, at + 0.74)
    tl.to(this.one('seal-front'), { scale: 1, svgOrigin: '0 0', duration: 0.5, ease: 'elastic.out(1, 0.45)' }, at + 0.86)
    tl.fromTo(this.one('seal-gloss'), { attr: { x: -90 } }, { attr: { x: 70 }, duration: 0.6, ease: 'power2.inOut', immediateRender: false }, at + 0.82)
    tl.fromTo(
      this.one('verified-pill'),
      { clipPath: 'inset(0% 50% 0% 50% round 999px)', y: 8, opacity: 1 },
      { clipPath: 'inset(0% 0% 0% 0% round 999px)', y: 0, duration: 0.55, ease: 'power3.inOut', immediateRender: false },
      at + 0.55,
    )
    tl.fromTo(
      this.all('verified-letter'),
      { y: 12, opacity: 0, filter: 'blur(4px)' },
      { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.4, stagger: 0.035, ease: 'back.out(2)', immediateRender: false },
      at + 0.7,
    )
  }

  /** The lock's pieces fly out from the break, spin and fall. */
  private shatter() {
    const r = createRandom(33)
    this.all<SVGGElement>('lock-shard').forEach((el) => {
      const cx0 = Number(el.dataset.cx)
      const cy0 = Number(el.dataset.cy)
      const dx = cx0 - BREAK.x
      const dy = cy0 - BREAK.y
      const d = Math.hypot(dx, dy) || 1
      const sp = r.range(240, 520)
      const vx = (dx / d) * sp + r.range(-50, 50)
      const vy = (dy / d) * sp - r.range(120, 260)
      const spin = r.range(-420, 420)
      const life = r.range(0.95, 1.3)
      const g = 1150
      const p = { t: 0 }
      el.style.opacity = '1'
      this.track(
        gsap.to(p, {
          t: 1,
          duration: life,
          ease: 'none',
          onUpdate: () => {
            const tt = p.t * life
            const x = vx * tt
            const y = vy * tt + 0.5 * g * tt * tt
            el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(spin * tt).toFixed(1)} ${cx0} ${cy0})`)
            el.style.opacity = String(p.t < 0.6 ? 1 : 1 - (p.t - 0.6) / 0.4)
          },
        }),
      )
    })
  }

  /** Wrong code: the pins stay out of line, the key jams — and the lock calmly comes apart again. Nothing breaks. */
  failure(cb: { onFailure: () => void; onClearOne: () => void; onRetry: () => void }) {
    const tl = gsap.timeline()
    const shear = this.one<SVGRectElement>('shear')
    const slots = this.all('slot')
    this.seat(tl)
    tl.call(cb.onFailure, [], 0)
    tl.fromTo(shear, { opacity: 0, fill: RED }, { opacity: 1, duration: 0.07, yoyo: true, repeat: 4, immediateRender: false }, 0)
    tl.to(this.root, { '--err': 1, duration: 0.25 }, 0.05)
    tl.fromTo(this.one('body-glow-err'), { opacity: 0 }, { opacity: 0.45, duration: 0.3, immediateRender: false }, 0.05)
    // the key tries to turn and jams
    for (let k = 0; k < 3; k++) {
      tl.to(this.one('plug'), { scaleY: 0.86, svgOrigin: `160 ${PLUG_CY}`, duration: 0.08, ease: 'power2.out' }, 0.25 + k * 0.19)
      tl.to(this.one('plug'), { scaleY: 1, svgOrigin: `160 ${PLUG_CY}`, duration: 0.09, ease: 'power2.in' }, 0.33 + k * 0.19)
    }
    tl.to(this.one('mech-shake'), { keyframes: { x: [0, -4, 4, -3, 3, -2, 0] }, duration: 0.5, ease: 'none' }, 0.28)
    // the lock un-forms: pins lift away, the shackle undraws, the gold dissolves back into six boxes
    for (let i = 0; i < SLOT_COUNT; i++) tl.to(this.tip, { [i]: PIN_PARK - 6, duration: 0.24, ease: 'power2.in', onUpdate: this.draw }, 0.9 + i * 0.02)
    tl.to(this, { pinsOn: 0, duration: 0.2, onUpdate: this.draw }, 1.0)
    tl.to(shear, { opacity: 0, duration: 0.15 }, 0.9)
    tl.to(this.all('shackle-path'), { attr: { 'stroke-dashoffset': 1 }, duration: 0.36, ease: 'power2.in' }, 0.92)
    tl.set(this.one('shackle'), { opacity: 0 }, 1.28)
    tl.to([this.one('lock-back'), this.one('lock-front')], { opacity: 0, scale: 0.92, svgOrigin: `${LOCK_CX} ${LOCK_CY}`, duration: 0.34, ease: 'power2.in' }, 0.98)
    tl.to([this.one('frame'), this.one('body-glow-err')], { opacity: 0, duration: 0.28 }, 0.98)
    slots.forEach((s, i) => {
      tl.to(s, { left: slotX(i), top: SLOT_TOP, width: SLOT_W, height: SLOT_H, borderRadius: ENTRY_RADIUS, duration: 0.5, ease: 'power3.inOut' }, 1.02 + Math.abs(i - 2.5) * 0.02)
    })
    tl.to(this.root, { '--fuse': 0, duration: 0.4, ease: 'power2.inOut' }, 1.05)
    tl.to(this.one('mech-fit'), { x: 0, y: 0, scale: 1, duration: 0.55, ease: 'power3.inOut' }, 1.02)
    tl.to(this.all('digit-box'), { x: 0, y: 0, scale: 1, duration: 0.45, ease: 'power3.inOut' }, 1.05)
    tl.to(this.all<SVGElement>('guide'), { opacity: 1, duration: 0.3 }, 1.45)
    // the wrong digits drop out right to left, and each notch fills back in: the key rewinds to a blank
    for (let k = 0; k < SLOT_COUNT; k++) tl.call(cb.onClearOne, [], 1.5 + k * 0.07)
    tl.to(this.root, { '--err': 0, duration: 0.4 }, 1.95)
    tl.add(this.glint(0.7), 2.08)
    tl.call(cb.onRetry, [], 2.15)
    return this.track(tl)
  }

  /* ------------------------------------------------------------------ reset */
  /** Uncut, unbroken key with pins parked and the lock put away (used while it is off-screen). */
  resetKey() {
    const shards = [...this.root.querySelectorAll('[data-shard]')]
    const stacks = [...this.all('stack'), ...this.all('keypin')]
    gsap.killTweensOf([...shards, ...stacks, this.one('shackle'), this.one('plug')])
    this.depths.fill(0)
    this.tip.fill(PIN_PARK)
    this.pinsOn = 0
    gsap.set(shards, { x: 0, y: 0, rotation: 0, scaleY: 1, clearProps: 'transform' })
    gsap.set(stacks, { x: 0, y: 0, rotation: 0, clearProps: 'transform' })
    gsap.set(this.one('plug'), { scaleY: 1, clearProps: 'transform' })
    gsap.set(this.one('turn-shade'), { opacity: 0 })
    gsap.set(this.all('crack'), { opacity: 0 })
    gsap.set(this.one('shear'), { opacity: 0 })
    gsap.set(this.one('shackle'), { opacity: 0, y: 0, rotation: 0 })
    gsap.set(this.all('shackle-path'), { attr: { 'stroke-dashoffset': 1 } })
    gsap.set([this.one('lock-back'), this.one('lock-front')], { opacity: 0, scale: 1, clearProps: 'transform' })
    gsap.set([this.one('treasure-light'), this.one('body-glow'), this.one('body-glow-err'), this.one('body-sheen')], { opacity: 0 })
    gsap.set(this.one('key'), { opacity: 1 })
    this.all<SVGGElement>('lock-shard').forEach((el) => {
      el.removeAttribute('transform')
      el.style.opacity = '0'
    })
    gsap.set([this.one('flash'), this.one('shockwave')], { opacity: 0 })
    gsap.set(this.one('lock-cracks'), { opacity: 1 })
    gsap.set(this.all('lock-crack'), { opacity: 0, attr: { 'stroke-dashoffset': 1 } })
    this.draw()
  }

  /** Everything back to the entry state, instantly. */
  resetAll() {
    this.killAll()
    this.resetKey()
    const slots = this.all('slot')
    slots.forEach((s, i) => gsap.set(s, { left: slotX(i), top: SLOT_TOP, width: SLOT_W, height: SLOT_H, borderRadius: ENTRY_RADIUS, rotation: 0, opacity: 1 }))
    gsap.set(this.all('digit-box'), { x: 0, y: 0, scale: 1 })
    gsap.set(this.one('mech-fit'), { x: 0, y: 0, scale: 1 })
    gsap.set(this.root, { '--fuse': 0, '--ok': 0, '--err': 0 })
    gsap.set(this.one('frame'), { opacity: 0 })
    gsap.set(this.all<SVGElement>('guide'), { opacity: 1 })
    gsap.set(this.one('verified'), { opacity: 0 })
    gsap.set(this.one('seal-wrap'), { scale: 0, rotation: 0, y: 0 })
    gsap.set(this.one('seal-front'), { scale: 1, svgOrigin: '0 0' })
    gsap.set(this.all('seal-check'), { attr: { 'stroke-dashoffset': 1 } })
    gsap.set([...this.all('seal-ring'), ...this.all('seal-dot')], { opacity: 0 })
    gsap.set(this.one('verified-pill'), { clipPath: 'inset(0% 50% 0% 50% round 999px)' })
    gsap.set(this.all('verified-letter'), { opacity: 0 })
    gsap.set(this.all('seam'), { opacity: 0 })
    gsap.set(this.all('cut-glow'), { opacity: 0 })
    gsap.set(this.all<SVGGElement>('beam'), { opacity: 0 })
    gsap.set(this.one('glint'), { opacity: 0 })
    this.sparks.forEach((s) => gsap.set(s.el, { opacity: 0 }))
  }
}
