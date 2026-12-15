import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App as CapacitorApp } from '@capacitor/app'
import App from './App'
import './index.css'

registerSW({ immediate: true })

void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
  if (canGoBack) window.history.back()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
