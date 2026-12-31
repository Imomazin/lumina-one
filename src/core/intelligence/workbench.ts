import type { StrategyScenario } from '../../store/strategyStore'
import { deriveRiskProfile } from '../../store/riskStore'
import { deriveFinancialModel } from '../../store/financeStore'

export type FinancialInputs = { revenue: number; growth: number; costRatio: number }
export const illustrativeInputs: FinancialInputs = {revenue:100, growth:15, costRatio:70}
export function simulateDecision(scenario: StrategyScenario, inputs: FinancialInputs) {
  const risk = deriveRiskProfile(scenario)
  const model = deriveFinancialModel(scenario, risk)
  const factor = risk.overallExposure === 'High' ? 0.75 : risk.overallExposure === 'Medium' ? 0.9 : 1
  const rows = Array.from({length:Math.min(scenario.timeHorizon,10)},(_,i) => {
    const revenue = inputs.revenue * (1+inputs.growth/100)**i * factor
    const costs = revenue * inputs.costRatio/100
    return {year:i+1,revenue,costs,profit:revenue-costs}
  })
  const bufferPct = Number(model.capitalBufferRequirement.split('%')[0])
  return {risk, model, rows, buffer:rows[0].costs * (2/7) * bufferPct / 100, cumulative:rows.reduce((n,r)=>n+r.profit,0), factor, bufferPct}
}
export function money(n: number) {return '$'+n.toLocaleString(undefined,{minimumFractionDigits:1,maximumFractionDigits:1})+'m'}
export function csvCell(value: string | number) {
  let s = String(value)
  // Prevent spreadsheet formula injection from untrusted textual inputs.
  if (typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s
  return '"' + s.replace(/"/g,'""') + '"'
}
export function downloadFile(filename:string, body:string, type='text/plain;charset=utf-8') {
  const url=URL.createObjectURL(new Blob([body],{type}))
  const a=document.createElement('a');a.href=url;a.download=filename;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
