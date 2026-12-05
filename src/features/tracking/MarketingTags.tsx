import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useConsent } from '@/app/providers/ConsentProvider'
import { useSiteConfig } from '@/features/site/api'
import { config } from '@/lib/config'
import { loadMarketingTags, trackPageChange } from './tags'

/**
 * Loads the marketing tags from Admin → Settings → Website for the cookie groups the visitor allowed
 * (mounted once in the layout). If the settings cannot be loaded, the build-time GTM ID
 * (VITE_GTM_ID) still works.
 */
export function MarketingTags() {
  const { consent } = useConsent()
  const { data, isFetched } = useSiteConfig()
  const { pathname } = useLocation()
  const isFirstPage = useRef(true)

  useEffect(() => {
    if (consent === 'pending' || consent === 'none' || !isFetched) return
    const ids = data?.tracking ?? { gtmId: '', ga4Id: '', metaPixelId: '', googleAdsId: '', googleAdsLabel: '' }
    loadMarketingTags({ ...ids, gtmId: ids.gtmId || config.gtmId })
  }, [consent, isFetched, data?.tracking])

  useEffect(() => {
    // the first page is counted when the tags load
    if (isFirstPage.current) { isFirstPage.current = false; return }
    trackPageChange()
  }, [pathname])

  return null
}
