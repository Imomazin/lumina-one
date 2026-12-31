import { useState } from 'react';
import { Download, Filter } from 'lucide-react';
import {useRegister} from './RiskRegister';
import {useDecisionState} from '../../../components/DecisionFlow';
import {csvCell,downloadFile} from '../../../core/intelligence/workbench';
import { sampleRisks } from '../lib/sampleData';
import { Button } from '../components/ui/Button';

const levels = ['low', 'medium', 'high', 'critical'] as const;
const colors = { low: '#76a98c', medium: '#d4b271', high: '#d68c56', critical: '#ce6965' };
const label = (s: string) => s.replace(/-/g, ' ');
const score = (r: typeof sampleRisks[number]) => r.probability * r.impact;

export function Analytics() {
  const [filter, setFilter] = useState('all');
  const {scenario}=useDecisionState();
  const items=useRegister(s=>s.items);
  const [source,setSource]=useState<'workspace'|'example'>(items.some(r=>r.scenarioId===scenario?.id)?'workspace':'example');
  const dataset=source==='example'?sampleRisks:items.filter(r=>r.scenarioId===scenario?.id);
  const records=dataset.filter(r=>filter==='all'||r.level===filter).sort((a,b)=>score(b)-score(a));
  const total = records.reduce((sum, r) => sum + score(r), 0);
  const average = records.length ? (total / records.length).toFixed(1) : '—';
  const mitigating = records.filter(r => r.status === 'mitigating').length;
  const resolved = records.filter(r => r.status === 'resolved').length;
  const categories = [...new Set(records.map(r => r.category))].map(name => ({name, count: records.filter(r => r.category === name).length}));
  const exportRecords = () => {
    const csv = [['Title','Category','Level','Probability','Impact','Score','Status'],...records.map(r=>[r.title,r.category,r.level,r.probability,r.impact,score(r),r.status])].map(row=>row.map(csvCell).join(',')).join('\n');
    downloadFile('lumina-'+source+'-risk-analytics.csv',csv,'text/csv;charset=utf-8');
  };
  return <>
    <div className="risk-analytics-toolbar">
      <div><span className="section-label">{source==='example'?'Illustrative dataset':scenario?.name||'Active scenario'}</span><p>{records.length} of {dataset.length} records · Probability × impact, maximum 25 per record</p></div>
      <div className="risk-analytics-actions"><label className="risk-filter"><select aria-label="Risk data source" value={source} onChange={e=>setSource(e.target.value==='workspace'?'workspace':'example')}><option value="workspace">Scenario register</option><option value="example">Example portfolio</option></select></label><label className="risk-filter"><Filter size={15}/><select aria-label="Filter risk severity" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All severities</option>{levels.map(l => <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}</select></label><Button variant="secondary" size="sm" onClick={exportRecords}><Download size={15}/> Export CSV</Button></div>
    </div>
    <div className="metric-strip mb-5">
      <div><span>Aggregate score</span><strong>{total}</strong><small>Across selected risks</small></div>
      <div><span>Average score</span><strong>{average}</strong><small>Out of 25</small></div>
      <div><span>Under mitigation</span><strong>{mitigating}</strong><small>{records.length ? Math.round(mitigating / records.length * 100) : 0}% of selected risks</small></div>
      <div><span>Resolved</span><strong>{resolved}</strong><small>Selected records</small></div>
    </div>
    <div className="risk-analytics-grid">
      <section className="work-panel">
        <div className="panel-heading"><div><h2>Exposure by risk</h2><p>Ranked by probability × impact</p></div><span className="section-label">0–25</span></div>
        <div className="risk-analytics-series">{!records.length&&<p className="text-sm" style={{color:'var(--muted)'}}>No matching records. Add a scenario risk or change the filter.</p>}{records.map(r => <div key={r.id} className="risk-analytics-record"><div><span>{r.title}</span><strong>{score(r)}<small> / 25</small></strong></div><div className="risk-analytics-track"><i style={{width: `${score(r)/25*100}%`, background: colors[r.level]}}/></div><small className="capitalize" style={{color: 'var(--muted)'}}>{label(r.category)} · {r.level}</small></div>)}</div>
      </section>
      <section className="work-panel">
        <div className="panel-heading"><div><h2>Risk composition</h2><p>Record distribution by category</p></div></div>
        <div className="risk-composition">
          <div className="risk-composition-ring" style={{background: !records.length ? 'var(--border)' : `conic-gradient(${categories.map((c, i) => { const start = categories.slice(0,i).reduce((n,x) => n+x.count,0)/records.length*100; const end = start+c.count/records.length*100; return `${['var(--gold-fill)', '#9b8766', '#817155', '#c0a57c', '#71664f', '#ab9576', '#94826e', '#594c38'][i%8]} ${start}% ${end}%`; }).join(',')})`}}><div><strong>{records.length}</strong><span>Records</span></div></div>
          <div className="risk-category-list">{categories.map((c,i) => <div key={c.name}><i style={{background: ['var(--gold-fill)', '#9b8766', '#817155', '#c0a57c', '#71664f', '#ab9576', '#94826e', '#594c38'][i%8]}}/><span className="capitalize">{label(c.name)}</span><strong>{c.count}</strong></div>)}</div>
        </div>
        <div className="risk-severity-section"><h3>Severity breakdown</h3><div className="risk-severity-grid">{levels.map(l => {const n = records.filter(r => r.level === l).length; return <div key={l}><span className="capitalize">{l}</span><strong style={{color: colors[l]}}>{n}</strong><small>{records.length ? Math.round(n/records.length*100) : 0}%</small></div>})}</div></div>
      </section>
    </div>
  </>;
}
