/**
 * Mock verification service: replace verifyCode with a call to your own API.
 * The valid code is 482916. Latency is fixed so the "testing the fit" beat always lasts the same time.
 * The client never learns the code: the lock only lines up its pins after the server says yes.
 */
export const VALID_CODE = '482916'
export const VERIFY_LATENCY_MS = 1150
export const MAX_ATTEMPTS = 3

export interface VerifyResult {
  ok: boolean
  attemptsLeft: number
}

let attempts = MAX_ATTEMPTS

export function verifyCode(code: string): Promise<VerifyResult> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const ok = code === VALID_CODE
      attempts = ok ? MAX_ATTEMPTS : Math.max(0, attempts - 1)
      resolve({ ok, attemptsLeft: attempts })
    }, VERIFY_LATENCY_MS)
  })
}

export function resetCodeService() {
  attempts = MAX_ATTEMPTS
}
