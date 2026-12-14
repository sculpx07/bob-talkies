import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@/styles/globals.css'
import { initAttribution } from '@/features/tracking/attribution'
import { removeMockWorker } from '@/lib/removeMockWorker'

async function prepare() {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    const { worker } = await import('@/mocks/browser')
    await worker.start()
  } else {
    void removeMockWorker()
  }
}

initAttribution()

prepare().then(() => {
  const root = document.getElementById('root')
  if (!root) throw new Error('Root element not found')
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
