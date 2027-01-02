/** Original artwork for the public site. No photographs or third-party assets. */
import { STAGES } from '../core/lifecycle'

const sources = [
  { x: 70, y: 70, c: '#a78bfa' },
  { x: 60, y: 300, c: '#e4be62' },
  { x: 530, y: 80, c: '#f17183' },
  { x: 540, y: 310, c: '#6ee7b7' },
]

export function SignalArt() {
  const cx = 300, cy = 190
  return <svg className="prism-signal-art" viewBox="0 0 600 380" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="sig-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#b6a3fb" stopOpacity=".35" /><stop offset="1" stopColor="#b6a3fb" stopOpacity="0" /></radialGradient>
    </defs>
    {[0, 1, 2, 3, 4].map(i => <ellipse key={'lat' + i} cx={cx} cy={cy} rx={280} ry={40 + i * 34} fill="none" stroke="#3a3148" strokeWidth="1" />)}
    {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={'lon' + i} cx={cx} cy={cy} rx={30 + i * 50} ry={175} fill="none" stroke="#2c2538" strokeWidth="1" />)}
    <circle cx={cx} cy={cy} r="120" fill="url(#sig-glow)" />
    {sources.map((s, i) => {
      const mx = (s.x + cx) / 2, my = s.y < cy ? s.y + 10 : s.y - 10
      const d = `M${s.x} ${s.y} Q${mx} ${my} ${cx} ${cy}`
      return <g key={i}>
        <path d={d} fill="none" stroke={s.c} strokeOpacity=".35" strokeWidth="1.5" />
        <path d={d} fill="none" stroke={s.c} strokeWidth="2.5" className="prism-signal-pulse" style={{ animationDelay: i * 0.7 + 's' }} />
        <circle cx={s.x} cy={s.y} r="7" fill="#0c0a12" stroke={s.c} strokeWidth="2" />
        <circle cx={s.x} cy={s.y} r="2.5" fill={s.c} />
      </g>
    })}
    <g transform={`translate(${cx} ${cy})`}>
      <polygon points="0,-46 34,-12 0,46 -34,-12" fill="#15111f" stroke="#d8cdff" strokeWidth="1.5" />
      <polygon points="0,-46 34,-12 0,-2 -34,-12" fill="#b6a3fb" fillOpacity=".3" />
      <line x1="-34" y1="-12" x2="34" y2="-12" stroke="#d8cdff" strokeOpacity=".6" />
      <line x1="0" y1="-2" x2="0" y2="46" stroke="#d8cdff" strokeOpacity=".4" />
    </g>
  </svg>
}

export function LifecycleLoop() {
  const cx = 210, cy = 210, r = 150
  const tone = (i: number) => i < 4 ? '#a78bfa' : i === 4 ? '#e4be62' : i < 8 ? '#6ee7b7' : '#f17183'
  const at = (i: number, rad = r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / STAGES.length; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)] as const }
  return <svg className="prism-loop-art" viewBox="-100 -10 620 440" role="img" aria-label={'Intervention lifecycle: ' + STAGES.join(', ') + ', then back to Identify'}>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#3a3148" strokeWidth="2" strokeDasharray="2 7" />
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#b6a3fb" strokeWidth="2" className="prism-loop-run" pathLength="100" />
    {STAGES.map((s, i) => {
      const [x, y] = at(i), [lx, ly] = at(i, r + 34)
      const anchor = Math.abs(lx - cx) < 20 ? 'middle' : lx > cx ? 'start' : 'end'
      return <g key={s}>
        <circle cx={x} cy={y} r="15" fill="#0c0a12" stroke={tone(i)} strokeWidth="2" />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill={tone(i)} fontWeight="600">{i + 1}</text>
        <text x={lx} y={ly + 4} textAnchor={anchor} fontSize="13" fill="#ddd5eb">{s}</text>
      </g>
    })}
    <g transform={`translate(${cx} ${cy})`}>
      <polygon points="0,-40 30,-10 0,40 -30,-10" fill="#15111f" stroke="#d8cdff" strokeWidth="1.5" />
      <polygon points="0,-40 30,-10 0,-1 -30,-10" fill="#b6a3fb" fillOpacity=".3" />
      <text y="66" textAnchor="middle" fontSize="12" fill="#b0a7be">Lumina ONE</text>
    </g>
  </svg>
}
