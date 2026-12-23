import { describe, expect, it } from 'vitest'
import { ExperimentConfig } from '@lumina/contracts'
import { buildExport, dictionaryCsv, generateAssignments, recordsCsv, replayBundle, syntheticRehearsal } from '@lumina/research'

const cfg = (o: Partial<ExperimentConfig> = {}): ExperimentConfig => ExperimentConfig.parse({
  experimentId: 'EXP-TEST', protocolVersion: '0.1.0-draft', design: 'between_subjects', conditions: ['A', 'D'],
  caseIds: ['CASE-EXP', 'CASE-TURN'], participantCount: 10, randomSeed: 99, aiConfiguration: 'disabled', mode: 'rehearsal_synthetic', ...o,
})

describe('assignment', () => {
  it('is reproducible from the seed and changes with the seed', () => {
    expect(generateAssignments(cfg())).toEqual(generateAssignments(cfg()))
    expect(generateAssignments(cfg({ randomSeed: 100 }))).not.toEqual(generateAssignments(cfg()))
  })
  it('keeps arms balanced in complete blocks (between subjects)', () => {
    const a = generateAssignments(cfg({ participantCount: 20 }))
    const counts = { A: 0, D: 0 } as Record<string, number>
    for (const x of a) counts[x.tasks[0].conditionId]++
    expect(counts).toEqual({ A: 10, D: 10 })
    for (const x of a) expect(new Set(x.tasks.map((t) => t.conditionId)).size).toBe(1)
    for (const x of a) expect(x.tasks.map((t) => t.caseId).sort()).toEqual(['CASE-EXP', 'CASE-TURN'])
  })
  it('counterbalances order and case pairing (within subjects)', () => {
    const a = generateAssignments(cfg({ design: 'within_subjects_counterbalanced', participantCount: 8 }))
    const seqs = a.map((x) => x.tasks.map((t) => `${t.conditionId}:${t.caseId}`).join('>'))
    const tally: Record<string, number> = {}
    for (const s of seqs) tally[s] = (tally[s] ?? 0) + 1
    // 2 condition orders x 2 pairings = 4 sequences, each used twice in 8 participants
    expect(Object.keys(tally).length).toBe(4)
    expect(Object.values(tally).every((n) => n === 2)).toBe(true)
    for (const x of a) expect(new Set(x.tasks.map((t) => t.conditionId)).size).toBe(2)
  })
  it('refuses conditions that are not implemented', () => {
    expect(() => generateAssignments(cfg({ conditions: ['A', 'E'] }))).toThrow(/not implemented/)
  })
  it('participant keys are pseudonymous and unique', () => {
    const keys = generateAssignments(cfg({ participantCount: 50 })).map((x) => x.participantKey)
    expect(new Set(keys).size).toBe(50)
    for (const k of keys) expect(k).toMatch(/^P-[0-9a-f]{10}$/)
  })
})

describe('rehearsal, export and replay', () => {
  const bundle = syntheticRehearsal(cfg({ participantCount: 4 }), 'test-sha')
  it('produces one completed record per task with feasibility assessed', () => {
    expect(bundle.records).toHaveLength(8)
    for (const r of bundle.records) {
      expect(r.taskCompletion).toBe('completed')
      expect(['feasible', 'infeasible']).toContain(r.feasibility)
      expect(r.displayedOutputHash === null).toBe(r.conditionId === 'A')
    }
  })
  it('replay reproduces every stored deterministic value', () => {
    const r = replayBundle(bundle)
    expect(r.checks.filter((c) => !c.ok)).toEqual([])
    expect(r.ok).toBe(true)
  })
  it('replay detects tampering with a stored result or the seed', () => {
    const bad = structuredClone(bundle)
    const d = bad.records.find((r) => r.conditionId === 'D')!
    d.displayedOutputHash = '0'.repeat(64)
    expect(replayBundle(bad).ok).toBe(false)
    const bad2 = structuredClone(bundle)
    bad2.config.randomSeed = 1
    expect(replayBundle(bad2).ok).toBe(false)
  })
  it('analytic CSV carries no free text and matches the dictionary', () => {
    const csv = recordsCsv(bundle)
    expect(csv).not.toContain('SYNTHETIC REHEARSAL RESPONSE')
    const header = csv.split('\n')[0].split(',')
    const dictVars = dictionaryCsv().split('\n').slice(1).map((l) => l.split(',')[0]).filter((v) => v && v !== 'missing codes')
    expect(header).toEqual(dictVars)
    expect(csv.trim().split('\n')).toHaveLength(9)
  })
  it('manifest lists file hashes and declares synthetic classification', () => {
    const { manifest, files } = buildExport(bundle)
    expect(manifest.files.map((f) => f.name)).toEqual(['records.csv', 'dictionary.csv', 'bundle.json'])
    expect(manifest.dataClassification).toMatch(/Synthetic/)
    expect(manifest.cases.every((c) => c.reviewStatus === 'not reviewed')).toBe(true)
    expect((JSON.parse(files['manifest.json']) as { softwareSha: string }).softwareSha).toBe('test-sha')
  })
})
