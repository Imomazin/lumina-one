/**
 * Small Markdown renderer for assistant answers. Builds React elements only, so
 * model output can never inject HTML. Supports headings, paragraphs, lists,
 * tables, bold, inline code and the four basis labels.
 */
import type { ReactNode } from 'react'

const LABELS: Record<string, string> = {
  Record: 'bg-sky-900/60 text-sky-100 border-sky-700',
  Calculation: 'bg-emerald-900/60 text-emerald-100 border-emerald-700',
  Assumption: 'bg-amber-900/60 text-amber-100 border-amber-700',
  Inference: 'bg-violet-900/60 text-violet-100 border-violet-700',
}

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\[(Record|Calculation|Assumption|Inference)\]|\*\*([^*]+)\*\*|`([^`]+)`/g
  let last = 0, i = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = key + '-' + i++
    if (m[1]) out.push(<span key={k} className={'inline-block text-[11px] leading-4 px-1.5 rounded border mr-1 align-middle ' + LABELS[m[1]]} title={m[1] === 'Calculation' ? 'Produced by a Lumina engine' : m[1] === 'Record' ? 'Read from a saved record' : m[1] === 'Assumption' ? 'Input given in the conversation' : 'Interpretation by the assistant'}>{m[1]}</span>)
    else if (m[2]) out.push(<strong key={k}>{m[2]}</strong>)
    else out.push(<code key={k} className="px-1 rounded bg-slate-800 text-[0.9em]">{m[3]}</code>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())

export function Markdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []
  let i = 0, n = 0
  while (i < lines.length) {
    const line = lines[i]
    const key = 'b' + n++
    if (!line.trim()) { i++; continue }
    const h = /^(#{1,4})\s+(.*)$/.exec(line)
    if (h) { blocks.push(<p key={key} className="font-semibold text-slate-50 mt-4 mb-1">{inline(h[2], key)}</p>); i++; continue }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const head = cells(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]))
      blocks.push(<div key={key} className="overflow-x-auto my-3"><table className="text-sm border-collapse min-w-full">
        <thead><tr>{head.map((c, j) => <th key={j} scope="col" className="text-left font-medium border-b border-slate-600 px-2 py-1.5">{inline(c, key + 'h' + j)}</th>)}</tr></thead>
        <tbody>{rows.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className="border-b border-slate-800 px-2 py-1.5 align-top">{inline(c, key + 'r' + ri + j)}</td>)}</tr>)}</tbody>
      </table></div>)
      continue
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items: string[] = []
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))
      const List = ordered ? 'ol' : 'ul'
      blocks.push(<List key={key} className={(ordered ? 'list-decimal' : 'list-disc') + ' pl-5 my-2 space-y-1'}>{items.map((it, j) => <li key={j}>{inline(it, key + j)}</li>)}</List>)
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s|^\s*([-*]|\d+\.)\s+|^\s*\|/.test(lines[i])) para.push(lines[i++])
    if (!para.length) para.push(lines[i++])
    blocks.push(<p key={key} className="my-2 leading-relaxed">{inline(para.join(' '), key)}</p>)
  }
  return <div className="break-words">{blocks}</div>
}
