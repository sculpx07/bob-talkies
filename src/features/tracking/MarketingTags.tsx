import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useConsent } from '@/app/providers/ConsentProvider'
import { useSiteConfig } from '@/features/site/api'
import { config } from '@/lib/config'
import { syncMarketingTags, trackPageChange } from './tags'

/**
 * Loads the marketing tags from Admin → Settings → Website on the first page (consent denied until
 * the visitor accepts) and passes on each cookie choice (mounted once in the layout). If the settings cannot be loaded, the build-time GTM ID
 * (VITE_GTM_ID) still works.
 */
export function MarketingTags() {
  const { consent } = useConsent()
  const { data, isFetched } = useSiteConfig()
  const { pathname } = useLocation()
  const isFirstPage = useRef(true)

  useEffect(() => {
    if (!isFetched) return
    const ids = data?.tracking ?? { gtmId: '', ga4Id: '', metaPixelId: '', googleAdsId: '', googleAdsLabel: '' }
    syncMarketingTags({ ...ids, gtmId: ids.gtmId || config.gtmId })
  }, [consent, isFetched, data?.tracking])

  useEffect(() => {
    // the first page is counted when the tags load
    if (isFirstPage.current) { isFirstPage.current = false; return }
    trackPageChange()
  }, [pathname])

  return null
}
