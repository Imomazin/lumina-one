import { useState, useEffect } from 'react'
import { Plus, X, Save, ArrowUpRight, Target, Shield, Landmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStrategyStore } from '../../../store'
import { PageShell, ActivityFeed } from '../../../components/ui'
import { validateStrategyInput } from '../../../domain/strategy'

export function StrategyDashboard() {
  const {
    scenario: strategyScenario,
    createScenario: createStrategy,
    updateScenario: updateStrategy,
    getRecentActivity,scenarios,setActiveScenario
  } = useStrategyStore()

  const [name, setName] = useState('')
  const [objective, setObjective] = useState('')
  const [timeHorizon, setTimeHorizon] = useState<number>(3)
  const [assumptions, setAssumptions] = useState<string[]>([''])
  const [errors, setErrors] = useState<string[]>([])
  const [creatingNew, setCreatingNew] = useState(false)
  const [saved, setSaved] = useState(false)

  // Load existing strategy when component mounts
  useEffect(() => {
    if (strategyScenario && !creatingNew) {
      setName(strategyScenario.name)
      setObjective(strategyScenario.objective)
      setTimeHorizon(strategyScenario.timeHorizon)
      setAssumptions(strategyScenario.assumptions.length > 0 ? strategyScenario.assumptions : [''])
    }
  }, [strategyScenario, creatingNew])

  const handleAddAssumption = () => {
    setAssumptions([...assumptions, ''])
  }

  const handleRemoveAssumption = (index: number) => {
    if (assumptions.length > 1) {
      setAssumptions(assumptions.filter((_, i) => i !== index))
    }
  }

  const handleAssumptionChange = (index: number, value: string) => {
    const newAssumptions = [...assumptions]
    newAssumptions[index] = value
    setAssumptions(newAssumptions)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const filteredAssumptions = assumptions.filter(a => a.trim() !== '')

    const input = {
      name: name.trim(),
      objective: objective.trim(),
      timeHorizon,
      assumptions: filteredAssumptions,
    }

    const validation = validateStrategyInput(input)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setErrors([])

    if (strategyScenario && !creatingNew) {
      updateStrategy(input)
    } else {
      createStrategy(input)
    }
    setCreatingNew(false)
    setSaved(true)
  }

  return (
    <PageShell>
      <div className="page-heading"><div><p className="section-label">Source of intelligence</p><h1>Strategy</h1><p>Set the objectives and assumptions that drive your decision.</p></div><div className="page-heading-actions">{strategyScenario && <button className="gold-button" onClick={() => { setCreatingNew(true); setSaved(false); setErrors([]); setName(''); setObjective(''); setTimeHorizon(3); setAssumptions(['']) }}><Plus size={18}/> New scenario</button>}<Link className="outline-button" to="/app/scenario-lab">Scenario lab <ArrowUpRight size={17}/></Link><Link className="outline-button" to="/app/control-plane">Control plane <ArrowUpRight size={18}/></Link></div></div>
      <div className="display-toolbar"><label className="risk-filter">Active scenario <select aria-label="Switch active scenario" disabled={!scenarios.length||creatingNew} value={strategyScenario?.id||""} onChange={e=>{setActiveScenario(e.target.value);setSaved(false);setErrors([])}}>{!scenarios.length&&<option value="">No scenario</option>}{scenarios.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><span className="muted-note">{scenarios.length} locally saved scenario{scenarios.length===1?"":"s"}</span></div><div className="strategy-grid">
        <section className="work-panel strategy-editor">
          <div className="panel-heading"><div><h2>{strategyScenario && !creatingNew ? 'Edit strategic scenario' : 'Define strategic scenario'}</h2><p>Changes propagate to the Risk and Finance workspaces.</p></div></div>
          {errors.length > 0 && <div className="form-errors" role="alert"><strong>Review these fields</strong><ul>{errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
          <form className="scenario-form" onSubmit={handleSubmit}>
            <label htmlFor="scenario-name">Scenario name</label><input id="scenario-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. European expansion" required/>
            <label htmlFor="scenario-objective">Strategic objective</label><textarea id="scenario-objective" value={objective} onChange={e => setObjective(e.target.value)} placeholder="What outcome are you pursuing?" rows={3} required/>
            <div className="horizon-control"><label htmlFor="horizon">Time horizon</label><div><input id="horizon" type="number" min="1" max="10" value={timeHorizon} onChange={e => setTimeHorizon(parseInt(e.target.value) || 1)} required/><span>years</span></div></div>
            <div className="assumptions-heading"><div><h3>Key assumptions</h3><p>Record the conditions that underpin this objective.</p></div><button className="outline-button" type="button" onClick={handleAddAssumption}><Plus size={16}/> Add</button></div>
            {assumptions.map((assumption,index) => <div className="assumption-input" key={index}><span>{String(index+1).padStart(2,'0')}</span><input aria-label={`Assumption ${index+1}`} value={assumption} onChange={e => handleAssumptionChange(index,e.target.value)} placeholder={`Assumption ${index+1}`}/>{assumptions.length > 1 && <button className="icon-button" type="button" aria-label={`Remove assumption ${index+1}`} onClick={() => handleRemoveAssumption(index)}><X size={18}/></button>}</div>)}
            <div className="form-actions"><button type="submit" className="gold-button"><Save size={17}/>{strategyScenario && !creatingNew ? 'Update strategy' : 'Create strategy'}</button>{creatingNew && <button type="button" className="outline-button" onClick={() => {setCreatingNew(false);setErrors([])}}>Cancel</button>}<small role="status">{saved ? "Scenario saved. Downstream models refresh automatically." : "Changes are saved when you submit."}</small></div>
          </form>
        </section>
        <aside className="strategy-aside">
          <section className="work-panel"><div className="panel-heading"><div><h2>Scenario snapshot</h2><p>{strategyScenario ? 'Currently active' : 'No active scenario'}</p></div><Target size={22}/></div>{strategyScenario ? <><h3 className="detail-objective">{strategyScenario.name}</h3><p className="empty-copy">{strategyScenario.objective}</p><div className="detail-metrics"><div><span>Horizon</span><strong>{strategyScenario.timeHorizon} yr</strong></div><div><span>Assumptions</span><strong>{strategyScenario.assumptions.length}</strong></div></div><p className="empty-copy">Updated {new Date(strategyScenario.updatedAt).toLocaleString()}</p></> : <p className="empty-copy">Create a scenario using the editor to start the intelligence flow.</p>}</section>
          <section className="work-panel"><div className="panel-heading"><div><h2>Downstream modules</h2><p>Derived when you save the strategy.</p></div></div><Link className="aside-link" to="/app/risk"><Shield size={21}/><div><strong>Risk</strong><small>Exposure and likelihood</small></div><ArrowUpRight size={17}/></Link><Link className="aside-link" to="/app/finance"><Landmark size={21}/><div><strong>Finance</strong><small>Pressure and capital buffer</small></div><ArrowUpRight size={17}/></Link></section>
          <ActivityFeed activities={getRecentActivity(10)} emptyMessage="No activity yet. Create a scenario to begin."/>
        </aside>
      </div>
    </PageShell>
  )
}
