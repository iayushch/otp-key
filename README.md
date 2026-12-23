# React OTP Key

An OTP screen where your code cuts a key. Every digit carves a notch as deep as the digit, and the six boxes fuse into
a gold padlock. The right code breaks the lock open in green. A wrong one jams the key and the lock undoes itself.

Built with React, TypeScript, GSAP and Motion, styled with Tailwind CSS v4.

## Run it

```bash
npm install
npm run dev
```

Try `482916` (right code) or any other six digits (wrong code). Tap the message banner to fill the code.

## Use it in your project
Copy the `src/otp-key/` folder, install `gsap` and `motion` (and Tailwind CSS v4), then:

```tsx
import { OtpKey } from './otp-key'

<OtpKey />
```

## Connect your API
Replace `verifyCode` in `src/otp-key/service.ts` with a call to your server. It returns `{ ok, attemptsLeft }`.
The message banner shows the sample code, so remove it when you connect a real one.

## Props
| Prop | Default | What it does |
| --- | --- | --- |
| `theme` | `'light'` | `'light'` or `'dark'`. |
| `accent` | `#6E7BFF` | The main colour. Any CSS hex colour. |
| `particles` | `true` | Sparks at the big moments. |

Ref methods: `intro()`, `sendCode()`, `fillFromMessage()`, `focus()`, `typeDigit(d)`, `backspace()`, `submit()`, `reset()`.

---

Made by [@starloom.in](https://instagram.com/starloom.in). Leave a ⭐ if you like it!
