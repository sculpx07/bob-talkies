import { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { Button, ConfirmDialog, FormField, FormSection, FullWidth, Input, Select, Switch, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { useUpdateSettings } from '../api'
import { formatSettingValue, settingLabel } from '../labels'
import { WEBSITE_SECTIONS, diffWebsite, websiteFormSchema, websiteToForm, type WebsiteFormValues } from '../schema'
import type { SettingChange, Settings } from '../types'
import { GoogleAdsFeedCard } from './GoogleAdsFeedCard'
import { ConsentLogCard, GoogleReviewsCard, MetaCapiCard } from './WebsiteExtras'

/** "12 / 70" under a text field, amber once it is over the length search engines show. */
function Counter({ value = '', max }: { value?: string; max: number }) {
  return <span className={value.length > max ? 'text-amber-700' : undefined}>{value.length} / {max} characters</span>
}

/**
 * Website settings the marketing team changes without a new build: marketing tags,
 * homepage title and description, and the offer strip. Saved through the same settings API.
 */
export function WebsiteSettingsForm({ settings, canEdit }: { settings: Settings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateSettings()
  const [pending, setPending] = useState<{ values: WebsiteFormValues; changes: SettingChange[] } | null>(null)
  const [formErrors, setFormErrors] = useState<string[]>([])

  // Visual only: the action bar slides in once the end of the tab is reached (or the form is edited).
  const endRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    const check = () => {
      const el = endRef.current
      if (el) setAtEnd(el.getBoundingClientRect().top <= window.innerHeight + 160)
    }
    check()
    document.addEventListener('scroll', check, true) // capture: also fires for nested scroll containers
    window.addEventListener('resize', check)
    const ro = new ResizeObserver(check)
    ro.observe(document.body)
    return () => {
      document.removeEventListener('scroll', check, true)
      window.removeEventListener('resize', check)
      ro.disconnect()
    }
  }, [])
  const { register, control, handleSubmit, reset, setError, watch, formState: { errors, isDirty } } =
    useForm<WebsiteFormValues>({ resolver: zodResolver(websiteFormSchema), defaultValues: websiteToForm(settings) })

  useEffect(() => { reset(websiteToForm(settings)) }, [settings, reset])

  const [title, description, promoOn, promoText, promoCode, bannerText] = watch(['seo.homeTitle', 'seo.homeDescription', 'promo.enabled', 'promo.text', 'promo.couponCode', 'consent.bannerText'])

  const review = handleSubmit((values) => {
    const { changes } = diffWebsite(settings, values)
    if (!changes.length) { toast.info('Nothing changed'); return }
    setPending({ values, changes })
  })

  const save = async () => {
    if (!pending) return
    setFormErrors([])
    try {
      const { changes } = await update.mutateAsync(diffWebsite(settings, pending.values).patch)
      toast.success(`${changes.length} setting(s) saved`)
      setPending(null)
    } catch (err) {
      setPending(null)
      setFormErrors(applyServerErrors(err, setError, WEBSITE_SECTIONS))
    }
  }

  const e = errors

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
    <form onSubmit={review} noValidate className="contents">
      {canEdit && (
        <div
          aria-hidden={!(isDirty || atEnd)}
          className={`order-last sticky bottom-0 z-10 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 backdrop-blur transition-all duration-300 ease-out ${isDirty || atEnd ? 'animate-slide-up py-3 opacity-100' : 'pointer-events-none invisible absolute translate-y-4 opacity-0'}`}
        >
          <Button variant="secondary" disabled={!isDirty} onClick={() => reset(websiteToForm(settings))}>Discard changes</Button>
          <Button type="submit" disabled={!isDirty}>Review & save</Button>
        </div>
      )}
      {!canEdit && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <Lock className="h-4 w-4 shrink-0" /> Your role can view these settings but not change them.
        </div>
      )}
      {formErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formErrors.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}

      <fieldset disabled={!canEdit} className="space-y-6">
        <FormSection
          title="Tracking tags"
          description="Loaded on every page of the website once the visitor accepts cookies. Leave a field empty to switch that tag off. If GA4, Google Ads or the Meta Pixel are already set up inside your GTM container, leave them empty here, or every visit and booking is counted twice."
        >
          <FormField label="Google Tag Manager container ID" hint="GTM-XXXXXXX" error={e.tracking?.gtmId?.message}>
            {(f) => <Input {...f} placeholder="GTM-XXXXXXX" autoComplete="off" {...register('tracking.gtmId')} />}
          </FormField>
          <FormField label="GA4 Measurement ID" hint="G-XXXXXXXXXX (Google Analytics → Admin → Data streams)" error={e.tracking?.ga4Id?.message}>
            {(f) => <Input {...f} placeholder="G-XXXXXXXXXX" autoComplete="off" {...register('tracking.ga4Id')} />}
          </FormField>
          <FormField label="Meta Pixel ID" hint="Digits only (Meta Events Manager)" error={e.tracking?.metaPixelId?.message}>
            {(f) => <Input {...f} inputMode="numeric" autoComplete="off" {...register('tracking.metaPixelId')} />}
          </FormField>
          <div />
          <FormField label="Google Ads conversion ID" hint="AW-XXXXXXXXX" error={e.tracking?.googleAdsId?.message}>
            {(f) => <Input {...f} placeholder="AW-123456789" autoComplete="off" {...register('tracking.googleAdsId')} />}
          </FormField>
          <FormField label="Google Ads conversion label" hint="Sent with the booking value when a booking is confirmed" error={e.tracking?.googleAdsLabel?.message}>
            {(f) => <Input {...f} autoComplete="off" {...register('tracking.googleAdsLabel')} />}
          </FormField>
          <FullWidth>
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Google Search Console and Facebook domain verification: use the DNS (TXT record) method with your domain provider. It does not depend on the website and keeps working through redesigns.
            </p>
          </FullWidth>
        </FormSection>

        <FormSection title="Homepage in search results" description="Every other page: Website content → SEO.">
          <FullWidth>
            <FormField label="Page title" required hint={<Counter value={title} max={60} />} error={e.seo?.homeTitle?.message}>
              {(f) => <Input {...f} maxLength={SEO_TITLE_MAX} {...register('seo.homeTitle')} />}
            </FormField>
          </FullWidth>
          <FullWidth>
            <FormField label="Meta description" required hint={<Counter value={description} max={160} />} error={e.seo?.homeDescription?.message}>
              {(f) => <Textarea {...f} rows={3} maxLength={SEO_DESCRIPTION_MAX} {...register('seo.homeDescription')} />}
            </FormField>
          </FullWidth>
          <FullWidth>
            <FormField label="Default share image" hint="Full https:// link to a 1200 × 630 image, used when a page without its own image is shared on WhatsApp, Facebook etc." error={e.seo?.ogImageUrl?.message}>
              {(f) => <Input {...f} type="url" placeholder="https://…" {...register('seo.ogImageUrl')} />}
            </FormField>
          </FullWidth>
          <FullWidth>
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
              <p className="text-xs text-slate-500">Search result preview</p>
              <p className="mt-1 truncate text-base text-[#1a0dab]">{title || 'Page title'}</p>
              <p className="line-clamp-2 text-sm text-slate-600">{description || 'Meta description'}</p>
            </div>
          </FullWidth>
        </FormSection>

        <FormSection title="Offer strip" description="A thin banner across the top of the website, e.g. a coupon. Create the coupon itself under Offers.">
          <FullWidth>
            <Controller control={control} name="promo.enabled" render={({ field }) => (
              <Switch id="promoEnabled" checked={field.value} onChange={field.onChange} disabled={!canEdit} label="Show the offer strip" />
            )} />
          </FullWidth>
          <FullWidth>
            <FormField label="Text" required={promoOn} hint={<Counter value={promoText} max={120} />} error={e.promo?.text?.message}>
              {(f) => <Input {...f} maxLength={120} placeholder="Flat ₹500 off on weekday celebrations" {...register('promo.text')} />}
            </FormField>
          </FullWidth>
          <FormField label="Coupon code" hint="Optional; shown with a copy button" error={e.promo?.couponCode?.message}>
            {(f) => <Input {...f} maxLength={30} className="uppercase" {...register('promo.couponCode')} />}
          </FormField>
          <FormField label="Link" hint="Optional: a site path like /offers or an https:// link" error={e.promo?.link?.message}>
            {(f) => <Input {...f} placeholder="/offers" {...register('promo.link')} />}
          </FormField>
          <FormField label="Show on" required>
            {(f) => <Select {...f} options={[{ value: 'all', label: 'All pages' }, { value: 'home_booking', label: 'Homepage and booking pages' }]} {...register('promo.pages')} />}
          </FormField>
          {promoOn && promoText && (
            <FullWidth>
              <div className="rounded-lg bg-gradient-to-r from-[#5c1535] to-[#7b1535] px-4 py-2 text-center text-sm text-white">
                {promoText}{promoCode && <> · Use code <strong className="text-amber-200">{promoCode.toUpperCase()}</strong></>}
              </div>
            </FullWidth>
          )}
        </FormSection>

        <FormSection
          title="Cookie consent"
          description="The banner every visitor answers once. Essential cookies (booking, sign-in) are always on. Untick a group the site does not use: it is not offered and its tags never load."
        >
          <FullWidth>
            <Controller control={control} name="consent.analytics" render={({ field }) => (
              <Switch id="consentAnalytics" checked={field.value} onChange={field.onChange} disabled={!canEdit} label="Offer Analytics" description="Google Analytics and the site's own visit counts (Reports → Website)." />
            )} />
          </FullWidth>
          <FullWidth>
            <Controller control={control} name="consent.marketing" render={({ field }) => (
              <Switch id="consentMarketing" checked={field.value} onChange={field.onChange} disabled={!canEdit} label="Offer Marketing" description="Meta Pixel, Google Ads and the Meta Conversions API." />
            )} />
          </FullWidth>
          <FullWidth>
            <FormField label="Banner text" required hint={<Counter value={bannerText} max={300} />} error={e.consent?.bannerText?.message}>
              {(f) => <Textarea {...f} rows={2} maxLength={300} {...register('consent.bannerText')} />}
            </FormField>
          </FullWidth>
          <FormField label="Cookie policy link" hint="A site path like /privacy or an https:// link" error={e.consent?.policyUrl?.message}>
            {(f) => <Input {...f} {...register('consent.policyUrl')} />}
          </FormField>
          <FormField label="Banner version" required hint="Raise it after changing what the cookies are used for: every visitor is asked again" error={e.consent?.version?.message}>
            {(f) => <Input {...f} type="number" min={1} max={1000} {...register('consent.version', { valueAsNumber: true })} />}
          </FormField>
        </FormSection>
      </fieldset>



      <div ref={endRef} aria-hidden="true" className="order-last h-px" />

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title="Save these changes?"
        description="The website picks them up within about 10 minutes, or straight away for new visitors."
        confirmLabel="Save settings"
        loading={update.isPending}
        onConfirm={save}
      >
        <ul className="divide-y divide-slate-100 text-sm">
          {pending?.changes.map((c) => (
            <li key={c.path} className="flex items-center justify-between gap-3 py-2">
              <span className="text-slate-600">{settingLabel(c.path)}</span>
              <span className="text-right">
                <span className="text-slate-400 line-through">{formatSettingValue(c.path, c.from)}</span>{' '}
                <span className="font-medium text-slate-900">{formatSettingValue(c.path, c.to)}</span>
              </span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </form>
    <MetaCapiCard />
    <GoogleAdsFeedCard />
    <GoogleReviewsCard />
    <ConsentLogCard />
    </div>
  )
}
