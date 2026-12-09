import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupListeners } from '@reduxjs/toolkit/query'
import './index.css'
import App from './App.tsx'
import { AppProviders } from '@/app/providers/AppProviders'
import { store } from '@/app/store'

const removeQueryListeners = setupListeners(store.dispatch)
if (import.meta.hot) import.meta.hot.dispose(removeQueryListeners)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
)
