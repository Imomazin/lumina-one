import { useStrategyStore } from './src/store/strategyStore'
import { useRiskStore } from './src/store/riskStore'
import { useFinanceStore } from './src/store/financeStore'
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const snap = (label: string) => {
  const s = useStrategyStore.getState().scenario, r = useRiskStore.getState().profile, f = useFinanceStore.getState().model
  const mixed = !!(s && ((r && r.sourceScenarioId !== s.id) || (f && f.sourceScenarioId !== s.id)))
  console.log(label.padEnd(26), 'strategy', s?.name ?? '-', '| risk from', r ? (r.sourceScenarioId === s?.id ? 'current' : 'OTHER') : '-', '| finance from', f ? (f.sourceScenarioId === s?.id ? 'current' : 'OTHER') : '-', mixed ? '  <-- MIXED REVISION ON SCREEN' : '')
  return mixed
}
;(async () => {
  let mixedSeen = 0
  useStrategyStore.getState().createScenario({ name: 'A expansion', objective: 'expand into new market', timeHorizon: 5, assumptions: ['growth'] })
  await sleep(400); if (snap('t=400ms after create A')) mixedSeen++
  useStrategyStore.getState().createScenario({ name: 'B efficiency', objective: 'operational efficiency programme', timeHorizon: 3, assumptions: ['process'] })
  for (const t of [10, 60, 120, 180, 260, 400]) { await sleep(t === 10 ? 10 : 60); if (snap(`t~${t}ms after create B`)) mixedSeen++ }
  useStrategyStore.getState().deleteScenario()
  await sleep(5); if (snap('5ms after delete')) mixedSeen++
  await sleep(400); snap('400ms after delete')
  console.log('mixed-revision snapshots observed:', mixedSeen)
})()
