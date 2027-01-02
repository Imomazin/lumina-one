/**
 * Public end-to-end demonstration. Synthetic data only, held in memory.
 * This page must not import workspace storage, authentication or Supabase;
 * a test enforces that it makes no network or storage calls.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { demoStory, DEMO_LABEL, type DemoStory } from '../demo/story'
import { demoWorkspace } from '../assistant/fixtures'
import { recordStage } from '../core/lifecycle'
import { met } from '../core/corrections'
import { LifecycleStrip } from './LifecycleStrip'
import './demo.css'

const steps = [['organisation', 'Organisation'], ['strategy', 'Strategy'], ['risk', 'Risk'], ['finance', 'Finance'], ['interventions', 'Interventions'], ['board', 'Board report']] as const
const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const num = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 3 })

function Source({ p }: { p: { source: string | null; engine: string; versionState: string | null } }) {
  return <p className="demo-source">Source: {p.source ?? 'not recorded'} · {p.versionState ?? 'Unknown'} version · engine {p.engine}</p>
}

/** Runs the engines off the main thread where the browser allows it, so the page paints first. */
function useStory() {
  const [story, setStory] = useState<DemoStory | null>(null)
  useEffect(() => {
    if (typeof Worker === 'undefined') { setStory(demoStory()); return }
    const worker = new Worker(new URL('../demo/story.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<DemoStory>) => { setStory(e.data); worker.terminate() }
    worker.onerror = () => { setStory(demoStory()); worker.terminate() }
    return () => worker.terminate()
  }, [])
  return story
}

function Shell({ children, busy }: { children: React.ReactNode; busy?: boolean }) {
  return <div className="demo">
    <a href="#main" className="skip-link">Skip to content</a>
    <header className="demo-top">
      <Link to="/" className="demo-brand">Lumina ONE</Link>
      <nav aria-label="Demonstration steps">{steps.map(([id, label], i) => <a key={id} href={'#' + id}>{i + 1}. {label}</a>)}</nav>
      <Link to="/login" className="demo-cta">Sign in</Link>
    </header>
    <p className="demo-banner" role="note"><strong>Synthetic demonstration.</strong> {DEMO_LABEL} Nothing you do here is saved, and this page cannot see any other workspace.</p>
    <main id="main" tabIndex={-1} aria-busy={busy || undefined}>{children}</main>
  </div>
}

const fenmoor = demoWorkspace('fenmoor')

/** Needs only the fixture, so it paints before the engines finish. */
function Organisation() {
  return <section id="organisation" className="demo-card">
    <p className="demo-eyebrow">1. Organisation</p>
    <h1>{fenmoor?.organisation}</h1>
    <p>{fenmoor?.summary} The board must decide where to put its capital budget and what to do about the risks above appetite.</p>
    <p>Each pillar below shows the approved model version and the engine that produced every figure. The interventions then follow the Lumina lifecycle, and the last section is the board report that results.</p>
  </section>
}

export default function Demo() {
  const story = useStory()
  if (!story) return <Shell busy><Organisation /><section className="demo-card"><p>Running the engines on the synthetic workspace.</p></section></Shell>
  const { workspace: w, strategy, risk, loss, finance, actions, review, findings } = story
  const s = strategy.data, r = risk.data, l = loss.data, f = finance.data
  const outcomes = actions.map(a => {
    const life = recordStage({ status: a.record.status, reviewState: a.record.reviewState, reviews: a.plan.reviews, met: v => met(a.plan, v) })
    const path = [a.plan.baseline, ...a.plan.reviews.map(x => x.actual)].join(' → ')
    const last = a.plan.reviews[a.plan.reviews.length - 1]
    return { ...a, life, path, last, success: life.done }
  })

  return <Shell>
      <Organisation />

      <section id="strategy" className="demo-card" style={{ '--tone': '#4385ff' } as React.CSSProperties}>
        <p className="demo-eyebrow">2. Lumina S · Strategy</p>
        <h2>Which option leads?</h2>
        <p>{s.scale} Market attractiveness carries {s.marketWeightPercent}% of the weight.</p>
        <div className="demo-table" tabIndex={0} role="region" aria-label="Strategic options ranked by weighted score"><table><caption className="sr-only">Strategic options ranked by weighted score</caption>
          <thead><tr><th scope="col">Option</th><th scope="col">Attractiveness</th><th scope="col">Capability</th><th scope="col">Feasibility</th><th scope="col">Score</th></tr></thead>
          <tbody>{s.ranked.map(o => <tr key={o.name}><th scope="row">{o.name}</th><td>{o.attractiveness}</td><td>{o.capability}</td><td>{o.feasibility}</td><td>{num(o.score)}</td></tr>)}</tbody>
        </table></div>
        <p>Leader as the market weighting changes: {s.leadersByWeight.map(x => x.weight + '% ' + x.leaders.join(' / ')).join(' · ')}.</p>
        <Source p={strategy.provenance} />
      </section>

      <section id="risk" className="demo-card" style={{ '--tone': '#ff4d4d' } as React.CSSProperties}>
        <p className="demo-eyebrow">3. Lumina R · Risk</p>
        <h2>What sits above appetite?</h2>
        <p>{r.scale}</p>
        <div className="demo-table" tabIndex={0} role="region" aria-label="Risk register against appetite"><table><caption className="sr-only">Risk register against appetite</caption>
          <thead><tr><th scope="col">Risk</th><th scope="col">Category</th><th scope="col">Residual</th><th scope="col">Appetite limit</th><th scope="col">Position</th></tr></thead>
          <tbody>{r.risks.map(x => <tr key={x.ref}><th scope="row">{x.ref} {x.title}</th><td>{x.category}</td><td>{x.residual}</td><td>{x.limit}</td><td>{x.aboveAppetite ? 'Above appetite' : 'Within appetite'}{x.owner ? '' : ' · no owner'}</td></tr>)}</tbody>
        </table></div>
        <p>Loss simulation over {l.runs.toLocaleString('en-GB')} years with seed {l.seed}: value at risk at {Math.round(l.confidence * 100)}% is {num(l.base.valueAtRisk)} million {l.currency}{l.treated ? ', falling to ' + num(l.treated.valueAtRisk) + ' million with the planned covenant treatment' : ''}. Under stress it rises to {num(l.stressed.valueAtRisk)} million.</p>
        <details><summary>Simulation disclosures</summary><ul>{l.disclosures.map(d => <li key={d}>{d}</li>)}</ul></details>
        <Source p={loss.provenance} />
      </section>

      <section id="finance" className="demo-card" style={{ '--tone': '#e9b900' } as React.CSSProperties}>
        <p className="demo-eyebrow">4. Lumina F · Finance</p>
        <h2>What can the budget fund?</h2>
        <p>Discount rate {f.discountRatePercent}%. {f.units}.</p>
        <div className="demo-table" tabIndex={0} role="region" aria-label="Investment appraisal"><table><caption className="sr-only">Investment appraisal</caption>
          <thead><tr><th scope="col">Project</th><th scope="col">Outlay</th><th scope="col">NPV</th><th scope="col">IRR</th><th scope="col">Payback years</th><th scope="col">Funded</th></tr></thead>
          <tbody>{f.projects.map(p => <tr key={p.name}><th scope="row">{p.name}</th><td>{num(p.outlay)}</td><td>{num(p.npv)}</td><td>{p.irr}</td><td>{p.paybackYears === null ? 'Not reached' : num(p.paybackYears)}</td><td>{f.rationing.chosen.includes(p.name) ? 'Yes' : 'No'}</td></tr>)}</tbody>
        </table></div>
        <p>Funded set: {f.rationing.chosen.join(' and ')}, spending {num(f.rationing.spend)} of {num(f.capitalBudget)} for a total NPV of {num(f.rationing.totalNpv)}.</p>
        <Source p={finance.provenance} />
      </section>

      <section id="interventions" className="demo-card">
        <p className="demo-eyebrow">5. Interventions</p>
        <h2>What happened when the board acted?</h2>
        <p>Both risks above appetite were taken through the lifecycle. Each option, approval and measured result below is synthetic.</p>
        {outcomes.map(o => <article key={o.record.id} className="demo-action" data-outcome={o.success ? 'met' : 'open'}>
          <h3>{o.plan.metric}</h3>
          <LifecycleStrip stage={o.life.stage} done={o.life.done} />
          <p><strong>{o.success ? 'Target met and verified.' : 'Target not met.'}</strong> {o.life.note}</p>
          <dl>
            <dt>Diagnosis</dt><dd>{o.plan.case?.diagnosis.cause} Evidence: {o.plan.case?.diagnosis.evidence}</dd>
            <dt>Options considered</dt><dd><ol>{o.plan.case?.options.map((x, i) => <li key={i}>{i === o.plan.case?.chosen ? 'Chosen: ' : ''}{x.action} Expected effect: {x.effect}.</li>)}</ol></dd>
            <dt>Approved</dt><dd>{o.plan.case?.approval.by}, {o.plan.case?.approval.role}, {o.plan.case ? date(o.plan.case.approval.at) : ''}</dd>
            <dt>Residual score over time</dt><dd>{o.path} against a target of {o.plan.target}</dd>
            <dt>Reviews</dt><dd><ol>{o.plan.reviews.map(x => <li key={x.at}>{date(x.at)}: {x.actual}. {x.evidence}{x.next ? ' Revised action: ' + x.next : ''}</li>)}</ol></dd>
            {o.record.verificationNote && <><dt>Verification</dt><dd>{o.record.verificationNote}</dd></>}
            {!o.success && o.last && <><dt>Next review</dt><dd>{date(o.last.due)}</dd></>}
          </dl>
        </article>)}
      </section>

      <section id="board" className="demo-card demo-report" aria-labelledby="board-title">
        <p className="demo-eyebrow">6. Board report</p>
        <h2 id="board-title">Board report: {w.organisation}</h2>
        <p className="demo-banner-inline">Synthetic demonstration. Fictional organisation. Prepared {date(story.asOf)}.</p>
        <h3>Decision status</h3>
        <p><strong>{review.status}.</strong></p>
        <h3>Findings across the three pillars</h3>
        <ul>{findings.map(x => <li key={x}>{x}</li>)}</ul>
        <h3>Intervention outcomes</h3>
        <div className="demo-table" tabIndex={0} role="region" aria-label="Intervention outcomes"><table><caption className="sr-only">Intervention outcomes</caption>
          <thead><tr><th scope="col">Measure</th><th scope="col">Baseline to target</th><th scope="col">Results</th><th scope="col">Outcome</th></tr></thead>
          <tbody>{outcomes.map(o => <tr key={o.record.id}><th scope="row">{o.plan.metric}</th><td>{o.plan.baseline} to {o.plan.target}</td><td>{o.path}</td><td>{o.success ? 'Met and verified' : 'Not met. ' + o.life.stage + ', next review ' + (o.last ? date(o.last.due) : '')}</td></tr>)}</tbody>
        </table></div>
        <h3>Matters for the board</h3>
        {review.issues.length ? <ul>{review.issues.map(x => <li key={x.reason}>{x.reason}</li>)}</ul> : <p>None.</p>}
        {story.stale.map(x => <p key={x}>{x}</p>)}
        <h3>Basis</h3>
        <ul>{[strategy, risk, loss, finance].map(x => <li key={x.provenance.engine}>{x.provenance.source} · {x.provenance.engine}</li>)}</ul>
        <p>{story.ctx.label} Strategic scores are ordinal and risk scores are likelihood times impact on a 1 to 25 scale; neither is a probability or an amount of money.</p>
        <button type="button" className="demo-print" onClick={() => window.print()}>Print the board report</button>
      </section>
    <p className="demo-source">Told as of {date(story.asOf)}.</p>
  </Shell>
}
