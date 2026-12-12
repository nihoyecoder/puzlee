import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// RocknRoll One, the display font (one weight: 400). Bundled, so it works offline in the Android app.
import '@fontsource/rocknroll-one/latin-400.css'
import './styles/tokens.css'
import './styles/components.css'
import './styles/app.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
