import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

const root = createRoot(document.getElementById('root')!)
const isDesignPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('demo') === 'design'

if (isDesignPreview) {
  void import('./LocalDesignPreview').then(({ LocalDesignPreview }) => {
    root.render(<StrictMode><LocalDesignPreview /></StrictMode>)
  })
} else {
  root.render(<StrictMode><App /></StrictMode>)
}