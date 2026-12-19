import { useEffect, useMemo, useRef, useState } from 'react'
import { FORM_SKIN } from '@/admin/components/ui/pillStyles'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from 'react-router-dom'
import { ExternalLink, Eye, EyeOff, ImagePlus, MoreHorizontal, Trash2 } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, ConfirmDialog, ErrorState, FormField, FormSection, FullWidth, IconButton, Input, LoadingBlock, Menu, SegmentedControl, TagInput, Textarea, useToast,
} from '@/admin/components/ui'
import { CharCount, SeoPreview } from '@/admin/components/ui/SeoPreview'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { IMAGE_UPLOAD } from '@/admin/constants/catalog'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import { formatDateTime } from '@/admin/lib/utils/date'
import { ImageLinkField } from '@/admin/features/content/components/ImageLinkField'
import { Markdown, type MarkdownClasses } from '@/lib/markdown'
import { markdownToText } from '@/lib/markdownParse'
import { uploadBlogImage, useBlogCategories, useBlogPost, useCreateBlogPost, useDeleteBlogPost, useSetBlogStatus, useUpdateBlogPost } from '../api'
import { BLOG_FORM_FIELDS, blogFieldMap, blogFormSchema, blogToForm, emptyBlogForm, formToBlogInput, suggestSlug, type BlogFormValues } from '../schema'
import type { BlogStatus } from '../types'

/** The preview's look (admin colours; the website uses its own). */
const PREVIEW: MarkdownClasses = {
  h2: 'mt-6 mb-2 text-lg font-semibold text-slate-900',
  h3: 'mt-5 mb-2 font-semibold text-slate-900',
  h4: 'mt-4 mb-1 font-medium text-slate-900',
  p: 'mb-3 leading-relaxed',
  ul: 'mb-3 list-disc space-y-1 pl-5',
  ol: 'mb-3 list-decimal space-y-1 pl-5',
  quote: 'mb-3 border-l-2 border-slate-300 pl-3 italic',
  hr: 'my-5 border-slate-200',
  link: 'text-violet-700 underline',
  img: 'my-3 max-h-80 rounded-lg',
  code: 'rounded bg-slate-100 px-1 py-0.5 text-[0.9em]',
  strong: 'font-semibold text-slate-900',
}

const SYNTAX_HELP = '## Heading · **bold** · *italic* · [link text](/book) · ![alt text](picture link "picture title") · - list item · 1. numbered · > quote · --- line'

/** Admin → Blog → a post: write, preview, publish. */
export default function BlogEditorPage() {
  const { id = '' } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  const { can } = useAuth()
  const query = useBlogPost(id)
  const categories = useBlogCategories()
  const create = useCreateBlogPost()
  const update = useUpdateBlogPost(id)
  const setStatus = useSetBlogStatus()
  const remove = useDeleteBlogPost()
  const confirmDelete = useDisclosure()
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const [uploading, setUploading] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const post = query.data
  const readOnly = !can(PERMISSIONS.BLOG_EDIT)
  const defaults = useMemo(() => (post ? blogToForm(post) : emptyBlogForm()), [post])

  // Visual only: the action bar slides in once the form is edited or the end of the form is reached.
  const endRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    const el = endRef.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const { register, control, handleSubmit, reset, setError, setValue, getValues, watch, formState: { errors, isSubmitting, isDirty, dirtyFields } } =
    useForm<BlogFormValues>({ resolver: zodResolver(blogFormSchema), defaultValues: defaults })

  useEffect(() => { reset(defaults) }, [defaults, reset])

  const [title, slug, excerpt, body, coverImage, seoTitle, seoDescription] = watch(['title', 'slug', 'excerpt', 'body', 'coverImage', 'seoTitle', 'seoDescription'])

  // a new post takes its address from the title until the address is typed by hand
  useEffect(() => {
    if (isNew && !dirtyFields.slug) setValue('slug', suggestSlug(title ?? ''))
  }, [title]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Saves; `status` publishes or keeps a new post as a draft. */
  const save = (status?: BlogStatus) => handleSubmit(async (values) => {
    setFormErrors([])
    try {
      const input = formToBlogInput(values, post, status)
      if (isNew) {
        const created = await create.mutateAsync(input)
        toast.success(status === 'published' ? 'Post published' : 'Draft saved', status === 'published' ? `It is live at /blog/${created.slug}` : 'Only staff can see it until you publish it.')
        navigate(`/blog/${created.id}`, { replace: true })
      } else {
        await update.mutateAsync(input)
        toast.success('Changes saved')
      }
    } catch (err) {
      setFormErrors(applyServerErrors(err, setError, BLOG_FORM_FIELDS, blogFieldMap))
    }
  })

  /** Uploads a picture and puts it in the article where the cursor is. */
  async function insertPicture(file?: File) {
    if (!file) return
    if (!(IMAGE_UPLOAD.accept as readonly string[]).includes(file.type)) return toast.info('File skipped', 'Pick a JPG, PNG, WebP, AVIF or GIF picture.')
    if (file.size > IMAGE_UPLOAD.maxFileMb * 1024 * 1024) return toast.info('File skipped', `Pictures can be up to ${IMAGE_UPLOAD.maxFileMb} MB.`)
    setUploading(true)
    try {
      const url = await uploadBlogImage(file)
      const text = getValues('body') ?? ''
      const at = bodyRef.current?.selectionStart ?? text.length
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      const snippet = `\n\n![${alt}](${url})\n\n`
      setValue('body', `${text.slice(0, at)}${snippet}${text.slice(at)}`.replace(/^\n+/, ''), { shouldDirty: true })
    } catch (err) {
      toast.error('Upload failed', errorMessage(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  if (!isNew && query.isLoading) return <LoadingBlock />
  if (!isNew && (query.error || !post)) return <ErrorState error={query.error} retry={() => query.refetch()} title="Could not load this post" />

  const published = post?.status === 'published'
  const scheduled = published && post?.publishedAt && new Date(post.publishedAt) > new Date()
  const bodyField = register('body')
  const fallbackDescription = excerpt?.trim() || markdownToText(body ?? '').slice(0, 160)

  return (
    <>
      <PageHeader
        title={isNew ? 'New post' : post!.title}
        back={{ to: '/blog', label: 'Blog' }}
        description={
          post ? (
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone={scheduled ? 'warning' : published ? 'success' : 'neutral'} dot>{scheduled ? `Scheduled for ${formatDateTime(post.publishedAt)}` : published ? 'Published' : 'Draft'}</Badge>
              <span className="font-mono text-xs">/blog/{post.slug}</span>
              <span className="text-slate-300">·</span>
              <span>Updated {formatDateTime(post.updatedAt)}{post.updatedBy ? ` by ${post.updatedBy.name}` : ''}</span>
            </span>
          ) : 'Write in Markdown. A new post is a draft until you publish it.'
        }
        actions={post && (
          <>
            {published && !scheduled && (
              <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer"><Button variant="secondary" leftIcon={<ExternalLink className="h-4 w-4" />}>View post</Button></a>
            )}
            <Can permission={PERMISSIONS.BLOG_EDIT}>
              <Button
                variant={published ? 'secondary' : 'primary'}
                leftIcon={published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                loading={setStatus.isPending}
                disabled={isDirty}
                title={isDirty ? 'Save your changes first' : undefined}
                onClick={() => setStatus.mutate({ id: post.id, status: published ? 'draft' : 'published' }, {
                  onSuccess: (p) => toast.success(published ? 'Post unpublished' : 'Post published', published ? 'It is a draft again.' : `It is live at /blog/${p.slug}`),
                  onError: (err) => toast.error(published ? 'Could not unpublish' : 'Could not publish', errorMessage(err)),
                })}
              >
                {published ? 'Unpublish' : 'Publish'}
              </Button>
            </Can>
            <Can permission={PERMISSIONS.BLOG_DELETE}>
              <Menu
                trigger={<IconButton label="More actions" variant="secondary"><MoreHorizontal className="h-4 w-4" /></IconButton>}
                items={[{ label: 'Delete post', icon: <Trash2 />, danger: true, onSelect: confirmDelete.open }]}
              />
            </Can>
          </>
        )}
      />

      <form onSubmit={save()} noValidate className={FORM_SKIN}>
        {formErrors.length > 0 && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formErrors.map((m) => <p key={m}>{m}</p>)}
          </div>
        )}

        <fieldset disabled={readOnly} className={FORM_SKIN}>
          <FormSection title="Post" description="The title is the article's heading. The address is where it lives on the website.">
            <FullWidth>
              <FormField label="Title" required error={errors.title?.message}>
                {(f) => <Input {...f} maxLength={150} placeholder="e.g. 10 Birthday Surprise Ideas in Hyderabad" {...register('title')} />}
              </FormField>
            </FullWidth>
            <FormField
              label="Address"
              hint={post?.previousSlugs.length ? `Changing it keeps the old link working. Old links: ${post.previousSlugs.map((s) => `/blog/${s}`).join(', ')}` : isNew ? 'Made from the title; you can change it' : 'Changing it keeps the old link working'}
              error={errors.slug?.message}
            >
              {(f) => <Input {...f} leading="/blog/" className="pl-14 font-mono" {...register('slug')} />}
            </FormField>
            <FormField label="Category" hint="Used for the blog's filter, e.g. Birthday, Guides" error={errors.category?.message}>
              {(f) => (
                <>
                  <Input {...f} maxLength={40} list="blog-categories" {...register('category')} />
                  <datalist id="blog-categories">{categories.data?.map((c) => <option key={c} value={c} />)}</datalist>
                </>
              )}
            </FormField>
            <FormField label="Author" error={errors.authorName?.message}>
              {(f) => <Input {...f} maxLength={80} {...register('authorName')} />}
            </FormField>
            <FormField label="Date" hint="Shown on the post. Empty = the day it is published; a later date schedules it" error={errors.publishedOn?.message}>
              {(f) => <Input {...f} type="date" {...register('publishedOn')} />}
            </FormField>
            <FullWidth>
              <FormField label="Tags" hint="Optional keywords; press Enter after each" error={errors.tags?.message}>
                {(f) => (
                  <Controller control={control} name="tags" render={({ field }) => (
                    <TagInput {...f} value={field.value} onChange={field.onChange} max={12} placeholder="Type a tag and press Enter" />
                  )} />
                )}
              </FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Cover picture" hint="Shown on the blog list and at the top of the post. Landscape (16:9) fits best." error={errors.coverImage?.message}>
                {(f) => (
                  <Controller control={control} name="coverImage" render={({ field }) => (
                    <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} previewClassName="h-16 w-28" />
                  )} />
                )}
              </FormField>
            </FullWidth>
            <FormField label="Picture alt text" hint="Describes the picture for screen readers and Google. Empty = the post title." error={errors.coverImageAlt?.message}>
              {(f) => <Input {...f} maxLength={150} placeholder="e.g. Couple celebrating a birthday in a private theatre" {...register('coverImageAlt')} />}
            </FormField>
            <FormField label="Picture title" hint="Shown when someone hovers over the picture (optional)" error={errors.coverImageTitle?.message}>
              {(f) => <Input {...f} maxLength={150} placeholder="e.g. Birthday surprise at BOB Talkies" {...register('coverImageTitle')} />}
            </FormField>
            <FullWidth>
              <FormField label="Summary" hint="One or two sentences on the blog list and under the title" error={errors.excerpt?.message}>
                {(f) => <Textarea {...f} rows={2} maxLength={400} {...register('excerpt')} />}
              </FormField>
            </FullWidth>
          </FormSection>

          <FormSection title="Article" description="Written in Markdown. Use Preview to check how it reads.">
            <FullWidth>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <SegmentedControl label="Editor view" value={mode} onChange={setMode} options={[{ value: 'write', label: 'Write' }, { value: 'preview', label: 'Preview' }]} />
                {mode === 'write' && !readOnly && (
                  <>
                    <input ref={fileInput} type="file" accept={IMAGE_UPLOAD.accept.join(',')} className="hidden" onChange={(e) => insertPicture(e.target.files?.[0])} />
                    <Button variant="secondary" size="sm" leftIcon={<ImagePlus className="h-4 w-4" />} loading={uploading} onClick={() => fileInput.current?.click()}>Insert picture</Button>
                  </>
                )}
              </div>
              {mode === 'write' ? (
                <FormField label="Text" hint={SYNTAX_HELP} error={errors.body?.message}>
                  {(f) => (
                    <Textarea
                      {...f}
                      rows={22}
                      className="font-mono text-[13px] leading-6"
                      placeholder={'Start writing…\n\n## A heading\n\nA paragraph with **bold** words and a [link](/book).'}
                      {...bodyField}
                      ref={(el) => { bodyField.ref(el); bodyRef.current = el }}
                    />
                  )}
                </FormField>
              ) : (
                // links are not followed inside the preview
                <div className="min-h-[200px] rounded-lg border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700" onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault() }}>
                  {body?.trim() ? <Markdown source={body} classes={PREVIEW} /> : <p className="text-slate-400">Nothing written yet.</p>}
                </div>
              )}
            </FullWidth>
          </FormSection>

          <FormSection title="Search & sharing" description="How the post looks in Google and when shared. Empty fields are made from the title, summary and cover picture.">
            <FullWidth>
              <FormField label="Page title" hint={<CharCount value={seoTitle} max={SEO_TITLE_MAX} />} error={errors.seoTitle?.message}>
                {(f) => <Input {...f} maxLength={SEO_TITLE_MAX} placeholder={`${title || 'Post title'} | BOB Talkies Blog`} {...register('seoTitle')} />}
              </FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Meta description" hint={<CharCount value={seoDescription} max={SEO_DESCRIPTION_MAX} />} error={errors.seoDescription?.message}>
                {(f) => <Textarea {...f} rows={2} maxLength={SEO_DESCRIPTION_MAX} placeholder={fallbackDescription} {...register('seoDescription')} />}
              </FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Share picture" hint="Shown when the post is shared on WhatsApp or Facebook (1200 × 630 fits best). Empty = the cover picture." error={errors.ogImage?.message}>
                {(f) => (
                  <Controller control={control} name="ogImage" render={({ field }) => (
                    <ImageLinkField {...f} value={field.value} onChange={field.onChange} disabled={readOnly} previewClassName="h-16 w-28" />
                  )} />
                )}
              </FormField>
            </FullWidth>
            <FullWidth>
              <SeoPreview
                path={`/blog/${slug || 'your-post'}`}
                title={seoTitle}
                description={seoDescription}
                fallbackTitle={`${title || 'Post title'} | BOB Talkies Blog`}
                fallbackDescription={fallbackDescription}
              />
              {!coverImage && <p className="mt-2 text-xs text-slate-500">Tip: add a cover picture; posts with a picture get more clicks when shared.</p>}
            </FullWidth>
          </FormSection>
        </fieldset>

        {!readOnly && (
          <div
            aria-hidden={!(isDirty || isSubmitting || atEnd)}
            className={`sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur transition-all duration-300 ease-out sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${isDirty || isSubmitting || atEnd ? 'translate-y-0 opacity-100' : 'pointer-events-none invisible translate-y-4 opacity-0'}`}
          >
            <Button variant="secondary" onClick={() => navigate('/blog')} disabled={isSubmitting}>Cancel</Button>
            {isNew ? (
              <>
                <Button variant="secondary" type="submit" loading={isSubmitting}>Save draft</Button>
                <Button onClick={save('published')} loading={isSubmitting}>Publish</Button>
              </>
            ) : (
              <Button type="submit" loading={isSubmitting} disabled={!isDirty && !isSubmitting}>Save changes</Button>
            )}
          </div>
        )}
        <div ref={endRef} aria-hidden="true" className="h-px" />
      </form>

      {post && (
        <ConfirmDialog
          open={confirmDelete.isOpen}
          onOpenChange={confirmDelete.setOpen}
          title={`Delete “${post.title}”?`}
          description="The post leaves the website and its link stops working. To keep it for later, unpublish it instead."
          confirmLabel="Delete post"
          tone="danger"
          loading={remove.isPending}
          onConfirm={() => remove.mutate(post.id, {
            onSuccess: () => { toast.success('Post deleted'); navigate('/blog', { replace: true }) },
            onError: (err) => toast.error('Could not delete', errorMessage(err)),
          })}
        />
      )}
    </>
  )
}
