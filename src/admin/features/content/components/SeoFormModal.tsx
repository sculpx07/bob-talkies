import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, FormField, Input, Modal, Textarea, useToast } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { CharCount, SeoPreview } from '@/admin/components/ui/SeoPreview'
import { errorMessage } from '@/admin/lib/api/errors'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import type { SeoRow, SeoText } from '../seoRows'

const text = (min: number, max: number) => z.string().trim().min(min, `At least ${min} characters`).max(max, `At most ${max} characters`)
/** the homepage needs both texts (same minimum as Settings → Website) */
const schemaFor = (required = false) =>
  z.object({ title: text(required ? 10 : 0, SEO_TITLE_MAX), description: text(required ? 50 : 0, SEO_DESCRIPTION_MAX) })

/** Edits the search-result title and description of one page. */
export function SeoFormModal({ row, onClose }: { row: SeoRow | null; onClose: () => void }) {
  const toast = useToast()
  const [formError, setFormError] = useState('')
  const schema = useMemo(() => schemaFor(row?.required), [row?.required])
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting, isDirty } } = useForm<SeoText>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '' },
  })
  const [title, description] = watch(['title', 'description'])

  // filled once per page opened: a refresh of the list must not undo what is being typed
  const path = row?.path
  useEffect(() => {
    if (row) reset({ title: row.title, description: row.description })
    setFormError('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, reset])

  const submit = handleSubmit(async (values) => {
    if (!row) return
    setFormError('')
    try {
      await row.save(values)
      toast.success(`${row.name} saved`)
      onClose()
    } catch (err) {
      setFormError(errorMessage(err))
    }
  })

  return (
    <Modal
      open={row !== null}
      onOpenChange={(open) => !open && onClose()}
      size="lg"
      title={row ? `SEO: ${row.name}` : 'SEO'}
      description="How this page appears in Google, in the browser tab and when its link is shared."
      footer={row?.canEdit
        ? <><Button variant="secondary" className={PILL_SECONDARY} onClick={onClose}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting} disabled={!isDirty}>Save</Button></>
        : <Button variant="secondary" className={PILL_SECONDARY} onClick={onClose}>Close</Button>}
    >
      {row && (
        <form onSubmit={submit} noValidate className={SOFT_MODAL}>
          <fieldset disabled={!row.canEdit} className="space-y-5">
            {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
            {row.noindex && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">This page is kept out of Google. These texts still show in the browser tab and in shared links.</p>}
            <FormField label="Page title" required={row.required} hint={<CharCount value={title} max={SEO_TITLE_MAX} />} error={errors.title?.message}>
              {(f) => <Input {...f} maxLength={SEO_TITLE_MAX} placeholder={row.fallback.title} {...register('title')} />}
            </FormField>
            <FormField label="Meta description" required={row.required} hint={<CharCount value={description} max={SEO_DESCRIPTION_MAX} />} error={errors.description?.message}>
              {(f) => <Textarea {...f} rows={4} maxLength={SEO_DESCRIPTION_MAX} placeholder={row.fallback.description} {...register('description')} />}
            </FormField>
            <SeoPreview path={row.path} title={title} description={description} fallbackTitle={row.fallback.title} fallbackDescription={row.fallback.description} />
            <p className="text-xs text-slate-500">
              Google usually shows about 60 characters of the title and 160 of the description.{!row.required && ' Leave a field empty to use the built-in text.'}
            </p>
          </fieldset>
        </form>
      )}
    </Modal>
  )
}
