import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { OtpKey } from './otp-key'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 24 }}>
      <OtpKey theme="light" />
    </div>
  </StrictMode>,
)
