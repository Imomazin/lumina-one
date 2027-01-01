import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { readEvents, type ClientEvent } from './client'
import { reduce, type Turn } from './store'
import { Markdown } from './Markdown'

function streamOf(chunks: string[]) {
  const enc = new TextEncoder()
  return new ReadableStream<Uint8Array>({ start(c) { for (const x of chunks) c.enqueue(enc.encode(x)); c.close() } })
}

describe('event stream parsing', () => {
  it('reassembles frames split across chunks', async () => {
    const events: ClientEvent[] = []
    await readEvents(streamOf(['data: {"type":"te', 'xt","delta":"Hel"}\n', '\ndata: {"type":"text","delta":"lo"}\n\ndata: {bad}\n\n']), e => events.push(e))
    expect(events).toEqual([{ type: 'text', delta: 'Hel' }, { type: 'text', delta: 'lo' }])
  })
})

describe('conversation state', () => {
  const base: Turn = { id: 't', question: 'q', answer: '', provider: 'hosted', dataset: '', datasetLabel: '', tools: [], proposals: [], notices: [], untraced: [], error: null, usage: null, model: null, state: 'streaming' }
  it('accumulates text and ends on done or error', () => {
    let t = reduce(base, { type: 'text', delta: 'a' })
    t = reduce(t, { type: 'text', delta: 'b' })
    expect(t.answer).toBe('ab')
    expect(reduce(t, { type: 'done', answer: 'ab', untraced: ['9.9'], usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0 }, model: 'm', rounds: 1, stopReason: 'end_turn' })).toMatchObject({ state: 'done', untraced: ['9.9'] })
    expect(reduce(t, { type: 'error', code: 'x', message: 'y' }).state).toBe('error')
  })
})

describe('answer rendering', () => {
  it('renders model HTML as text, never as markup', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { text: '<img src=x onerror=alert(1)> **bold**' }))
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img')
    expect(html).toContain('<strong>bold</strong>')
  })
  it('renders tables and basis labels', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { text: '[Calculation] NPV\n\n| A | B |\n|---|---|\n| 1 | 2 |' }))
    expect(html).toContain('<table')
    expect(html).toContain('Calculation</span>')
  })
})
