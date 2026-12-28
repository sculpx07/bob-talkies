import { Clapperboard } from 'lucide-react'
import { PartySelect } from '@/components/ui/PartySelect'
import { useTheatres } from '@/features/catalog/api'

/** "Preferred theatre" of the enquiry forms (optional). Nothing is shown until the theatres have loaded. */
export function TheatreField({ id, value, onChange }: { id: string; value: string; onChange: (theatreId: string) => void }) {
  const { data: theatres } = useTheatres()
  if (!theatres?.length) return null
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-text-secondary">Preferred theatre</label>
      <PartySelect
        id={id}
        value={value}
        onValueChange={onChange}
        options={theatres.map((t) => ({ value: t.id, label: t.name }))}
        placeholder="Select (optional)"
        icon={<Clapperboard size={16} />}
        className="h-[46px] rounded-xl text-[15px]"
      />
    </div>
  )
}
