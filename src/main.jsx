import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/typeform.css'
import './styles/mobile.css'
import './styles/desktop.css'
import AppRouter from './AppRouter.jsx'
import { initScrollTint } from './lib/scrollTint.js'
import { initI18n } from './lib/i18n.js'

initScrollTint()

// El idioma (según el país desde el que se abre) se decide antes de pintar,
// para que la primera pantalla no salga en español y cambie al instante.
initI18n().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <AppRouter />
    </StrictMode>,
  )
})
