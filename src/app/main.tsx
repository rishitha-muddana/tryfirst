import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '@fontsource/permanent-marker/400.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './style.css'

createRoot(document.getElementById('app')!).render(<App />)
