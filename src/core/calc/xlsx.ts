/**
 * Minimal, strict reader and writer for Office Open XML workbooks (.xlsx).
 *
 * Reading: the ZIP container is parsed from its central directory, every part
 * is checked against its CRC-32 and declared size, and deflated parts are
 * inflated with the platform DecompressionStream. One worksheet is returned
 * as rows of cell values. Anything the reader cannot interpret with certainty
 * is rejected with a message: legacy .xls files, encrypted or ZIP64
 * workbooks, error cells and formulas without a saved result.
 *
 * Writing: a stored (uncompressed) ZIP with one worksheet per sheet, used for
 * downloadable templates.
 */

export type Cell = string | number | boolean | null
export interface ReadCell { value: Cell; date: boolean }
export interface ReadSheet { name: string; sheets: string[]; rows: ReadCell[][] }

export class WorkbookError extends Error {}

const MAX_FILE = 5 * 1024 * 1024
const MAX_PART = 50 * 1024 * 1024
const MAX_ROWS = 20000

// ---------------------------------------------------------------- CRC-32

const crcTable = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

// ---------------------------------------------------------------- ZIP

async function inflate(data: Uint8Array, expected: number): Promise<Uint8Array> {
  const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(data); c.close() } })
    .pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)
  const reader = stream.getReader()
  const out = new Uint8Array(expected)
  let at = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (at + value.length > expected) { await reader.cancel(); throw new WorkbookError('The workbook is damaged: a part is larger than declared.') }
    out.set(value, at); at += value.length
  }
  if (at !== expected) throw new WorkbookError('The workbook is damaged: a part is shorter than declared.')
  return out
}

export async function unzip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new WorkbookError('The file is not a valid .xlsx workbook.')
  const count = view.getUint16(eocd + 10, true)
  let at = view.getUint32(eocd + 16, true)
  if (count === 0xffff || at === 0xffffffff) throw new WorkbookError('ZIP64 workbooks are not supported. Save the workbook again as .xlsx or CSV.')
  const files = new Map<string, Uint8Array>()
  let total = 0
  for (let n = 0; n < count; n++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw new WorkbookError('The workbook is damaged: its directory cannot be read.')
    const flags = view.getUint16(at + 8, true)
    const method = view.getUint16(at + 10, true)
    const crc = view.getUint32(at + 16, true)
    const size = view.getUint32(at + 20, true)
    const raw = view.getUint32(at + 24, true)
    const nameLen = view.getUint16(at + 28, true), extraLen = view.getUint16(at + 30, true), commentLen = view.getUint16(at + 32, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen))
    at += 46 + nameLen + extraLen + commentLen
    if (flags & 1) throw new WorkbookError('The workbook is password protected. Remove the password and try again.')
    if (name.endsWith('/')) continue
    if (raw > MAX_PART || (total += raw) > MAX_PART * 2) throw new WorkbookError('The workbook is too large to import.')
    if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) throw new WorkbookError('The workbook is damaged: a part cannot be found.')
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    if (start + size > bytes.length) throw new WorkbookError('The workbook is damaged: a part is cut short.')
    const data = bytes.subarray(start, start + size)
    let out: Uint8Array
    if (method === 0) { if (size !== raw) throw new WorkbookError('The workbook is damaged: a stored part has the wrong size.'); out = data }
    else if (method === 8) out = await inflate(data, raw)
    else throw new WorkbookError('The workbook uses an unsupported compression method.')
    if (crc32(out) !== crc) throw new WorkbookError('The workbook is damaged: a part failed its checksum.')
    files.set(name, out)
  }
  return files
}

// ---------------------------------------------------------------- reader

const SSML = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

function xml(files: Map<string, Uint8Array>, path: string): Document | null {
  const part = files.get(path)
  if (!part) return null
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(part), 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new WorkbookError('The workbook is damaged: ' + path + ' is not valid XML.')
  return doc
}
const all = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS(SSML, tag))
const textOf = (el: Element) => all(el, 't').filter(t => t.parentElement === el || t.parentElement?.localName === 'r' && t.parentElement.parentElement === el).map(t => t.textContent ?? '').join('')

function resolve(base: string, target: string) {
  if (target.startsWith('/')) return target.slice(1)
  const parts = base.split('/').slice(0, -1)
  for (const seg of target.split('/')) { if (seg === '..') parts.pop(); else if (seg !== '.') parts.push(seg) }
  return parts.join('/')
}

const builtInDates = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58])
const isDateCode = (code: string) => /[dmy]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''))

function columnIndex(ref: string): number {
  const letters = /^([A-Z]{1,3})\d+$/.exec(ref)?.[1]
  if (!letters) return -1
  let n = 0
  for (const ch of letters) n = n * 26 + ch.charCodeAt(0) - 64
  return n - 1
}

/** Excel serial date in the 1900 system (the reader converts 1904 workbooks) to an ISO date. */
export function serialToDate(serial: number): string {
  return new Date(Math.round((serial - 25569) * 86400000)).toISOString().slice(0, 10)
}

/**
 * Reads one worksheet: the sheet named `prefer` when present, otherwise the
 * first. Throws WorkbookError with a plain message for anything it cannot
 * read with certainty.
 */
export async function readWorkbook(bytes: Uint8Array, prefer?: string): Promise<ReadSheet> {
  if (bytes.length > MAX_FILE) throw new WorkbookError('The file is larger than 5 MB.')
  if (bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0)
    throw new WorkbookError('This is an older .xls workbook or an encrypted file. Save it as .xlsx or CSV and try again.')
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new WorkbookError('The file is not a valid .xlsx workbook.')
  const files = await unzip(bytes)
  if (files.has('xl/vbaProject.bin')) throw new WorkbookError('Workbooks with macros are not accepted. Save a copy as .xlsx without macros.')
  const workbook = xml(files, 'xl/workbook.xml')
  if (!workbook) throw new WorkbookError(files.has('xl/workbook.bin') ? 'Binary .xlsb workbooks are not supported. Save as .xlsx or CSV.' : 'The file is not a valid .xlsx workbook.')
  const date1904 = all(workbook, 'workbookPr')[0]?.getAttribute('date1904') === '1' || all(workbook, 'workbookPr')[0]?.getAttribute('date1904') === 'true'
  const rels = xml(files, 'xl/_rels/workbook.xml.rels')
  const targets = new Map(Array.from(rels?.getElementsByTagName('Relationship') ?? []).map(r => [r.getAttribute('Id'), r.getAttribute('Target') ?? '']))
  const sheets = all(workbook, 'sheet').map(s => ({ name: s.getAttribute('name') ?? '', path: resolve('xl/workbook.xml', targets.get(s.getAttributeNS(REL, 'id')) ?? '') }))
  if (!sheets.length) throw new WorkbookError('The workbook has no worksheets.')
  const chosen = sheets.find(s => prefer && s.name.trim().toLowerCase() === prefer.toLowerCase()) ?? sheets[0]
  const sheet = xml(files, chosen.path)
  if (!sheet) throw new WorkbookError('Sheet "' + chosen.name + '" is a chart or cannot be read.')

  const shared = (() => { const doc = xml(files, 'xl/sharedStrings.xml'); return doc ? all(doc, 'si').map(textOf) : [] })()
  const styles = xml(files, 'xl/styles.xml')
  const customDates = new Set(styles ? all(styles, 'numFmt').filter(f => isDateCode(f.getAttribute('formatCode') ?? '')).map(f => Number(f.getAttribute('numFmtId'))) : [])
  const xfs = styles ? all(all(styles, 'cellXfs')[0] ?? styles, 'xf').map(x => Number(x.getAttribute('numFmtId') ?? 0)) : []
  const dateStyle = (s: string | null) => { const id = xfs[Number(s ?? 0)] ?? 0; return builtInDates.has(id) || customDates.has(id) }

  const rows: ReadCell[][] = []
  for (const row of all(sheet, 'row')) {
    const r = Number(row.getAttribute('r') ?? rows.length + 1) - 1
    if (r >= MAX_ROWS) throw new WorkbookError('The sheet has more than ' + MAX_ROWS.toLocaleString('en-GB') + ' rows.')
    const out: ReadCell[] = []
    let next = 0
    for (const c of all(row, 'c')) {
      const ref = c.getAttribute('r')
      const col = ref ? columnIndex(ref) : next
      if (col < 0 || col > 200) throw new WorkbookError('Cell ' + (ref ?? '') + ' is outside the expected columns.')
      next = col + 1
      const type = c.getAttribute('t') ?? 'n'
      const v = all(c, 'v')[0]?.textContent ?? null
      const where = 'Cell ' + (ref ?? '') + ' in sheet "' + chosen.name + '"'
      let value: Cell = null, date = false
      if (type === 'e') throw new WorkbookError(where + ' holds an error value (' + (v ?? '') + '). Correct it and try again.')
      if (all(c, 'f').length && (v === null || v === '' && type !== 'str')) throw new WorkbookError(where + ' has a formula with no saved result. Open the workbook in Excel, recalculate and save it.')
      if (type === 's') { const i = Number(v); if (!Number.isInteger(i) || i < 0 || i >= shared.length) throw new WorkbookError(where + ' refers to a missing text value.'); value = shared[i] }
      else if (type === 'inlineStr') value = all(c, 'is')[0] ? textOf(all(c, 'is')[0]) : ''
      else if (type === 'str') value = v ?? ''
      else if (type === 'b') value = v === '1'
      else if (type === 'n') { if (v !== null && v !== '') { const n = Number(v); if (!Number.isFinite(n)) throw new WorkbookError(where + ' is not a valid number.'); value = n; date = dateStyle(c.getAttribute('s')) } }
      else if (type === 'd') { value = v ?? ''; date = true }
      else throw new WorkbookError(where + ' has an unsupported cell type.')
      out[col] = { value, date }
    }
    rows[r] = Array.from(out, x => x ?? { value: null, date: false })
  }
  const dense = Array.from(rows, x => x ?? [])
  if (date1904) for (const row of dense) for (const c of row) if (c.date && typeof c.value === 'number') c.value += 1462
  return { name: chosen.name, sheets: sheets.map(s => s.name), rows: dense }
}

// ---------------------------------------------------------------- writer

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const colName = (i: number) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s }

function zip(entries: [string, string][]): Uint8Array {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = [], central: Uint8Array[] = []
  let offset = 0
  for (const [name, text] of entries) {
    const data = enc.encode(text), nm = enc.encode(name), crc = crc32(data)
    const head = new Uint8Array(30 + nm.length), h = new DataView(head.buffer)
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true)
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true)
    head.set(nm, 30)
    const dir = new Uint8Array(46 + nm.length), d = new DataView(dir.buffer)
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true)
    d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nm.length, true)
    d.setUint32(42, offset, true); dir.set(nm, 46)
    parts.push(head, data); central.push(dir)
    offset += head.length + data.length
  }
  const size = central.reduce((s, c) => s + c.length, 0)
  const end = new Uint8Array(22), e = new DataView(end.buffer)
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, entries.length, true); e.setUint16(10, entries.length, true)
  e.setUint32(12, size, true); e.setUint32(16, offset, true)
  const out = new Uint8Array(offset + size + 22)
  let at = 0
  for (const p of [...parts, ...central, end]) { out.set(p, at); at += p.length }
  return out
}

/**
 * Writes a workbook. Columns listed in `textColumns` are formatted as text so
 * that Excel keeps entries such as 2025-03 as typed.
 */
export function writeWorkbook(sheets: { name: string; rows: Cell[][]; textColumns?: number[]; widths?: number[] }[]): Uint8Array {
  const sheetXml = (s: typeof sheets[number]) => {
    const text = new Set(s.textColumns ?? [])
    const cols = (s.widths ?? []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${text.has(i) ? ' style="1"' : ''}/>`).join('')
    const rows = s.rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => {
      const ref = colName(c) + (r + 1), st = text.has(c) ? ' s="1"' : r === 0 ? ' s="2"' : ''
      if (v === null || v === '') return ''
      if (typeof v === 'number') return `<c r="${ref}"${st}><v>${v}</v></c>`
      if (typeof v === 'boolean') return `<c r="${ref}" t="b"${st}><v>${v ? 1 : 0}</v></c>`
      return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${esc(v)}</t></is></c>`
    }).join('')}</row>`).join('')
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${SSML}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols ? '<cols>' + cols + '</cols>' : ''}<sheetData>${rows}</sheetData></worksheet>`
  }
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${SSML}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${SSML}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ])
}
