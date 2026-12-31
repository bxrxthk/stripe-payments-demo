import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/archivo/wdth.css'
import './styles.css'
import App from './App'
import { PREVIEW } from './lib/env'
import { installMockApi } from './preview/mockApi'

if (PREVIEW) installMockApi()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
