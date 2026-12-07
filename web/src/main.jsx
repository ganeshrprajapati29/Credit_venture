import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { StoreProvider } from './lib/store'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <App />
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: 12, fontWeight: 600, fontSize: 14 } }} />
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>
)
