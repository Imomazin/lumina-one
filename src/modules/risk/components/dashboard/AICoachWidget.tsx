import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Lightbulb, AlertCircle, TrendingUp, Send } from 'lucide-react'
import { Card } from '../ui/Card'

const prompts = [
  { icon: AlertCircle, title: 'Review urgent risks', prompt: 'What are my top 3 risks to focus on this week?' },
  { icon: TrendingUp, title: 'Compare risk severity', prompt: 'Which risks have increased in severity this month?' },
  { icon: Lightbulb, title: 'Find mitigation options', prompt: 'Suggest mitigation strategies for supply chain risks' },
]
export function AICoachWidget() {
  const [message,setMessage] = useState('')
  const navigate = useNavigate()
  const coachPath = '/app/risk/ai-coach'
  return <Card padding="none" className="overflow-hidden">
    <div className="coach-widget-header"><div><span className="section-label">Risk assistant</span><h3>Risk coach</h3><p>Explore guidance using the illustrative risk portfolio.</p></div><Link className="icon-button" aria-label="Open risk coach" to={coachPath}><ArrowUpRight size={20}/></Link></div>
    <div className="coach-widget-list">{prompts.map(({icon:Icon,title,prompt}) => <Link key={title} to={`${coachPath}?prompt=${encodeURIComponent(prompt)}`}><Icon size={18}/><span>{title}</span><ArrowUpRight size={15}/></Link>)}</div>
    <form className="coach-widget-form" onSubmit={e => { e.preventDefault(); if(message.trim()) navigate(`${coachPath}?prompt=${encodeURIComponent(message.trim())}`) }}><input value={message} onChange={e => setMessage(e.target.value)} aria-label="Question for the risk coach" placeholder="Ask a question…"/><button className="gold-button" aria-label="Open question in risk coach" type="submit" disabled={!message.trim()}><Send size={16}/></button></form>
  </Card>
}
