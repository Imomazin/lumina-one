import {test} from 'node:test';
import assert from 'node:assert/strict';
import {riskLevelForScore} from '../src/modules/risk/lib/scoring.ts';
import {sampleRisks,riskStats} from '../src/modules/risk/lib/sampleData.ts';
test('all 25 exposure scores receive consistent severity bands',()=>{
  for(let score=1;score<=25;score++) assert.equal(riskLevelForScore(score), score<=5?'low':score<=11?'medium':score<=15?'high':'critical');
});
test('example risks and their summary agree with numeric exposure',()=>{
  assert.equal(sampleRisks.length,8);
  for(const r of sampleRisks) assert.equal(r.level,riskLevelForScore(r.probability*r.impact));
  assert.deepEqual(riskStats.byLevel,{low:1,medium:2,high:3,critical:2});
});
