import { useId, useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

interface TagInputProps {
  value: string[]
  onChange: (value: string[]) => void
  /** offered as quick picks and in the browser's autocomplete */
  suggestions?: string[]
  /** shows a friendlier label for a stored value (e.g. slug -> "Date night") */
  formatTag?: (tag: string) => string
  /** turns typed text into the stored value (e.g. "Date Night" -> "date-night") */
  normalize?: (text: string) => string
  placeholder?: string
  max?: number
  id?: string
  invalid?: boolean
  describedBy?: string
}

/** List of short values (facilities, occasions). Enter or comma adds; Backspace removes the last. */
export function TagInput({
  value, onChange, suggestions = [], formatTag = (t) => t, normalize = (t) => t.trim(),
  placeholder = 'Type and press Enter', max = 50, id, invalid, describedBy,
}: TagInputProps) {
  const [text, setText] = useState('')
  const listId = useId()

  const add = (raw: string) => {
    const tag = normalize(raw)
    if (!tag || value.includes(tag) || value.length >= max) return
    onChange([...value, tag])
  }
  const remove = (tag: string) => onChange(value.filter((t) => t !== tag))

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && text.trim()) {
      e.preventDefault()
      add(text)
      setText('')
    } else if (e.key === 'Backspace' && !text && value.length) {
      remove(value[value.length - 1])
    }
  }

  const unused = suggestions.filter((s) => !value.includes(normalize(s)))

  return (
    <div className="space-y-2">
      <div className={cn('field flex min-h-11 flex-wrap items-center gap-1.5 py-1.5 focus-within:ring-2 focus-within:ring-violet-500', invalid && 'field-invalid')}>
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-violet-100 py-1 pl-3 pr-1.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">
            {formatTag(tag)}
            <button type="button" onClick={() => remove(tag)} className="focus-ring rounded-full text-violet-400 hover:text-violet-700 dark:hover:text-white" aria-label={`Remove ${formatTag(tag)}`}>
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          list={suggestions.length ? listId : undefined}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => { if (text.trim()) { add(text); setText('') } }}
          placeholder={value.length ? '' : placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="min-w-[8rem] flex-1 border-0 bg-transparent p-0 text-sm focus:outline-none focus:ring-0"
        />
      </div>
      {suggestions.length > 0 && (
        <>
          <datalist id={listId}>{unused.map((s) => <option key={s} value={s} />)}</datalist>
          {unused.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {unused.slice(0, 12).map((s) => (
                <button key={s} type="button" onClick={() => add(s)} className="focus-ring rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_6px_14px_-8px_rgba(79,70,229,0.3)] transition-transform hover:text-violet-700 active:scale-95 dark:bg-white/10 dark:text-slate-300 dark:shadow-none dark:hover:bg-violet-500/20 dark:hover:text-violet-200">
                  + {formatTag(normalize(s))}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
