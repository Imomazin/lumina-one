import type {StrategyInput} from '../../store/strategyStore'
export function parseCsv(raw:string){
  if(raw.length>500_000)throw new Error('CSV exceeds 500 KB.')
  const rows:string[][]=[];let row:string[]=[];let field='';let quoted=false
  const push=()=>{row.push(field);field=''}
  const newline=()=>{push();if(row.some(v=>v.trim()))rows.push(row);row=[]}
  const s=raw.replace(/^\uFEFF/,'')
  for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++}else if(quoted||field==='')quoted=!quoted;else field+=ch}else if(!quoted&&ch===',')push();else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&s[i+1]==='\n')i++;newline()}else field+=ch}
  if(quoted)throw new Error('Unclosed CSV quotation mark.')
  if(field||row.length)newline()
  if(rows.length<2)throw new Error('CSV must contain a header and at least one data row.')
  if(rows.length>1001||rows[0].length>40)throw new Error('Maximum 1,000 rows and 40 columns.')
  const header=rows[0].map(v=>v.trim())
  if(header.some(h=>!h)||new Set(header).size!==header.length)throw new Error('Headers must be unique and nonempty.')
  if(rows.slice(1).some(r=>r.length!==header.length))throw new Error('All rows must match the header columns.')
  return {header,rows:rows.slice(1)}
}
export function parseScenario(raw:string):StrategyInput{
  if(raw.length>500_000)throw new Error('File exceeds 500 KB.')
  const s=JSON.parse(raw)
  const x=s?.scenario||s
  if(!x||typeof x.name!=='string'||typeof x.objective!=='string'||!Number.isInteger(x.timeHorizon)||x.timeHorizon<1||x.timeHorizon>10||!Array.isArray(x.assumptions)||!x.assumptions.length||x.assumptions.length>100||x.assumptions.some((a:unknown)=>typeof a!=='string'||!a.trim()||a.length>1500)||!x.name.trim()||x.name.length>150||!x.objective.trim()||x.objective.length>3000)throw new Error('Invalid scenario: expected name, objective, integer timeHorizon (1–10), and 1–100 text assumptions.')
  return {name:x.name.trim(),objective:x.objective.trim(),timeHorizon:x.timeHorizon,assumptions:x.assumptions.map((a:string)=>a.trim())}
}
export function githubRepo(value:string){
  const v=value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'')
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v)||v.split('/').some(p=>p==='.'||p==='..'))throw new Error('Enter a public GitHub repository as owner/repository.')
  return v
}
