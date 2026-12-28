import { useState } from 'react'
import { Button, FormField, Input, Modal, Select, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useUploadSpend, type SpendPlatform } from '../marketing'

const PLATFORMS: { value: SpendPlatform; label: string }[] = [
  { value: 'google', label: 'Google Ads' },
  { value: 'meta', label: 'Meta Ads' },
  { value: 'other', label: 'Other (influencer, posters, ...)' },
]

/** Google Ads saves some exports as UTF-16; the byte order mark says which. */
async function readText(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8'
  return new TextDecoder(encoding).decode(bytes)
}

export function SpendUploadModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast()
  const upload = useUploadSpend()
  const [platform, setPlatform] = useState<SpendPlatform>('google')
  const [file, setFile] = useState<File | null>(null)

  const submit = async () => {
    if (!file) return
    upload.mutate(
      { platform, csv: await readText(file) },
      {
        onSuccess: (r) => {
          toast.success(`Saved ${formatPaise(r.spendPaise)} for ${r.campaigns} campaign${r.campaigns === 1 ? '' : 's'}, ${formatDate(r.from)} to ${formatDate(r.to)}`)
          setFile(null)
          onOpenChange(false)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !upload.isPending && onOpenChange(next)}
      title="Upload ad spend"
      description="A CSV export with one row per campaign per day. Uploading the same days again replaces them."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={upload.isPending}>Cancel</Button>
          <Button onClick={submit} loading={upload.isPending} disabled={!file}>Upload</Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="Platform">{(f) => <Select {...f} value={platform} onChange={(e) => setPlatform(e.target.value as SpendPlatform)} options={PLATFORMS} />}</FormField>
        <FormField label="CSV file">{(f) => <Input {...f} type="file" accept=".csv,.tsv,.txt" className="pt-2" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />}</FormField>
        <ul className="list-disc space-y-1 pl-5 text-[13px] leading-5 text-slate-500">
          <li>Columns needed: Day, Campaign (name) and Cost / Amount spent (INR).</li>
          <li>The campaign name must match the <code>utm_campaign</code> on the ad links, or add a <code>utm_campaign</code> column.</li>
          <li>Clicks, Impressions and Reach are used when the file has them.</li>
          <li>Dates as YYYY-MM-DD or DD/MM/YYYY.</li>
        </ul>
      </div>
    </Modal>
  )
}
