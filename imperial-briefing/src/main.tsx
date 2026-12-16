import { createRoot } from 'react-dom/client'
import { App } from './App'
import './bastion/bastion.css'
import './app.css'

document.documentElement.dataset.theme = localStorage.getItem('theme') ?? 'light'
createRoot(document.getElementById('root')!).render(<App />)
