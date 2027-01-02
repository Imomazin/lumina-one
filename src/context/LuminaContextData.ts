import {createContext,useContext} from 'react'
import type {StrategyScenario,StrategyScenarioInput} from '../domain/strategy'
// Risk state (derived from Strategy)
export interface RiskState {
  exposureCategories: {
    category: string
    level: 'Low' | 'Medium' | 'High'
    derivedFrom: string
  }[]
  overallExposure: 'Low' | 'Medium' | 'High'
}

// Finance state (derived from Strategy + Risk)
export interface FinanceState {
  pressureLevel: 'Low' | 'Medium' | 'High'
  capitalBufferRequirement: string
  implications: string[]
}

interface LuminaContextState {
  // Real domain state
  strategyScenario: StrategyScenario | null

  // Derived states
  risk: RiskState | null
  finance: FinanceState | null

  // Actions
  createStrategy: (input: StrategyScenarioInput) => void
  updateStrategy: (updates: Partial<StrategyScenarioInput>) => void
  deleteStrategy: () => void
}

export const LuminaContext = createContext<LuminaContextState | undefined>(undefined)

export function useLumina() {
  const context = useContext(LuminaContext)
  if (context === undefined) {
    throw new Error('useLumina must be used within a LuminaProvider')
  }
  return context
}
