import type { ChangeEvent } from 'react'
import { BadgePercent } from 'lucide-react'
import { Card, CardBody, CardHeader, FormField, Input, MoneyInput, SegmentedControl, Switch } from '@/admin/components/ui'
import { formatPaise } from '@/admin/lib/utils/money'
import { MANUAL_DISCOUNT_TYPES, type DiscountDraft } from '../manualDiscount'

/**
 * Staff instant discount: % or ₹ off, with a reason that is kept on the booking.
 * appliedPaise is what the live quote actually took off (it never goes below zero).
 */
export function InstantDiscountCard({ value, onChange, errors, appliedPaise }: {
  value: DiscountDraft
  onChange: (next: DiscountDraft) => void
  errors?: { amount?: string; reason?: string }
  appliedPaise?: number
}) {
  const set = (patch: Partial<DiscountDraft>) => onChange({ ...value, ...patch })
  return (
    <Card>
      <CardHeader title="Instant discount" description="Taken after any coupon or regular-customer discount." />
      <CardBody className="space-y-3">
        <Switch id="instantDiscount" checked={value.enabled} onChange={(enabled) => set({ enabled })} label="Give a discount" />
        {value.enabled && (
          <>
            <SegmentedControl
              label="Discount type"
              value={value.type}
              onChange={(type) => set({ type, amount: Number.NaN })}
              options={MANUAL_DISCOUNT_TYPES}
            />
            <FormField label={value.type === 'percent' ? 'Percentage' : 'Amount'} required error={errors?.amount}>
              {(f) => {
                const amount = Number.isNaN(value.amount) ? '' : value.amount
                const change = (e: ChangeEvent<HTMLInputElement>) => set({ amount: e.target.value === '' ? Number.NaN : Number(e.target.value) })
                return value.type === 'percent'
                  ? <Input {...f} type="number" inputMode="decimal" min={0} max={100} step="0.5" trailing="%" value={amount} onChange={change} />
                  : <MoneyInput {...f} value={amount} onChange={change} />
              }}
            </FormField>
            <FormField label="Reason" required error={errors?.reason} hint="Kept on the booking, e.g. regular customer, delay on our side">
              {(f) => <Input {...f} maxLength={200} value={value.reason} onChange={(e) => set({ reason: e.target.value })} />}
            </FormField>
            {appliedPaise !== undefined && appliedPaise > 0 && (
              <p className="flex items-center gap-1.5 text-sm text-emerald-700"><BadgePercent className="h-4 w-4" />−{formatPaise(appliedPaise)} on this booking</p>
            )}
          </>
        )}
      </CardBody>
    </Card>
  )
}
