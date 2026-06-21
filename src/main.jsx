import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { LanguageProvider } from './lib/i18n.jsx'
import { loadTheme, loadAccent, loadBgFx } from './lib/storage.js'
import './styles/global.css'

// Apply the saved theme + accent + background effect before first paint.
document.documentElement.setAttribute('data-theme', loadTheme())
document.documentElement.setAttribute('data-accent', loadAccent())
document.documentElement.setAttribute('data-bgfx', loadBgFx())

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
)
