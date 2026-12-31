import {useEffect,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Search,ArrowUpRight,ChevronRight,X} from 'lucide-react'
const destinations=[
 ['Overview','Workspace','/app/overview','home dashboard'],
 ['Control plane','Workspace','/app/control-plane','decision flow'],
 ['Scenario lab','Workspace','/app/scenario-lab','assumptions'],
 ['Agent studio','Workspace','/app/agents','ai specialist review'],
 ['Integration studio','Workspace','/app/integrations','imports exports connectors'],
 ['Intelligence exchange','Workspace','/app/operations','evidence actions playbooks'],
 ['Uncertainty lab','Workspace','/app/simulation','monte carlo simulations'],
 ['Strategy','Decision modules','/app/strategy','scenario kpi organization'],
 ['Risk','Decision modules','/app/risk','dashboard exposure'],
 ['Finance','Decision modules','/app/finance','capital cashflow'],
 ...[['Risk register','register'],['Alerts','alerts'],['Risk analytics','analytics'],['Reports','reports'],['Risk coach','ai-coach'],['Risk frameworks','frameworks'],['Data analysis','data-analysis'],['Team','team'],['Settings','settings'],['Administration','admin']].map(([name,path])=>[name,'Risk workspace','/app/risk/'+path,''])
]
export function WorkspaceSearch(){
 const navigate=useNavigate(),dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null)
 const [query,setQuery]=useState(''),[selected,setSelected]=useState(0)
 const matches=destinations.filter(d=>d.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const open=()=>{setQuery('');setSelected(0);if(!dialog.current?.open)dialog.current?.showModal();input.current?.focus()}
 const close=()=>dialog.current?.close()
 const go=(path:string)=>{close();navigate(path)}
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open()}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[])
 return <><button className="search-launch" type="button" onClick={open} aria-label="Find a workspace"><Search size={15}/><span className="search-label">Find workspace</span><kbd>Ctrl K</kbd></button>
 <dialog ref={dialog} className="command-dialog" aria-label="Find a workspace" onClick={e=>{if(e.target===dialog.current)close()}}><div className="command-search"><Search size={20}/><input ref={input} aria-label="Search all workspaces" placeholder="Search pages and tools…" value={query} onChange={e=>{setQuery(e.target.value);setSelected(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setSelected(n=>Math.min(n+1,matches.length-1))}if(e.key==='ArrowUp'){e.preventDefault();setSelected(n=>Math.max(n-1,0))}if(e.key==='Enter'&&matches[selected]){e.preventDefault();go(matches[selected][2])}}}/><button className="icon-button" aria-label="Close search" onClick={close}><X size={18}/></button></div>
 <div className="command-list" role="listbox" aria-label="Workspace results">{matches.length?matches.map(([name,group,path],i)=><button key={path} type="button" role="option" aria-selected={i===selected} onMouseEnter={()=>setSelected(i)} onClick={()=>go(path)} className="command-result"><ChevronRight size={15}/><span><strong>{name}</strong><small>{group}</small></span><ArrowUpRight size={15}/></button>):<p className="command-empty">No matching pages.</p>}</div><div className="command-footer"><span>↑ ↓ Navigate · Enter Open</span><span>Esc Close</span></div></dialog></>
}
