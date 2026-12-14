import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import './styles/globals.css'

// Support HTTP root servers, GitHub Pages (/CryptEx/), and offline file:// access
const useHashRouter =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    window.location.hostname.endsWith('github.io') ||
    window.location.pathname === '/CryptEx' ||
    window.location.pathname.startsWith('/CryptEx/'))
const Router = useHashRouter ? HashRouter : BrowserRouter

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
)
