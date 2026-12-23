import './otp-key.css'
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { StarloomAvatar, StarloomMark } from './lib/StarloomLogo'
import { Mechanism } from './Mechanism'
import { Shatter } from './Shatter'
import { Verified } from './Verified'
import { AlertIcon, ArrowIcon, CrossIcon, KeyIcon, UnlockedIcon } from './icons'
import { Mech } from './choreography'
import { BLADE_TOP, BODY_H, BODY_TOP, LOCK_CX, LOCK_CY, MECH_H, MECH_W, SLOT_COUNT, SLOT_H, SLOT_TOP, SLOT_W, WINDOW, bodyX, cx, slotX } from './layout'
import { VALID_CODE, resetCodeService, verifyCode } from './service'

export interface OtpKeyHandle {
  /** Play the opening: a blank key glides in (and the code arrives as a message if `banner`). */
  intro(opts?: { banner?: boolean }): void
  /** The code arrives again as a message banner. */
  sendCode(): void
  /** Tap the banner: each digit flies from the message into its box. */
  fillFromMessage(): void
  focus(): void
  typeDigit(digit: string): void
  backspace(): void
  submit(): void
  reset(): void
}

export interface OtpKeyProps {
  ref?: Ref<OtpKeyHandle>
  theme?: 'light' | 'dark'
  accent?: string
  particles?: boolean
}

type Stage = 'entry' | 'verifying' | 'success' | 'verified' | 'failure' | 'retry'

const GREEN = '#22C55E'
const RED = '#EF4444'
const PHONE = '+91 98•• ••• 821'
/** Seconds between the code being complete and the lock forming (time to see the last cut). */
const AUTO_SUBMIT = 0.25

const COPY: Record<Stage, { title: string; sub: string }> = {
  entry: { title: 'Enter your code', sub: `We sent 6 digits to ${PHONE}` },
  verifying: { title: 'Enter your code', sub: `We sent 6 digits to ${PHONE}` },
  success: { title: 'Enter your code', sub: `We sent 6 digits to ${PHONE}` },
  verified: { title: 'You’re in', sub: 'This device is now trusted.' },
  failure: { title: 'That key didn’t fit', sub: 'Check the code and cut a new key.' },
  retry: { title: 'That key didn’t fit', sub: 'Check the code and cut a new key.' },
}

const swap = {
  initial: { opacity: 0, y: 10, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.2, delay: 0 } },
  transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
}

export function OtpKey({ ref, theme = 'dark', accent = '#6E7BFF', particles = true }: OtpKeyProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mechRef = useRef<Mech | null>(null)
  const reduce = useReducedMotion() ?? false

  const [code, setCode] = useState('')
  const [stage, setStage] = useState<Stage>('entry')
  const [focused, setFocused] = useState(false)
  const [attemptsLeft, setAttemptsLeft] = useState(3)
  const [bannerOn, setBannerOn] = useState(false)

  const codeRef = useRef(code)
  const stageRef = useRef(stage)
  codeRef.current = code
  stageRef.current = stage
  const runRef = useRef(0)
  const introDone = useRef(false)
  const filling = useRef(false)
  const timers = useRef<gsap.core.Animation[]>([])
  const enterDelay = useRef<number[]>(Array(SLOT_COUNT).fill(0))

  const editable = stage === 'entry' || stage === 'retry'
  const later = (sec: number, fn: () => void) => {
    const t = gsap.delayedCall(sec, fn)
    timers.current.push(t)
    return t
  }
  const part = (p: string) => rootRef.current?.querySelector<HTMLElement>(`[data-part="${p}"]`) ?? null
  const parts = (p: string) => Array.from(rootRef.current?.querySelectorAll<HTMLElement>(`[data-part="${p}"]`) ?? [])

  useLayoutEffect(() => {
    const mech = new Mech(rootRef.current!, { particles, reduce })
    mechRef.current = mech
    mech.resetAll()
    gsap.set(part('key'), { x: 170 })
    gsap.set(part('banner'), { y: -70, opacity: 0 })
    resetCodeService()
    // The opening plays by itself on mount, unless intro() was already called through the ref.
    const t = gsap.delayedCall(0.12, () => !introDone.current && intro({ banner: true }))
    return () => {
      t.kill()
      timers.current.forEach((a) => a.kill())
      mech.killAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => mechRef.current?.setOptions({ particles, reduce }), [particles, reduce])

  /* ------------------------------------------------------------ banner */
  function showBanner() {
    const b = part('banner')
    if (!b) return
    setBannerOn(true)
    gsap.set(parts('banner-digit'), { opacity: 1 })
    gsap.fromTo(b, { y: -70, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.3)' })
  }
  function hideBanner(delay = 0) {
    const b = part('banner')
    if (!b) return
    gsap.to(b, { y: -46, opacity: 0, scale: 0.96, duration: 0.36, ease: 'power2.in', delay, onComplete: () => setBannerOn(false) })
  }

  function intro(opts: { banner?: boolean } = {}) {
    introDone.current = true
    mechRef.current?.keyIn(170)
    if (opts.banner) showBanner()
  }

  /** Digits lift off the message one by one and fly into their boxes; each landing cuts a notch. */
  function fillFromMessage() {
    const root = rootRef.current
    if (!root || filling.current || !(stageRef.current === 'entry' || stageRef.current === 'retry')) return
    const digits = parts('banner-digit')
    const flight = part('flight')
    if (!digits.length || !flight) return
    filling.current = true
    if (codeRef.current) applyCode('')
    const rr = root.getBoundingClientRect()
    const scale = rr.width / root.offsetWidth || 1
    const rel = (r: DOMRect) => ({ x: (r.left + r.width / 2 - rr.left) / scale, y: (r.top + r.height / 2 - rr.top) / scale })
    gsap.fromTo(part('banner'), { scale: 1 }, { scale: 0.97, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' })
    const boxes = parts('digit-box')
    const run = runRef.current
    VALID_CODE.split('').forEach((d, i) => {
      const lift = 0.08 + i * 0.2
      later(lift, () => {
        if (run !== runRef.current) return
        const from = rel(digits[i].getBoundingClientRect())
        const to = rel(boxes[i].getBoundingClientRect())
        const el = document.createElement('span')
        el.className = 'sl-okey__flyer'
        el.textContent = d
        flight.appendChild(el)
        gsap.set(digits[i], { opacity: 0.12 })
        // place it before the first paint (a timeline's own set would wait for the next tick)
        gsap.set(el, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, scale: 1, rotation: 0 })
        const tl = gsap.timeline({
          onComplete: () => {
            el.remove()
            if (run !== runRef.current) return
            applyCode(codeRef.current + d)
            if (i === SLOT_COUNT - 1) filling.current = false
          },
        })
        tl.to(el, { x: to.x, duration: 0.34, ease: 'power2.inOut' }, 0)
        tl.to(el, { y: to.y, duration: 0.34, ease: 'back.in(1.4)' }, 0)
        tl.to(el, { keyframes: [{ scale: 1.25, rotation: i % 2 ? 8 : -8, duration: 0.14 }, { scale: 1.6, rotation: 0, duration: 0.2 }] }, 0)
        timers.current.push(tl)
      })
    })
    hideBannerLater(0.08 + 5 * 0.2 + 0.2)
  }
  const hideBannerLater = (sec: number) => later(sec, () => hideBanner())

  /* ------------------------------------------------------------ code */
  function applyCode(next: string, opts: { silent?: boolean } = {}) {
    const mech = mechRef.current
    const prev = codeRef.current
    const clean = next.replace(/\D/g, '').slice(0, SLOT_COUNT)
    const batch = clean.length - prev.length > 1
    for (let i = prev.length; i < clean.length; i++) {
      const delay = batch ? (i - prev.length) * 0.07 : 0
      enterDelay.current[i] = delay
      mech?.cut(i, Number(clean[i]), delay)
    }
    if (!opts.silent) for (let i = clean.length; i < prev.length; i++) mech?.uncut(i)
    // an edit in the middle (paste over) recuts the changed notches
    for (let i = 0; i < Math.min(prev.length, clean.length); i++) if (prev[i] !== clean[i]) mech?.cut(i, Number(clean[i]))
    codeRef.current = clean
    setCode(clean)
    if (clean.length === SLOT_COUNT && prev.length < SLOT_COUNT && !opts.silent) {
      later(AUTO_SUBMIT + (batch ? 0.07 * (clean.length - prev.length) : 0), () => void submit())
    }
  }

  async function submit() {
    const current = codeRef.current
    const mech = mechRef.current
    if (!mech || current.length < SLOT_COUNT || !(stageRef.current === 'entry' || stageRef.current === 'retry')) return
    const run = ++runRef.current
    stageRef.current = 'verifying'
    setStage('verifying')
    inputRef.current?.blur()
    setFocused(false)
    mech.fuse()
    let testing: gsap.core.Animation | null = null
    const startTest = later(0.86, () => (testing = mech.testing()))

    const res = await verifyCode(current)
    if (run !== runRef.current) return
    startTest.kill()
    ;(testing as gsap.core.Animation | null)?.kill()
    if (res.ok) {
      setStage('success')
      mech.success(() => setStage('verified'))
    } else {
      setAttemptsLeft(res.attemptsLeft)
      mech.failure({
        onFailure: () => setStage('failure'),
        onClearOne: () => applyCode(codeRef.current.slice(0, -1)),
        onRetry: () => {
          setStage('retry')
          focusInput()
        },
      })
    }
  }

  function focusInput() {
    setFocused(true)
    inputRef.current?.focus({ preventScroll: true })
  }

  function reset() {
    runRef.current++
    filling.current = false
    timers.current.forEach((a) => a.kill())
    timers.current = []
    parts('flight').forEach((f) => (f.innerHTML = ''))
    mechRef.current?.resetAll()
    gsap.set(part('banner'), { y: -70, opacity: 0 })
    setBannerOn(false)
    resetCodeService()
    codeRef.current = ''
    setCode('')
    setStage('entry')
    stageRef.current = 'entry'
    setAttemptsLeft(3)
  }

  useImperativeHandle(ref, () => ({
    intro,
    sendCode: showBanner,
    fillFromMessage,
    focus: focusInput,
    typeDigit: (d) => {
      if ((stageRef.current === 'entry' || stageRef.current === 'retry') && !filling.current) applyCode(codeRef.current + d)
    },
    backspace: () => applyCode(codeRef.current.slice(0, -1)),
    submit: () => void submit(),
    reset,
  }))

  const active = Math.min(code.length, SLOT_COUNT - 1)
  const showRing = focused && editable && code.length < SLOT_COUNT
  const copy = COPY[stage]
  const tone = stage === 'verified' || stage === 'success' ? GREEN : stage === 'failure' ? RED : accent

  const status: 'hint' | 'testing' | 'error' | 'verified' =
    stage === 'verified' ? 'verified' : stage === 'failure' || stage === 'retry' ? 'error' : stage === 'verifying' || stage === 'success' ? 'testing' : 'hint'

  return (
    <div
      ref={rootRef}
      className="sl-okey"
      data-theme={theme}
      data-stage={stage}
      style={{ '--accent': accent } as CSSProperties}
      role="group"
      aria-labelledby="sl-okey-title"
    >
      {/* ---------- the code arrives as a message ---------- */}
      <div className="sl-okey__lane">
        <button
          type="button"
          data-part="banner"
          className="sl-okey__banner"
          aria-label={`Message from Starloom: your code is ${VALID_CODE}. Tap to fill it in.`}
          tabIndex={bannerOn ? 0 : -1}
          style={{ pointerEvents: bannerOn ? 'auto' : 'none' }}
          onClick={fillFromMessage}
        >
          <StarloomAvatar size={38} />
          <span className="min-w-0 flex-1 text-left">
            <span className="flex items-baseline justify-between gap-2">
              <span className="sl-okey__banner-from">Messages · Starloom</span>
              <span className="sl-okey__banner-time">now</span>
            </span>
            <span className="sl-okey__banner-text">
              <span className="sl-okey__banner-code">
                {VALID_CODE.split('').map((d, i) => (
                  <span key={i} data-part="banner-digit">
                    {d}
                  </span>
                ))}
              </span>{' '}
              is your sign-in code. Don’t share it.
            </span>
          </span>
          <span className="sl-okey__banner-fill">Fill</span>
        </button>
      </div>

      {/* ---------- card ---------- */}
      <div className="sl-okey__card">
        <div className="flex items-center justify-center gap-2">
          <span className="sl-okey__chip">
            <StarloomMark height={14} />
            Two-step sign-in
          </span>
        </div>
        <div className="mt-3.5 text-center">
          <div className="relative h-[30px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h2 key={copy.title} id="sl-okey-title" className="sl-okey__title absolute inset-x-0" {...swap}>
                {copy.title}
              </motion.h2>
            </AnimatePresence>
          </div>
          <div className="relative mt-1 h-[20px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p key={copy.sub} className="sl-okey__sub absolute inset-x-0" {...swap} transition={{ ...swap.transition, delay: 0.05 }}>
                {copy.sub}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* ---------- the mechanism ---------- */}
        <div data-part="mech-shake" className="relative mx-auto mt-12" style={{ width: MECH_W, height: MECH_H }}>
          <div data-part="mech-bump" className="absolute inset-0">
            {/* once the lock forms it settles into the centre of the card (see FIT) */}
            <div data-part="mech-fit" className="absolute inset-0" style={{ transformOrigin: `${LOCK_CX}px ${LOCK_CY}px` }}>
            <Mechanism accent={accent} />

            {/* glows where a notch is being cut */}
            {Array.from({ length: SLOT_COUNT }, (_, i) => (
              <span key={i} data-part="cut-glow" className="sl-okey__cut-glow" style={{ left: cx(i) - 28, top: BLADE_TOP + 4 - 28 }} />
            ))}

            {/* boxes: the input, then the chambers of the lock */}
            <div className="absolute inset-0" onPointerDown={() => editable && focusInput()}>
              {Array.from({ length: SLOT_COUNT }, (_, i) => (
                <div
                  key={i}
                  data-part="slot"
                  className="sl-okey__slot"
                  style={{ left: slotX(i), top: SLOT_TOP, width: SLOT_W, height: SLOT_H }}
                >
                  <div data-part="digit-box" className="sl-okey__digit-box">
                    <AnimatePresence initial={false}>
                      {code[i] && (
                        <motion.span
                          key={`${i}-${code[i]}`}
                          className="sl-okey__digit"
                          initial={{ y: -16, opacity: 0, scale: 1.5, filter: 'blur(4px)' }}
                          animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
                          exit={{ y: 40, opacity: 0, scale: 0.7, rotate: i % 2 ? 14 : -14, filter: 'blur(3px)', transition: { duration: 0.32, delay: 0, ease: 'easeIn' } }}
                          transition={{ ...spring.bouncy, delay: enterDelay.current[i] ?? 0 }}
                        >
                          {code[i]}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {showRing && i === code.length && <Caret accent={accent} />}
                  </div>
                </div>
              ))}

              {/* weld lines that flash as the boxes fuse */}
              {Array.from({ length: SLOT_COUNT - 1 }, (_, i) => (
                <span key={i} data-part="seam" className="sl-okey__seam" style={{ left: bodyX(i + 1) - 1, top: BODY_TOP, height: BODY_H }} />
              ))}

              <div
                data-part="frame"
                className="sl-okey__frame"
                style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.w, height: WINDOW.h, borderRadius: WINDOW.r }}
              />

              <motion.div
                aria-hidden
                className="pointer-events-none absolute left-0 rounded-[14px]"
                style={{ top: SLOT_TOP, width: SLOT_W, height: SLOT_H }}
                initial={false}
                animate={{
                  x: slotX(active),
                  opacity: showRing ? 1 : 0,
                  scale: showRing ? 1 : 0.92,
                  boxShadow: `0 0 0 2px ${accent}, 0 0 0 6px ${alpha(accent, 0.18)}, 0 8px 22px -6px ${alpha(accent, 0.55)}`,
                }}
                transition={{ x: spring.snappy, opacity: { duration: 0.2 }, scale: spring.snappy }}
              />

              <input
                ref={inputRef}
                className="sl-okey__input"
                style={{ top: SLOT_TOP, height: SLOT_H }}
                value={code}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={SLOT_COUNT}
                disabled={!editable}
                aria-label="6-digit verification code"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => !filling.current && applyCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void submit()
                }}
              />
            </div>

            {/* the green break: cracks, flash, shockwave and the shards of the lock */}
            <Shatter />

            {/* sparks */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {Array.from({ length: 64 }, (_, i) => (
                <span key={i} data-part="spark" className="sl-okey__spark" />
              ))}
            </div>
            </div>

            {/* what is left once the lock has broken */}
            <Verified />
          </div>
        </div>

        {/* ---------- status ---------- */}
        <div className="relative mt-3 h-[20px] text-center text-[13.5px]" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            {status === 'hint' && (
              <motion.div key="hint" className="sl-okey__status absolute inset-x-0" {...swap}>
                <KeyIcon size={14} strokeWidth={2.3} style={{ color: accent }} />
                Every digit cuts your key
              </motion.div>
            )}
            {status === 'testing' && (
              <motion.div key="testing" className="sl-okey__status absolute inset-x-0" {...swap}>
                The pins are testing your key…
              </motion.div>
            )}
            {status === 'error' && (
              <motion.div key="error" className="sl-okey__status sl-okey__status--err absolute inset-x-0" {...swap} transition={{ ...swap.transition, delay: 0.3 }}>
                <AlertIcon size={14} strokeWidth={2.4} />
                Wrong code · {attemptsLeft} {attemptsLeft === 1 ? 'attempt' : 'attempts'} left
              </motion.div>
            )}
            {status === 'verified' && (
              <motion.div key="verified" className="sl-okey__status absolute inset-x-0" {...swap} transition={{ ...swap.transition, delay: 0.2 }}>
                <UnlockedIcon size={14} strokeWidth={2.3} style={{ color: GREEN }} />
                Perfect fit · signed in securely
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ---------- action ---------- */}
        <motion.button
          type="button"
          className="sl-okey__btn"
          disabled={!(stage === 'verified' || (editable && code.length === SLOT_COUNT))}
          onClick={() => (stage === 'verified' ? (reset(), intro({ banner: true })) : void submit())}
          initial={false}
          animate={{
            backgroundColor: tone,
            opacity: stage === 'verified' || stage === 'verifying' || stage === 'success' || stage === 'failure' || code.length === SLOT_COUNT ? 1 : 0.4,
            boxShadow: `0 1px 2px rgba(0,0,0,0.2), 0 12px 26px -10px ${alpha(tone, 0.75)}`,
          }}
          transition={{ duration: 0.35 }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {editable && (
              <motion.span key="verify" className="relative" {...fade}>
                Verify
              </motion.span>
            )}
            {(stage === 'verifying' || stage === 'success') && (
              <motion.span key="spin" className="relative flex items-center gap-2" {...fade}>
                <Spinner />
                Verifying
              </motion.span>
            )}
            {stage === 'failure' && (
              <motion.span key="fail" className="relative flex items-center gap-1.5" {...fade}>
                <CrossIcon size={18} strokeWidth={3} />
                Didn’t fit
              </motion.span>
            )}
            {stage === 'verified' && (
              <motion.span key="go" className="relative flex items-center gap-2" {...fade} transition={{ duration: 0.3, delay: 0.06 }}>
                Continue
                <ArrowIcon size={18} strokeWidth={2.6} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        <div className="sl-okey__resend">
          Didn’t get it?{' '}
          <button type="button" disabled={!editable || bannerOn} onClick={showBanner}>
            Resend code
          </button>
        </div>
      </div>

      <div data-part="flight" aria-hidden className="pointer-events-none absolute inset-0" />
    </div>
  )
}


const fade = {
  initial: { opacity: 0, scale: 0.7, filter: 'blur(3px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 0.7, transition: { duration: 0.12, delay: 0 } },
  transition: { duration: 0.22 },
}

function Caret({ accent }: { accent: string }) {
  return (
    <motion.span
      aria-hidden
      className="absolute left-1/2 top-1/2 rounded-full"
      style={{ width: 2.5, height: 24, marginLeft: -1.25, marginTop: -12, background: accent }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [1, 1, 0, 0, 1] }}
      transition={{ duration: 1.05, times: [0, 0.45, 0.55, 0.92, 1], repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}

function Spinner() {
  return (
    <motion.svg width="18" height="18" viewBox="0 0 26 26" animate={{ rotate: [0, 360] }} transition={{ duration: 0.8, ease: 'linear', repeat: Infinity }}>
      <circle cx="13" cy="13" r="10" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="3.4" />
      <circle cx="13" cy="13" r="10" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" pathLength={1} strokeDasharray="0.28 1" />
    </motion.svg>
  )
}
