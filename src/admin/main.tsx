import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AdminApp } from './App'
import './styles/admin.css'
import { removeMockWorker } from '@/lib/removeMockWorker'

// Entry for /admin (admin/index.html). The customer site starts from src/app/main.tsx.

// a mock-API worker left by an old build blocks real requests (e.g. creating a booking)
void removeMockWorker()
const root = document.getElementById('admin-root')
if (!root) throw new Error('#admin-root element not found')

createRoot(root).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
)
