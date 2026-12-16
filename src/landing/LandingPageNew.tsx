import { ArrowRight, Check, Zap, Shield, TrendingUp, BarChart3, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStrategyStore } from '../store'
import { ROUTES } from '../routes'
import { BuildStamp } from '../components/BuildStamp'
import { LuminaOneWordmark } from '../components/LuminaOneLogo'
import { ModuleCube } from '../components/ModuleCube'
import { RevolvingDiamond } from '../components/RevolvingDiamond'

export function LandingPageNew() {
  const navigate = useNavigate()
  const createScenario = useStrategyStore(state => state.createScenario)

  const handleGetStarted = () => {
    createScenario({
      name: 'Demo: Asia-Pacific Expansion',
      objective: 'Establish market leadership in APAC region through strategic partnerships and localized product offerings',
      timeHorizon: 5,
      assumptions: [
        'APAC market will grow 12% annually over next 5 years',
        'Strategic partnerships reduce market entry costs by 40%',
        'Localized products increase customer acquisition by 60%',
        'Competitive landscape remains stable with 3 major players',
        'Regulatory environment favorable for foreign investment'
      ]
    })
    navigate(ROUTES.app.overview)
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <LuminaOneWordmark />

          <nav className="hidden md:flex items-center gap-8">
            <a href="#modules" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
              Modules
            </a>
            <a href="#customers" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
              Use cases
            </a>
            <a href="#features" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
              Features
            </a>
            <button
              onClick={() => navigate(ROUTES.login)}
              className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-white/90 transition-all"
            >
              Dashboard
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-32 px-6 overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-purple-600/10 to-pink-600/10 animate-pulse" style={{ animationDuration: '8s' }} />
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute inset-0 opacity-25 bg-cover bg-center" style={{backgroundImage: 'url(https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2000&q=85)'}} />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            {/* Left: Copy */}
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-full text-sm font-medium">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent font-semibold">
                  Complete Business Intelligence Platform
                </span>
              </div>

              <h1 className="text-6xl md:text-7xl font-bold leading-[1.1] tracking-tight">
                One platform.
                <br />
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Every insight.
                </span>
              </h1>

              <p className="text-xl font-normal text-white/70 max-w-lg leading-relaxed">
                Explore strategy, risk and finance through three dedicated engines and a shared decision workspace.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleGetStarted}
                  className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-2xl shadow-purple-500/20"
                >
                  Explore workspace
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => navigate(ROUTES.login)}
                  className="px-8 py-4 bg-white/5 border border-white/10 text-white font-semibold rounded-xl hover:bg-white/10 transition-all"
                >
                  View Live Demo
                </button>
              </div>

              <div className="flex items-center gap-8 pt-4">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-medium text-white/60">No credit card</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-medium text-white/60">Demonstration access</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-medium text-white/60">Explore independently</span>
                </div>
              </div>
            </div>

            {/* Right: Revolving Diamond */}
            <div className="flex justify-center lg:justify-end">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-[120px] rounded-full" />
                <RevolvingDiamond size={350} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Modules Section */}
      <section id="modules" className="py-32 px-6 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-blue-950/5 to-black" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-sm text-blue-400 font-semibold mb-6 tracking-wide">
              THREE POWERFUL MODULES
            </div>
            <h2 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight">
              Click any module to explore
            </h2>
            <p className="text-xl font-normal text-white/60 max-w-3xl mx-auto leading-relaxed">
              Each module is a complete platform on its own. Together, they create an unstoppable
              intelligence system that keeps your entire organization aligned.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
            {/* Strategy Module */}
            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-purple-600/5 blur-3xl group-hover:from-purple-500/10 group-hover:to-purple-600/10 transition-all duration-500 rounded-full" />

              <div className="relative text-center space-y-6">
                <ModuleCube
                  color="strategy"
                  size={220}
                  className="mx-auto"
                  href="https://ambi-sight-reloaded.vercel.app/"
                />

                <div>
                  <div className="inline-flex items-center gap-2 mb-3">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    <h3 className="text-2xl font-bold tracking-tight">Lumina S</h3>
                  </div>
                  <p className="text-white/60 mb-6 leading-relaxed font-normal">
                    Strategic planning workspace. Define scenarios, set objectives, track KPIs.
                    The source of truth for your entire organization.
                  </p>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-purple-400" />
                      <span>Scenario modeling</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-purple-400" />
                      <span>KPI tracking</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-purple-400" />
                      <span>Assumption management</span>
                    </div>
                  </div>

                  <a
                    href="https://ambi-sight-reloaded.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 transition-colors text-sm font-semibold"
                  >
                    Launch Lumina S
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Risk Module */}
            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-red-600/5 blur-3xl group-hover:from-red-500/10 group-hover:to-red-600/10 transition-all duration-500 rounded-full" />

              <div className="relative text-center space-y-6">
                <ModuleCube
                  color="risk"
                  size={220}
                  className="mx-auto"
                  href="https://lumina-r.vercel.app/"
                />

                <div>
                  <div className="inline-flex items-center gap-2 mb-3">
                    <Shield className="w-5 h-5 text-red-400" />
                    <h3 className="text-2xl font-bold tracking-tight">Lumina R</h3>
                  </div>
                  <p className="text-white/60 mb-6 leading-relaxed font-normal">
                    Risk intelligence engine. Auto-derived threat analysis and exposure scoring
                    based on your strategy.
                  </p>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-red-400" />
                      <span>Auto-derived risks</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-red-400" />
                      <span>Exposure scoring</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-red-400" />
                      <span>Impact analysis</span>
                    </div>
                  </div>

                  <a
                    href="https://lumina-r.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors text-sm font-semibold"
                  >
                    Launch Lumina R
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Finance Module */}
            <div className="group relative">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-yellow-600/5 blur-3xl group-hover:from-yellow-500/10 group-hover:to-yellow-600/10 transition-all duration-500 rounded-full" />

              <div className="relative text-center space-y-6">
                <ModuleCube
                  color="finance"
                  size={220}
                  className="mx-auto"
                  href="https://lumina-f-ivory.vercel.app/"
                />

                <div>
                  <div className="inline-flex items-center gap-2 mb-3">
                    <BarChart3 className="w-5 h-5 text-yellow-400" />
                    <h3 className="text-2xl font-bold tracking-tight">Lumina F</h3>
                  </div>
                  <p className="text-white/60 mb-6 leading-relaxed font-normal">
                    Financial modeling suite. Risk-adjusted projections and multi-year forecasts
                    derived from your strategy.
                  </p>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-yellow-400" />
                      <span>Multi-year forecasts</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-yellow-400" />
                      <span>Risk adjustments</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center text-sm text-white/50 font-medium">
                      <Check className="w-4 h-4 text-yellow-400" />
                      <span>Scenario comparison</span>
                    </div>
                  </div>

                  <a
                    href="https://lumina-f-ivory.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-yellow-400 hover:text-yellow-300 transition-colors text-sm font-semibold"
                  >
                    Launch Lumina F
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="customers" className="py-24 px-6 bg-slate-950">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs tracking-[.3em] text-cyan-300 mb-4">INTELLIGENCE IN PRACTICE</p>
          <h2 className="text-4xl md:text-5xl font-semibold mb-10">Three lenses. One decision.</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { title: 'Market expansion', image: 'photo-1486406146926-c627a92ad1ab', text: 'Compare market entry options, strategic assumptions and competitive exposure.', route: 'strategy' },
              { title: 'Enterprise resilience', image: 'photo-1518770660439-4636190af475', text: 'Explore operational vulnerabilities, risk controls and exposure scenarios.', route: 'risk' },
              { title: 'Capital allocation', image: 'photo-1611974789855-9c2a0a7236a3', text: 'Explore financial projections and the implications of strategic choices.', route: 'finance' },
            ].map(item => (
              <article key={item.route} className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                <img src={'https://images.unsplash.com/'+item.image+'?auto=format&fit=crop&w=1000&q=85'} alt={item.title} loading="lazy" className="w-full h-56 object-cover" />
                <div className="p-6">
                  <p className="text-xs uppercase tracking-widest text-cyan-300 mb-3">Illustrative use case</p>
                  <h3 className="text-2xl font-semibold mb-3">{item.title}</h3>
                  <p className="text-slate-300 mb-5">{item.text}</p>
                  <button onClick={()=>navigate('/app/'+item.route)} className="inline-flex items-center gap-2 text-cyan-300">Explore workspace <ArrowRight className="w-4 h-4"/></button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="features" className="py-32 px-6 bg-gradient-to-b from-black via-purple-950/10 to-black">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
              How it works
            </h2>
            <p className="text-xl text-white/60 font-normal">
              Intelligence that flows automatically. No manual data entry. No reconciliation.
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-red-500/10 to-yellow-500/10 blur-3xl rounded-3xl" />

            <div className="relative bg-white/[0.02] border border-white/10 rounded-3xl p-12 backdrop-blur-xl">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 mx-auto bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center">
                    <TrendingUp className="w-8 h-8 text-purple-400" />
                  </div>
                  <div className="text-6xl font-bold text-purple-400 tracking-tight">1</div>
                  <h3 className="text-xl font-semibold tracking-tight">Define Strategy</h3>
                  <p className="text-white/60 text-sm leading-relaxed font-normal">
                    Create your scenario with objectives, assumptions, and KPIs. This is your single source of truth.
                  </p>
                </div>

                <div className="hidden md:flex items-center justify-center">
                  <ArrowRight className="w-12 h-12 text-white/20" />
                </div>

                <div className="text-center space-y-4">
                  <div className="w-16 h-16 mx-auto bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center">
                    <Shield className="w-8 h-8 text-red-400" />
                  </div>
                  <div className="text-6xl font-bold text-red-400 tracking-tight">2</div>
                  <h3 className="text-xl font-semibold tracking-tight">Risk Auto-Derives</h3>
                  <p className="text-white/60 text-sm leading-relaxed font-normal">
                    Lumina analyzes your strategy and automatically identifies risks, scores exposures, and calculates threat levels.
                  </p>
                </div>
              </div>

              <div className="flex justify-center my-8">
                <ArrowRight className="w-12 h-12 text-white/20 rotate-90" />
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-yellow-500/10 border border-yellow-500/20 rounded-2xl flex items-center justify-center">
                  <BarChart3 className="w-8 h-8 text-yellow-400" />
                </div>
                <div className="text-6xl font-bold text-yellow-400 tracking-tight">3</div>
                <h3 className="text-xl font-semibold tracking-tight">Finance Models Build</h3>
                <p className="text-white/60 text-sm leading-relaxed max-w-md mx-auto font-normal">
                  Financial projections are generated from your strategy and adjusted for the identified risks. See year-by-year forecasts instantly.
                </p>
              </div>

              <div className="mt-12 pt-8 border-t border-white/10 text-center">
                <p className="text-white/80 mb-6 text-lg font-normal">
                  Change your strategy once. Watch everything update in real-time.
                </p>
                <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-xl">
                  <Zap className="w-5 h-5 text-purple-400" />
                  <span className="text-sm font-semibold text-purple-300">Real-time cascade across all modules</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-40 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-600/20 to-pink-600/20" />
        <div className="absolute inset-0 bg-black/60" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-5xl md:text-6xl font-bold mb-6 leading-tight tracking-tight">
            Turn complexity into
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              crystal clarity
            </span>
          </h2>
          <p className="text-xl text-white/70 mb-12 max-w-2xl mx-auto leading-relaxed font-normal">
            Join forward-thinking enterprises using Lumina ONE to unify Strategy, Risk, and Finance
            into a single source of truth.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <button
              onClick={handleGetStarted}
              className="group px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-lg font-semibold rounded-xl transition-all inline-flex items-center justify-center gap-3 shadow-2xl shadow-purple-500/20"
            >
              Explore workspace
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => navigate(ROUTES.login)}
              className="px-10 py-5 bg-white/5 border border-white/10 text-white text-lg font-semibold rounded-xl hover:bg-white/10 transition-all"
            >
              View Live Demo
            </button>
          </div>

          <p className="text-sm text-white/50 font-medium">
            No credit card required • Demonstration access • Explore independently
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-12 px-6 bg-black">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <LuminaOneWordmark />
              <div className="flex items-center gap-6 text-sm text-white/60 font-medium">
                <a href="#modules" className="hover:text-white transition-colors">Modules</a>
                <a href="#customers" className="hover:text-white transition-colors">Use cases</a>
                <a href="#features" className="hover:text-white transition-colors">Features</a>
                <button onClick={() => navigate(ROUTES.login)} className="hover:text-white transition-colors">
                  Dashboard
                </button>
              </div>
            </div>
            <BuildStamp className="text-white/30" />
          </div>
          <div className="text-center md:text-left text-sm text-white/40 font-normal">
            © 2026 Lumina One. Complete business intelligence platform.
          </div>
        </div>
      </footer>
    </div>
  )
}
