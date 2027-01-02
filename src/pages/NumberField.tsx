import { useState } from 'react'
import { type ZodTypeAny } from 'zod'

const input = 'block w-full bg-[#10171b] border border-[#3b4c52] rounded p-2 mt-1 tabular-nums'

/** Text-backed number input that only commits values its schema accepts. */
export function NumberField({ label, value, schema, onCommit, suffix, hideLabel, disabled, note }: { label: string; value: number; schema: ZodTypeAny; onCommit: (v: number) => void; suffix?: string; hideLabel?: boolean; disabled?: boolean; note?: string }) {
  const [text, setText] = useState(String(value))
  const [error, setError] = useState('')
  const [last, setLast] = useState(value)
  if (value !== last) { setLast(value); setText(String(value)); setError('') }
  return <label className="text-sm block"><span className={hideLabel ? 'sr-only' : ''}>{label}</span>{suffix && <span className="text-slate-400"> ({suffix})</span>}
    <input inputMode="decimal" className={input + (error ? ' border-rose-400' : '') + (disabled ? ' opacity-60' : '')} value={text} aria-invalid={!!error} disabled={disabled}
      onChange={e => {
        setText(e.target.value)
        const n = Number(e.target.value)
        if (e.target.value.trim() === '' || !Number.isFinite(n)) { setError('Enter a number'); return }
        const ok = schema.safeParse(n)
        if (ok.success) { setError(''); setLast(n); onCommit(n); return }
        const issue = ok.error.issues[0] as { code?: string; minimum?: number | bigint; maximum?: number | bigint } | undefined
        setError(issue?.code === 'too_small' ? 'Must be at least ' + String(issue.minimum) : issue?.code === 'too_big' ? 'Must be at most ' + String(issue.maximum) : issue?.code === 'invalid_type' ? 'Enter a whole number' : 'Invalid value')
      }} />
    {error && <span className="text-xs text-rose-300">{error}</span>}{note && <span className="text-xs text-slate-400">{note}</span>}</label>
}
