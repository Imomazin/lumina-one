// Independent fixtures. IRR algorithm copied verbatim from Lumina-F nav-shell lib/analysis/financial-engine.ts:1113-1128
function irrNavShell(cashFlows){let rate=0.1;for(let i=0;i<100;i++){let npv=0,dnpv=0;for(let t=0;t<cashFlows.length;t++){npv+=cashFlows[t]/Math.pow(1+rate,t);dnpv-=t*cashFlows[t]/Math.pow(1+rate,t+1);}const nr=rate-npv/dnpv;if(Math.abs(nr-rate)<0.0001)return nr*100;rate=nr;}return rate*100;}
const npv=(r,cf)=>cf.reduce((s,c,t)=>s+c/Math.pow(1+r,t),0);
console.log('NPV fixture (expect ~4132.23):', npv(0.10,[-100000,60000,60000]).toFixed(2));
console.log('IRR [-100k,60k,60k] nav-shell:', irrNavShell([-100000,60000,60000]).toFixed(4),'% (independent bisection ~13.0662%)');
console.log('IRR multiple-root [-100,230,-132] nav-shell:', irrNavShell([-100,230,-132]), '(true roots 10% and 20%: ambiguous, should be flagged)');
console.log('IRR no-root [100,100] nav-shell:', irrNavShell([100,100]), '(no IRR exists: should be flagged)');
console.log('Risk fixture inherent EL:', 0.20*500000, 'residual:', 0.20*500000*(1-0.40));
// DCF Gordon guard, from strategic-evolution lib/finance/valuation.ts:153-155
const tv=(fcf,w,g)=>fcf*(1+g)/(w-g);
console.log('Terminal value wacc=g=0.025:', tv(100,0.025,0.025), ' wacc<g:', tv(100,0.02,0.025));
