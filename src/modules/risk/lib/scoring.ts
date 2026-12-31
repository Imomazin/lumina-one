import type {RiskLevel} from '../types';
// Common exposure bands for 1–5 likelihood × 1–5 impact, distinct from FMEA RPN.
export function riskLevelForScore(score:number):RiskLevel {
  return score>=16?'critical':score>=12?'high':score>=6?'medium':'low';
}
