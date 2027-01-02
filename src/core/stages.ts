/** Stage names of the intervention lifecycle. Kept free of dependencies so public pages can show them cheaply. */
export const STAGES = ['Identify', 'Diagnose', 'Evaluate', 'Recommend', 'Approve', 'Execute', 'Monitor', 'Verify', 'Reassess'] as const
export type Stage = typeof STAGES[number]
