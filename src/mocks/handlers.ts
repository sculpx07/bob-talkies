import { http, HttpResponse } from 'msw'
import { config } from '@/lib/config'

/** Mocks answer at the same address the site calls, whatever VITE_API_BASE_URL is. */
export const BASE = config.apiBaseUrl

export const handlers = [
  // GET /c/:code (short links)
  http.get(`${BASE}/c/:code`, async () => {
    return HttpResponse.redirect('/', 302)
  }),
]
