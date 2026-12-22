export type Pillar='strategy'|'risk'|'finance'
export interface Framework{ id:string;pillar:Pillar;name:string;category:string;source:string;question:string;fields:string[];output:string;url?:string;studio?:string;studioLabel?:string }
export const pillars:{id:Pillar;letter:string;name:string;description:string;color:string;studio:string}[]=[{id:'strategy',letter:'S',name:'Strategy',description:'Competitive position, growth, business models and execution',color:'#a78bfa',studio:'/app/strategic-studio'},{id:'risk',letter:'R',name:'Risk',description:'Governance, exposure, controls, resilience and uncertainty',color:'#f17183',studio:'/app/risk-studio'},{id:'finance',letter:'F',name:'Finance',description:'Valuation, investment, liquidity and performance',color:'#e4be62',studio:'/app/financial-studio'}]
export const frameworks:Framework[]=[
  {
    "id": "s-pestle-analysis",
    "pillar": "strategy",
    "name": "PESTLE analysis",
    "category": "Environment",
    "source": "PESTLE tradition",
    "question": "Which external forces change the opportunity?",
    "fields": [
      "Political and policy factors",
      "Economic conditions",
      "Social and demographic shifts",
      "Technology",
      "Legal obligations",
      "Environmental conditions"
    ],
    "output": "Rank material trends by evidence, timing and strategic consequence."
  },
  {
    "id": "s-porter-s-five-forces",
    "pillar": "strategy",
    "name": "Porter's Five Forces",
    "category": "Environment",
    "source": "Porter, Competitive Strategy (1980)",
    "question": "How attractive is the industry structure?",
    "fields": [
      "Existing rivalry",
      "New entrants",
      "Supplier bargaining power",
      "Buyer bargaining power",
      "Substitute offerings"
    ],
    "output": "Identify the forces constraining profitability and possible strategic responses.",
    "url": "https://www.isc.hbs.edu/strategy/business-strategy/Pages/the-five-forces.aspx"
  },
  {
    "id": "s-strategic-group-mapping",
    "pillar": "strategy",
    "name": "Strategic group mapping",
    "category": "Environment",
    "source": "Porter, Competitive Strategy (1980)",
    "question": "Who competes on similar strategic dimensions?",
    "fields": [
      "Industry boundary",
      "Two differentiating axes",
      "Competitors and positions",
      "Mobility barriers"
    ],
    "output": "Map rival clusters and feasible repositioning."
  },
  {
    "id": "s-competitor-response-profiling",
    "pillar": "strategy",
    "name": "Competitor response profiling",
    "category": "Environment",
    "source": "Porter, Competitive Strategy (1980)",
    "question": "How might a competitor react to a move?",
    "fields": [
      "Competitor objectives",
      "Current strategy",
      "Capability and constraints",
      "Likely response and trigger"
    ],
    "output": "Assess the response most relevant to the decision."
  },
  {
    "id": "s-industry-life-cycle",
    "pillar": "strategy",
    "name": "Industry life cycle",
    "category": "Environment",
    "source": "Industry evolution literature",
    "question": "How does industry maturity shape strategic options?",
    "fields": [
      "Emergence and adoption evidence",
      "Growth trajectory",
      "Consolidation dynamics",
      "Maturity or decline signals"
    ],
    "output": "Choose investments consistent with the observed phase."
  },
  {
    "id": "s-experience-curve",
    "pillar": "strategy",
    "name": "Experience curve",
    "category": "Environment",
    "source": "BCG, experience curve tradition",
    "question": "Will cumulative experience reduce relative cost?",
    "fields": [
      "Cumulative output",
      "Unit cost history",
      "Learning sources",
      "Competitor cost position"
    ],
    "output": "Describe a testable cost advantage and limits to extrapolation."
  },
  {
    "id": "s-swot-analysis",
    "pillar": "strategy",
    "name": "SWOT analysis",
    "category": "Diagnosis",
    "source": "SWOT planning tradition",
    "question": "Which internal and external conditions matter to this decision?",
    "fields": [
      "Strengths",
      "Weaknesses",
      "Opportunities",
      "Threats"
    ],
    "output": "Identify the few factors that change the strategic choice."
  },
  {
    "id": "s-tows-matrix",
    "pillar": "strategy",
    "name": "TOWS matrix",
    "category": "Diagnosis",
    "source": "Weihrich, The TOWS Matrix (1982)",
    "question": "How can internal capabilities address external conditions?",
    "fields": [
      "Strength-opportunity options",
      "Strength-threat options",
      "Weakness-opportunity options",
      "Weakness-threat responses"
    ],
    "output": "Compare combinations and select a specific course of action."
  },
  {
    "id": "s-value-chain-analysis",
    "pillar": "strategy",
    "name": "Value chain analysis",
    "category": "Diagnosis",
    "source": "Porter, Competitive Advantage (1985)",
    "question": "Where are value and costs created?",
    "fields": [
      "Primary activities",
      "Supporting activities",
      "Cost drivers and linkages",
      "Differentiation opportunities"
    ],
    "output": "Locate activity-system changes with evidence of value.",
    "url": "https://www.isc.hbs.edu/strategy/business-strategy/Pages/the-value-chain.aspx"
  },
  {
    "id": "s-vrio",
    "pillar": "strategy",
    "name": "VRIO",
    "category": "Diagnosis",
    "source": "Barney, resource-based view",
    "question": "Which resources can sustain an advantage?",
    "fields": [
      "Value created",
      "Rarity relative to rivals",
      "Imitability and substitutes",
      "Organisation to capture value"
    ],
    "output": "Assess each resource against the four dimensions with evidence."
  },
  {
    "id": "s-core-competence",
    "pillar": "strategy",
    "name": "Core competence",
    "category": "Diagnosis",
    "source": "Prahalad and Hamel, The Core Competence of the Corporation (1990)",
    "question": "Which capabilities can support multiple opportunities?",
    "fields": [
      "Customer benefit",
      "Access to markets",
      "Difficulty of imitation",
      "Capability investments"
    ],
    "output": "Identify a competence and a development priority."
  },
  {
    "id": "s-dynamic-capabilities",
    "pillar": "strategy",
    "name": "Dynamic capabilities",
    "category": "Diagnosis",
    "source": "Teece, Pisano and Shuen (1997); Teece (2007)",
    "question": "How can the firm adapt as conditions change?",
    "fields": [
      "Sensing opportunities",
      "Seizing choices",
      "Reconfiguring resources",
      "Evidence of repeatability"
    ],
    "output": "Define a capability renewal programme and indicators."
  },
  {
    "id": "s-resource-based-view",
    "pillar": "strategy",
    "name": "Resource-based view",
    "category": "Diagnosis",
    "source": "Barney, Firm Resources and Sustained Competitive Advantage (1991)",
    "question": "Which firm-specific assets explain performance differences?",
    "fields": [
      "Resources and capabilities",
      "Heterogeneity",
      "Mobility and imitation",
      "Value capture"
    ],
    "output": "Separate durable resources from easily replicated advantages."
  },
  {
    "id": "s-activity-system-mapping",
    "pillar": "strategy",
    "name": "Activity system mapping",
    "category": "Diagnosis",
    "source": "Porter, What Is Strategy? (1996)",
    "question": "Do activities reinforce the chosen position?",
    "fields": [
      "Value proposition",
      "Core activities",
      "Reinforcing links",
      "Trade-offs and incompatibilities"
    ],
    "output": "Show fit and the activities that should be excluded.",
    "url": "https://www.isc.hbs.edu/strategy/Pages/strategy-explained.aspx"
  },
  {
    "id": "s-strategic-fit-analysis",
    "pillar": "strategy",
    "name": "Strategic fit analysis",
    "category": "Diagnosis",
    "source": "Strategic alignment and contingency literature",
    "question": "Do capabilities and choices match the external context?",
    "fields": [
      "External requirements",
      "Internal capabilities",
      "Resource and operating constraints",
      "Misalignment evidence"
    ],
    "output": "Identify fit gaps and corrective decisions."
  },
  {
    "id": "s-strategy-diamond",
    "pillar": "strategy",
    "name": "Strategy diamond",
    "category": "Choices",
    "source": "Hambrick and Fredrickson, Are You Sure You Have a Strategy? (2001)",
    "question": "Are all five strategic choices coherent?",
    "fields": [
      "Arenas",
      "Vehicles",
      "Differentiators",
      "Staging",
      "Economic logic"
    ],
    "output": "Produce an integrated strategy with explicit trade-offs."
  },
  {
    "id": "s-porter-s-generic-strategies",
    "pillar": "strategy",
    "name": "Porter's generic strategies",
    "category": "Choices",
    "source": "Porter, Competitive Strategy (1980)",
    "question": "What position creates defensible relative value?",
    "fields": [
      "Target scope",
      "Relative cost position",
      "Differentiation attributes",
      "Trade-offs"
    ],
    "output": "Clarify cost, differentiation or focus logic and its constraints.",
    "url": "https://www.isc.hbs.edu/strategy/business-strategy/Pages/strategic-positioning.aspx"
  },
  {
    "id": "s-bowman-s-strategy-clock",
    "pillar": "strategy",
    "name": "Bowman's strategy clock",
    "category": "Choices",
    "source": "Bowman and Faulkner, Competitive and Corporate Strategy (1997)",
    "question": "How do price and perceived value position the offer?",
    "fields": [
      "Price relative to alternatives",
      "Perceived benefit",
      "Target customers",
      "Margin and defensibility"
    ],
    "output": "Choose a position supported by customer evidence."
  },
  {
    "id": "s-value-disciplines",
    "pillar": "strategy",
    "name": "Value disciplines",
    "category": "Choices",
    "source": "Treacy and Wiersema, The Discipline of Market Leaders (1995)",
    "question": "Which value promise drives the operating model?",
    "fields": [
      "Operational excellence",
      "Product leadership",
      "Customer intimacy",
      "Capability and threshold trade-offs"
    ],
    "output": "Specify the primary promise and minimum performance elsewhere."
  },
  {
    "id": "s-blue-ocean-strategy",
    "pillar": "strategy",
    "name": "Blue Ocean strategy",
    "category": "Choices",
    "source": "Kim and Mauborgne, Blue Ocean Strategy (2005)",
    "question": "Can market boundaries be reconstructed?",
    "fields": [
      "Factors to remove",
      "Factors to reduce",
      "Factors to increase",
      "Factors to introduce"
    ],
    "output": "Articulate a value innovation hypothesis and test it with non-customers."
  },
  {
    "id": "s-strategy-kernel",
    "pillar": "strategy",
    "name": "Strategy kernel",
    "category": "Choices",
    "source": "Rumelt, Good Strategy/Bad Strategy (2011)",
    "question": "Does the strategy confront a specific obstacle?",
    "fields": [
      "Diagnosis",
      "Guiding policy",
      "Coherent actions",
      "Critical constraint and test"
    ],
    "output": "Produce a focused strategic response rather than an aspiration."
  },
  {
    "id": "s-ansoff-matrix",
    "pillar": "strategy",
    "name": "Ansoff matrix",
    "category": "Growth and portfolio",
    "source": "Ansoff, Strategies for Diversification (1957)",
    "question": "Which product-market growth route is appropriate?",
    "fields": [
      "Existing product and market",
      "New product opportunities",
      "New market opportunities",
      "Diversification evidence and constraints"
    ],
    "output": "Evaluate penetration, development and diversification choices."
  },
  {
    "id": "s-bcg-growth-share-matrix",
    "pillar": "strategy",
    "name": "BCG growth-share matrix",
    "category": "Growth and portfolio",
    "source": "BCG, growth-share matrix (1970)",
    "question": "How should scarce resources be allocated across businesses?",
    "fields": [
      "Market definition",
      "Market growth",
      "Relative market share",
      "Cash generation and reinvestment need"
    ],
    "output": "Locate a business in the portfolio and question the suggested allocation.",
    "url": "https://www.bcg.com/about/overview/our-history/growth-share-matrix"
  },
  {
    "id": "s-ge-mckinsey-nine-box-matrix",
    "pillar": "strategy",
    "name": "GE-McKinsey nine-box matrix",
    "category": "Growth and portfolio",
    "source": "GE-McKinsey portfolio tradition",
    "question": "Which businesses merit investment?",
    "fields": [
      "Industry attractiveness criteria",
      "Competitive strength criteria",
      "Evidence and weights",
      "Interdependencies and capital limits"
    ],
    "output": "Prioritise investment, selective support or exit."
  },
  {
    "id": "s-adl-strategic-condition-matrix",
    "pillar": "strategy",
    "name": "ADL strategic condition matrix",
    "category": "Growth and portfolio",
    "source": "Arthur D. Little portfolio approach",
    "question": "How should competitive position and industry maturity shape investment?",
    "fields": [
      "Industry maturity",
      "Competitive position",
      "Resource needs",
      "Uncertainty and alternatives"
    ],
    "output": "Compare investment posture with life-cycle context."
  },
  {
    "id": "s-three-horizons",
    "pillar": "strategy",
    "name": "Three horizons",
    "category": "Growth and portfolio",
    "source": "Baghai, Coley and White, The Alchemy of Growth (1999)",
    "question": "How should present performance and future opportunities be balanced?",
    "fields": [
      "Core business improvements",
      "Emerging business opportunities",
      "Longer-term options",
      "Funding and milestones"
    ],
    "output": "Create a balanced horizon portfolio and explicit review dates."
  },
  {
    "id": "s-product-market-fit",
    "pillar": "strategy",
    "name": "Product-market fit",
    "category": "Growth and portfolio",
    "source": "Product-market fit practice",
    "question": "Is there evidence that an offer meets a meaningful need?",
    "fields": [
      "Target segment",
      "Problem and alternatives",
      "Usage and repeat purchase evidence",
      "Retention or willingness to pay"
    ],
    "output": "Specify the next validation test and evidence threshold."
  },
  {
    "id": "s-product-life-cycle",
    "pillar": "strategy",
    "name": "Product life cycle",
    "category": "Growth and portfolio",
    "source": "Product life-cycle literature",
    "question": "What should change as a product matures?",
    "fields": [
      "Demand and adoption",
      "Margins and competition",
      "Product phase evidence",
      "Investment or retirement choices"
    ],
    "output": "Define phase-specific priorities without assuming a fixed curve."
  },
  {
    "id": "s-corporate-parenting-advantage",
    "pillar": "strategy",
    "name": "Corporate parenting advantage",
    "category": "Growth and portfolio",
    "source": "Campbell, Goold and Alexander, Corporate Strategy (1995)",
    "question": "Why is this corporate parent the best owner?",
    "fields": [
      "Business needs",
      "Parent capabilities",
      "Value creation opportunities",
      "Costs and interference risks"
    ],
    "output": "Test whether ownership adds net value compared with alternatives."
  },
  {
    "id": "s-synergy-assessment",
    "pillar": "strategy",
    "name": "Synergy assessment",
    "category": "Growth and portfolio",
    "source": "Corporate strategy and M&A practice",
    "question": "What value can combination realistically create?",
    "fields": [
      "Revenue opportunities",
      "Cost savings",
      "Integration costs",
      "Timing and execution dependencies"
    ],
    "output": "Specify incremental benefits with accountable milestones."
  },
  {
    "id": "s-business-model-canvas",
    "pillar": "strategy",
    "name": "Business Model Canvas",
    "category": "Business models",
    "source": "Osterwalder and Pigneur, Business Model Generation (2010)",
    "question": "How does the venture create and capture value?",
    "fields": [
      "Customers and needs",
      "Offer and customer access",
      "Operating resources and activities",
      "Commercial relationships and partners",
      "Revenue and cost logic"
    ],
    "output": "Document a single business model and the weakest assumption.",
    "url": "https://www.strategyzer.com/library/the-business-model-canvas"
  },
  {
    "id": "s-lean-canvas",
    "pillar": "strategy",
    "name": "Lean Canvas",
    "category": "Business models",
    "source": "Ash Maurya, Running Lean",
    "question": "Which early venture assumptions require testing?",
    "fields": [
      "Problem and current alternatives",
      "Customer segment",
      "Proposed solution and value",
      "Channels and economics",
      "Key measures and defensibility"
    ],
    "output": "Prioritise the shortest viable test of business-model risk."
  },
  {
    "id": "s-value-proposition-assessment",
    "pillar": "strategy",
    "name": "Value proposition assessment",
    "category": "Business models",
    "source": "Value proposition design tradition",
    "question": "Does the offer address important customer outcomes?",
    "fields": [
      "Customer task",
      "Customer obstacles",
      "Desired outcomes",
      "Offer and supporting proof"
    ],
    "output": "Test fit between observed needs and value delivered."
  },
  {
    "id": "s-jobs-to-be-done",
    "pillar": "strategy",
    "name": "Jobs to be Done",
    "category": "Business models",
    "source": "Christensen and colleagues, Competing Against Luck (2016)",
    "question": "What progress is the customer trying to make?",
    "fields": [
      "Situation and motivation",
      "Functional outcomes",
      "Social and emotional outcomes",
      "Current alternatives and switching barriers"
    ],
    "output": "State the job and test a solution against real behaviour."
  },
  {
    "id": "s-kano-model",
    "pillar": "strategy",
    "name": "Kano model",
    "category": "Business models",
    "source": "Kano and colleagues (1984)",
    "question": "How do product attributes affect satisfaction?",
    "fields": [
      "Customer group",
      "Basic requirements",
      "Performance attributes",
      "Potential delights",
      "Evidence of preference"
    ],
    "output": "Prioritise attributes by satisfaction effects and delivery cost."
  },
  {
    "id": "s-customer-journey-mapping",
    "pillar": "strategy",
    "name": "Customer journey mapping",
    "category": "Business models",
    "source": "Service design and customer-experience practice",
    "question": "Where does customer experience break down?",
    "fields": [
      "Customer objective",
      "Journey stages and touchpoints",
      "Experience evidence",
      "Pain points and opportunities"
    ],
    "output": "Select the most consequential touchpoint improvement."
  },
  {
    "id": "s-segmentation-targeting-and-positioning",
    "pillar": "strategy",
    "name": "Segmentation, targeting and positioning",
    "category": "Market strategy",
    "source": "Marketing strategy tradition",
    "question": "Which customers should be served and why?",
    "fields": [
      "Segments and evidence",
      "Target selection criteria",
      "Competitive frame",
      "Positioning claim and proof"
    ],
    "output": "Define a target and a defensible position."
  },
  {
    "id": "s-marketing-mix-4ps",
    "pillar": "strategy",
    "name": "Marketing mix (4Ps)",
    "category": "Market strategy",
    "source": "McCarthy, Basic Marketing (1960)",
    "question": "Are commercial choices mutually reinforcing?",
    "fields": [
      "Product offer",
      "Price and value",
      "Distribution and access",
      "Promotion and communication"
    ],
    "output": "Identify which mix changes support the chosen positioning."
  },
  {
    "id": "s-services-marketing-mix-7ps",
    "pillar": "strategy",
    "name": "Services marketing mix (7Ps)",
    "category": "Market strategy",
    "source": "Booms and Bitner, services marketing (1981)",
    "question": "Does the service system deliver the promised experience?",
    "fields": [
      "Offer and price",
      "Place and promotion",
      "People",
      "Process",
      "Physical evidence"
    ],
    "output": "Assess delivery consistency and the most relevant service change."
  },
  {
    "id": "s-aarrr-funnel",
    "pillar": "strategy",
    "name": "AARRR funnel",
    "category": "Market strategy",
    "source": "Dave McClure, pirate metrics tradition",
    "question": "Where in the user lifecycle is growth constrained?",
    "fields": [
      "Acquisition",
      "Activation",
      "Retention",
      "Referral",
      "Revenue"
    ],
    "output": "Identify the conversion bottleneck and a measurement plan."
  },
  {
    "id": "s-network-effects-assessment",
    "pillar": "strategy",
    "name": "Network effects assessment",
    "category": "Market strategy",
    "source": "Platform economics literature",
    "question": "Does additional participation improve value?",
    "fields": [
      "Participant sides",
      "Direct and indirect benefits",
      "Congestion or negative effects",
      "Switching and multi-homing"
    ],
    "output": "Test whether network benefits are observable and defensible."
  },
  {
    "id": "s-platform-ecosystem-mapping",
    "pillar": "strategy",
    "name": "Platform ecosystem mapping",
    "category": "Market strategy",
    "source": "Platform strategy literature",
    "question": "Which actors are needed to create platform value?",
    "fields": [
      "Core interaction",
      "Participants and complementors",
      "Governance and access",
      "Incentives and monetisation"
    ],
    "output": "Identify dependencies and governance choices."
  },
  {
    "id": "s-cage-distance-framework",
    "pillar": "strategy",
    "name": "CAGE distance framework",
    "category": "International strategy",
    "source": "Ghemawat, Distance Still Matters (2001)",
    "question": "Which cross-border differences affect market entry?",
    "fields": [
      "Cultural distance",
      "Administrative differences",
      "Geographic distance",
      "Economic distance"
    ],
    "output": "Compare candidate markets on material distance and mitigation."
  },
  {
    "id": "s-aaa-global-strategy",
    "pillar": "strategy",
    "name": "AAA global strategy",
    "category": "International strategy",
    "source": "Ghemawat, Redefining Global Strategy (2007)",
    "question": "How should global activity balance local fit and efficiency?",
    "fields": [
      "Adaptation needs",
      "Aggregation possibilities",
      "Arbitrage opportunities",
      "Coordination trade-offs"
    ],
    "output": "Select a configuration suited to the specific market."
  },
  {
    "id": "s-oli-eclectic-paradigm",
    "pillar": "strategy",
    "name": "OLI eclectic paradigm",
    "category": "International strategy",
    "source": "Dunning, eclectic paradigm",
    "question": "What explains international production choices?",
    "fields": [
      "Ownership advantages",
      "Location advantages",
      "Internalisation benefits",
      "Alternatives to foreign direct investment"
    ],
    "output": "Compare export, licensing, partnership and investment conditions."
  },
  {
    "id": "s-uppsala-internationalisation",
    "pillar": "strategy",
    "name": "Uppsala internationalisation",
    "category": "International strategy",
    "source": "Johanson and Vahlne (1977; 2009)",
    "question": "How will learning and commitment evolve internationally?",
    "fields": [
      "Current knowledge",
      "Network relationships",
      "Commitment levels",
      "Learning and next investment"
    ],
    "output": "Choose a staged entry path with learning milestones."
  },
  {
    "id": "s-institutional-analysis",
    "pillar": "strategy",
    "name": "Institutional analysis",
    "category": "International strategy",
    "source": "Institutional theory and international business literature",
    "question": "Which formal and informal institutions shape choices?",
    "fields": [
      "Regulation and enforcement",
      "Norms and legitimacy",
      "Cognitive expectations",
      "Local adjustment options"
    ],
    "output": "Record institutional constraints and credible responses."
  },
  {
    "id": "s-mckinsey-7s",
    "pillar": "strategy",
    "name": "McKinsey 7S",
    "category": "Organisation and execution",
    "source": "Waterman, Peters and Phillips, Structure Is Not Organization (1980)",
    "question": "Are the organisational elements mutually consistent?",
    "fields": [
      "Strategy and structure",
      "Systems",
      "Skills and staff",
      "Style",
      "Shared values"
    ],
    "output": "Identify misalignments and an intervention."
  },
  {
    "id": "s-galbraith-star-model",
    "pillar": "strategy",
    "name": "Galbraith Star Model",
    "category": "Organisation and execution",
    "source": "Galbraith, Designing Organizations",
    "question": "What organisation design supports the strategy?",
    "fields": [
      "Strategy",
      "Structure",
      "Processes",
      "Rewards",
      "People"
    ],
    "output": "Identify coherent design choices and dependencies."
  },
  {
    "id": "s-congruence-model",
    "pillar": "strategy",
    "name": "Congruence model",
    "category": "Organisation and execution",
    "source": "Nadler and Tushman, congruence model",
    "question": "Where do work and organisational arrangements misfit?",
    "fields": [
      "Tasks",
      "People",
      "Formal organisation",
      "Informal organisation"
    ],
    "output": "Prioritise a misalignment and its consequences."
  },
  {
    "id": "s-burke-litwin-model",
    "pillar": "strategy",
    "name": "Burke-Litwin model",
    "category": "Organisation and execution",
    "source": "Burke and Litwin, A Causal Model of Organizational Performance and Change (1992)",
    "question": "Which organisational change drivers matter most?",
    "fields": [
      "External environment and mission",
      "Leadership and culture",
      "Systems and structure",
      "Work climate and performance"
    ],
    "output": "State a testable causal hypothesis for change."
  },
  {
    "id": "s-balanced-scorecard",
    "pillar": "strategy",
    "name": "Balanced Scorecard",
    "category": "Organisation and execution",
    "source": "Kaplan and Norton, balanced scorecard (1992)",
    "question": "How can strategy be translated into measures?",
    "fields": [
      "Financial outcomes",
      "Customer outcomes",
      "Internal processes",
      "Learning and capability"
    ],
    "output": "Define linked indicators, baselines, targets and owners."
  },
  {
    "id": "s-objectives-and-key-results-okr",
    "pillar": "strategy",
    "name": "Objectives and key results (OKR)",
    "category": "Organisation and execution",
    "source": "Objectives and key results practice",
    "question": "What measurable change supports an objective?",
    "fields": [
      "Qualitative objective",
      "Key result baselines",
      "Target values",
      "Time window and responsible team"
    ],
    "output": "Create a focused objective with measurable results."
  },
  {
    "id": "s-hoshin-kanri",
    "pillar": "strategy",
    "name": "Hoshin Kanri",
    "category": "Organisation and execution",
    "source": "Japanese policy deployment tradition",
    "question": "How should strategic priorities be deployed into daily work?",
    "fields": [
      "Breakthrough priority",
      "Annual objective",
      "Team-level alignment",
      "Review cycle and feedback"
    ],
    "output": "Translate one priority into aligned actions and review cadence."
  },
  {
    "id": "s-ogsm",
    "pillar": "strategy",
    "name": "OGSM",
    "category": "Organisation and execution",
    "source": "Objectives, goals, strategies and measures planning",
    "question": "Are goals and measures linked to a clear objective?",
    "fields": [
      "Objective",
      "Quantified goals",
      "Strategies",
      "Measures and responsibilities"
    ],
    "output": "Specify a coherent one-page execution plan."
  },
  {
    "id": "s-kotter-change-model",
    "pillar": "strategy",
    "name": "Kotter change model",
    "category": "Organisation and execution",
    "source": "Kotter, Leading Change (1996)",
    "question": "Which conditions are missing for organisational change?",
    "fields": [
      "Case for change and leadership",
      "Direction and participation",
      "Obstacles and initial outcomes",
      "Embedding change in practice"
    ],
    "output": "Identify the next missing change condition and evidence."
  },
  {
    "id": "s-adkar-change-assessment",
    "pillar": "strategy",
    "name": "ADKAR change assessment",
    "category": "Organisation and execution",
    "source": "Prosci ADKAR model",
    "question": "Which individual adoption barriers need attention?",
    "fields": [
      "Awareness",
      "Desire",
      "Knowledge",
      "Ability",
      "Reinforcement"
    ],
    "output": "Identify adoption barriers; use official guidance for formal application."
  },
  {
    "id": "s-organisational-ambidexterity",
    "pillar": "strategy",
    "name": "Organisational ambidexterity",
    "category": "Innovation and adaptation",
    "source": "March (1991); O'Reilly and Tushman",
    "question": "How can exploration and exploitation coexist?",
    "fields": [
      "Existing business improvement",
      "Exploratory initiatives",
      "Structural or contextual separation",
      "Leadership and integration mechanisms"
    ],
    "output": "Define a balance of activities and governance for conflicting demands."
  },
  {
    "id": "s-disruptive-innovation",
    "pillar": "strategy",
    "name": "Disruptive innovation",
    "category": "Innovation and adaptation",
    "source": "Christensen, The Innovator's Dilemma (1997)",
    "question": "Could a different offer or business model reshape competition?",
    "fields": [
      "Initial underserved market",
      "Performance trajectory",
      "Business model and incentives",
      "Incumbent response"
    ],
    "output": "Test disruption conditions without labelling every innovation disruptive."
  },
  {
    "id": "s-diffusion-of-innovations",
    "pillar": "strategy",
    "name": "Diffusion of innovations",
    "category": "Innovation and adaptation",
    "source": "Rogers, Diffusion of Innovations",
    "question": "What drives or constrains adoption?",
    "fields": [
      "Relative advantage",
      "Compatibility and complexity",
      "Trial and observability",
      "Adopter groups and channels"
    ],
    "output": "Design an adoption experiment grounded in customer evidence."
  },
  {
    "id": "s-technology-s-curve",
    "pillar": "strategy",
    "name": "Technology S-curve",
    "category": "Innovation and adaptation",
    "source": "Foster, Innovation: The Attacker's Advantage (1986)",
    "question": "Is the current technology approaching diminishing returns?",
    "fields": [
      "Performance measure",
      "Investment and performance history",
      "Alternative technology",
      "Switching and uncertainty"
    ],
    "output": "Identify evidence for continuing or redirecting investment."
  },
  {
    "id": "s-open-innovation",
    "pillar": "strategy",
    "name": "Open innovation",
    "category": "Innovation and adaptation",
    "source": "Chesbrough, Open Innovation (2003)",
    "question": "Where can external knowledge improve innovation?",
    "fields": [
      "Internal knowledge gaps",
      "External partners and knowledge",
      "IP and commercial arrangements",
      "Integration and value capture"
    ],
    "output": "Define a collaborative innovation pathway with safeguards."
  },
  {
    "id": "s-stage-gate-assessment",
    "pillar": "strategy",
    "name": "Stage-gate assessment",
    "category": "Innovation and adaptation",
    "source": "Cooper, stage-gate process literature",
    "question": "What evidence is needed before committing the next tranche?",
    "fields": [
      "Opportunity evidence",
      "Technical feasibility",
      "Commercial case",
      "Resources and review criteria"
    ],
    "output": "Record the proceed, revise or stop decision and evidence gaps."
  },
  {
    "id": "s-scenario-planning",
    "pillar": "strategy",
    "name": "Scenario planning",
    "category": "Decision methods",
    "source": "Schoemaker, Scenario Planning (1995); Shell scenario tradition",
    "question": "What alternative futures could change the decision?",
    "fields": [
      "Focal decision",
      "Driving forces",
      "Critical uncertainties",
      "Distinct plausible scenarios",
      "Signposts and options"
    ],
    "output": "Test choices across futures without presenting scenarios as forecasts."
  },
  {
    "id": "s-multi-criteria-decision-analysis",
    "pillar": "strategy",
    "name": "Multi-criteria decision analysis",
    "category": "Decision methods",
    "source": "Keeney and Raiffa, Decisions with Multiple Objectives (1976)",
    "question": "How do alternatives compare on explicit criteria?",
    "fields": [
      "Decision alternatives",
      "Criteria and weights",
      "Evidence-based scores",
      "Sensitivity and conflicting preferences"
    ],
    "output": "Rank alternatives with transparent weights and test sensitivity."
  },
  {
    "id": "s-decision-tree",
    "pillar": "strategy",
    "name": "Decision tree",
    "category": "Decision methods",
    "source": "Decision analysis tradition",
    "question": "Which branches and contingent decisions matter?",
    "fields": [
      "Decision alternatives",
      "Uncertain branches",
      "Probabilities and evidence",
      "Payoffs and later choices"
    ],
    "output": "Represent sequential choices and compare conditional outcomes."
  },
  {
    "id": "s-stakeholder-power-interest-mapping",
    "pillar": "strategy",
    "name": "Stakeholder power-interest mapping",
    "category": "Decision methods",
    "source": "Stakeholder analysis practice",
    "question": "Which stakeholders can affect the decision?",
    "fields": [
      "Stakeholder interests",
      "Influence and power",
      "Expected impact",
      "Engagement actions"
    ],
    "output": "Set proportionate engagement and accountability."
  },
  {
    "id": "s-kraljic-purchasing-portfolio",
    "pillar": "strategy",
    "name": "Kraljic purchasing portfolio",
    "category": "Decision methods",
    "source": "Kraljic, Purchasing Must Become Supply Management (1983)",
    "question": "How should procurement strategy vary by category?",
    "fields": [
      "Profit impact",
      "Supply risk",
      "Supplier market structure",
      "Relationship and sourcing options"
    ],
    "output": "Assign category priorities and sourcing responses."
  },
  {
    "id": "s-causal-loop-mapping",
    "pillar": "strategy",
    "name": "Causal loop mapping",
    "category": "Decision methods",
    "source": "System dynamics tradition, Sterman",
    "question": "What feedback relationships change outcomes over time?",
    "fields": [
      "Key variables",
      "Directional causal relationships",
      "Reinforcing or balancing loops",
      "Delays and evidence"
    ],
    "output": "Describe feedback hypotheses and intervention points."
  },
  {
    "id": "s-make-or-buy-analysis",
    "pillar": "strategy",
    "name": "Make-or-buy analysis",
    "category": "Decision methods",
    "source": "Transaction cost economics; Williamson",
    "question": "Which activities should be internal or contracted?",
    "fields": [
      "Asset specificity",
      "Transaction frequency and uncertainty",
      "Internal capability and cost",
      "Governance and supplier risks"
    ],
    "output": "Compare ownership and contracting with total costs and dependencies."
  },
  {
    "id": "s-game-theory-payoff-matrix",
    "pillar": "strategy",
    "name": "Game theory payoff matrix",
    "category": "Decision methods",
    "source": "Strategic interaction and game theory tradition",
    "question": "How do competitor choices affect outcomes?",
    "fields": [
      "Players and alternatives",
      "Payoffs by combination",
      "Information and assumptions",
      "Likely response and uncertainty"
    ],
    "output": "Identify strategic interactions and test payoff assumptions."
  },
  {
    "id": "r-iso-31000-risk-management",
    "pillar": "risk",
    "name": "ISO 31000 risk management",
    "category": "Governance",
    "source": "ISO 31000:2018",
    "question": "How should risk management support organisational objectives?",
    "fields": [
      "Context and scope",
      "Risk criteria",
      "Identification and analysis",
      "Treatment and accountabilities",
      "Monitoring and communication"
    ],
    "output": "Develop a decision-specific risk record. The worksheet is not the ISO standard.",
    "url": "https://www.iso.org/standard/31000"
  },
  {
    "id": "r-coso-enterprise-risk-management",
    "pillar": "risk",
    "name": "COSO enterprise risk management",
    "category": "Governance",
    "source": "COSO, Enterprise Risk Management: Integrating with Strategy and Performance (2017)",
    "question": "How does risk influence strategy and performance?",
    "fields": [
      "Governance and culture",
      "Strategy and objectives",
      "Performance and risk evaluation",
      "Review and change",
      "Information and reporting"
    ],
    "output": "Identify governance gaps and risk-informed performance decisions."
  },
  {
    "id": "r-coso-internal-control",
    "pillar": "risk",
    "name": "COSO internal control",
    "category": "Governance",
    "source": "COSO, Internal Control–Integrated Framework (2013)",
    "question": "Are controls designed and monitored to support objectives?",
    "fields": [
      "Control environment",
      "Risk assessment",
      "Control activities",
      "Information and communication",
      "Monitoring responsibilities"
    ],
    "output": "Document control design and evidence of operating effectiveness."
  },
  {
    "id": "r-iia-three-lines-model",
    "pillar": "risk",
    "name": "IIA Three Lines Model",
    "category": "Governance",
    "source": "Institute of Internal Auditors, Three Lines Model (2020)",
    "question": "Are risk ownership and independent assurance clearly separated?",
    "fields": [
      "Governing body oversight",
      "Operational ownership",
      "Specialist risk and compliance support",
      "Independent assurance",
      "Reporting and coordination"
    ],
    "output": "Clarify accountabilities and assurance gaps.",
    "url": "https://www.theiia.org/globalassets/documents/content/articles/gpi/2020/december/three-lines-model_english-final.pdf"
  },
  {
    "id": "r-risk-appetite-statement",
    "pillar": "risk",
    "name": "Risk appetite statement",
    "category": "Governance",
    "source": "Financial Stability Board, Principles for an Effective Risk Appetite Framework (2013)",
    "question": "What risks is the organisation willing to take to achieve objectives?",
    "fields": [
      "Strategic objectives",
      "Risk capacity",
      "Appetite measures and boundaries",
      "Tolerance and escalation",
      "Governance and review"
    ],
    "output": "Propose explicit thresholds for authorised decision-makers to approve."
  },
  {
    "id": "r-risk-taxonomy",
    "pillar": "risk",
    "name": "Risk taxonomy",
    "category": "Governance",
    "source": "Enterprise risk management practice",
    "question": "Are risks classified consistently across the enterprise?",
    "fields": [
      "Risk categories",
      "Definitions and scope",
      "Boundary cases",
      "Ownership and reporting",
      "Mapping to objectives"
    ],
    "output": "Create a consistent classification and identify overlaps."
  },
  {
    "id": "r-risk-register",
    "pillar": "risk",
    "name": "Risk register",
    "category": "Governance",
    "source": "ISO 31000 risk process; risk register practice",
    "question": "Which uncertainties require management action?",
    "fields": [
      "Risk event and cause",
      "Impact on objectives",
      "Likelihood and impact evidence",
      "Existing controls",
      "Owner and treatment"
    ],
    "output": "Create an auditable risk record with proposed action."
  },
  {
    "id": "r-risk-control-self-assessment-rcsa",
    "pillar": "risk",
    "name": "Risk-control self-assessment (RCSA)",
    "category": "Governance",
    "source": "Operational risk management practice",
    "question": "How effective are process-level controls?",
    "fields": [
      "Process scope",
      "Risk event",
      "Control design",
      "Operating evidence",
      "Residual exposure and actions"
    ],
    "output": "Record assessed exposure and evidence gaps; do not infer assurance from self-assessment alone."
  },
  {
    "id": "r-key-risk-indicators-kri",
    "pillar": "risk",
    "name": "Key risk indicators (KRI)",
    "category": "Governance",
    "source": "Enterprise risk monitoring practice",
    "question": "What leading indicators can reveal changing exposure?",
    "fields": [
      "Risk and causal driver",
      "Indicator definition",
      "Baseline and data source",
      "Threshold and escalation",
      "Owner and frequency"
    ],
    "output": "Specify a monitored indicator with response rules."
  },
  {
    "id": "r-key-control-indicators-kci",
    "pillar": "risk",
    "name": "Key control indicators (KCI)",
    "category": "Governance",
    "source": "Control assurance practice",
    "question": "How can control performance degradation be detected?",
    "fields": [
      "Control objective",
      "Indicator definition",
      "Data quality and frequency",
      "Threshold",
      "Escalation and owner"
    ],
    "output": "Define monitoring linked to the control's actual purpose."
  },
  {
    "id": "r-risk-assurance-mapping",
    "pillar": "risk",
    "name": "Risk assurance mapping",
    "category": "Governance",
    "source": "IIA assurance coordination practice",
    "question": "Where do oversight and assurance leave gaps?",
    "fields": [
      "Material risks",
      "Controls and owners",
      "Assurance providers",
      "Evidence frequency",
      "Gaps and overlap"
    ],
    "output": "Create an assurance coverage map for prioritisation."
  },
  {
    "id": "r-risk-culture-assessment",
    "pillar": "risk",
    "name": "Risk culture assessment",
    "category": "Governance",
    "source": "Financial Stability Board, Guidance on Supervisory Interaction with Financial Institutions on Risk Culture (2014)",
    "question": "How do behaviours affect risk decisions?",
    "fields": [
      "Tone and accountability",
      "Incentives",
      "Challenge and escalation",
      "Behavioural evidence",
      "Corrective actions"
    ],
    "output": "Identify observable culture issues and actions without inferring hidden attitudes."
  },
  {
    "id": "r-risk-matrix",
    "pillar": "risk",
    "name": "Risk matrix",
    "category": "Assessment",
    "source": "IEC 31010:2019, risk assessment techniques",
    "question": "How should ordinal exposures be compared?",
    "fields": [
      "Impact definition and anchors",
      "Likelihood definition and anchors",
      "Assessment evidence",
      "Uncertainty and limitations"
    ],
    "output": "Compare scores using documented scales; ordinal products are not expected losses.",
    "url": "https://www.iso.org/standard/72140.html"
  },
  {
    "id": "r-risk-prioritisation-number-fmea",
    "pillar": "risk",
    "name": "Risk prioritisation number (FMEA)",
    "category": "Assessment",
    "source": "IEC 60812:2018, FMEA and FMECA",
    "question": "Which failure modes require attention?",
    "fields": [
      "Failure mode",
      "Severity rationale",
      "Occurrence rationale",
      "Detection controls",
      "Recommended action"
    ],
    "output": "Rank potential failure modes; do not treat RPN alone as safety acceptance."
  },
  {
    "id": "r-failure-modes-and-effects-analysis-fmea",
    "pillar": "risk",
    "name": "Failure modes and effects analysis (FMEA)",
    "category": "Assessment",
    "source": "IEC 60812:2018",
    "question": "How might an item or process fail and what follows?",
    "fields": [
      "Function and failure mode",
      "Effect",
      "Cause",
      "Current detection or prevention",
      "Proposed action"
    ],
    "output": "Identify possible failures and control improvement."
  },
  {
    "id": "r-failure-modes-effects-and-criticality-analysis-fmeca",
    "pillar": "risk",
    "name": "Failure modes, effects and criticality analysis (FMECA)",
    "category": "Assessment",
    "source": "IEC 60812:2018",
    "question": "Which potential failures have the greatest criticality?",
    "fields": [
      "System boundary",
      "Failure modes and effects",
      "Criticality evidence",
      "Dependency and assumptions",
      "Review actions"
    ],
    "output": "Prioritise criticality for specialist assessment."
  },
  {
    "id": "r-bow-tie-analysis",
    "pillar": "risk",
    "name": "Bow-tie analysis",
    "category": "Assessment",
    "source": "IEC 31010:2019, bow-tie technique",
    "question": "Which controls prevent or mitigate a top event?",
    "fields": [
      "Central event",
      "Threats and causes",
      "Preventive barriers",
      "Consequences",
      "Mitigating barriers and assurance"
    ],
    "output": "Map the exposure pathway and control ownership.",
    "url": "https://www.iso.org/standard/72140.html"
  },
  {
    "id": "r-fault-tree-analysis",
    "pillar": "risk",
    "name": "Fault tree analysis",
    "category": "Assessment",
    "source": "IEC 61025, fault tree analysis",
    "question": "Which combinations of failures could produce an undesired event?",
    "fields": [
      "Top event",
      "Basic events",
      "Logical dependencies",
      "Evidence and common causes",
      "Mitigations"
    ],
    "output": "Describe causal logic for expert validation; do not assume independence."
  },
  {
    "id": "r-event-tree-analysis",
    "pillar": "risk",
    "name": "Event tree analysis",
    "category": "Assessment",
    "source": "IEC 62502, event tree analysis",
    "question": "What consequences follow an initiating event?",
    "fields": [
      "Initiating event",
      "Success and failure branches",
      "Conditional evidence",
      "Outcome consequences",
      "Uncertainty"
    ],
    "output": "Map possible consequences and dependencies."
  },
  {
    "id": "r-hazard-identification-hazid",
    "pillar": "risk",
    "name": "Hazard identification (HAZID)",
    "category": "Assessment",
    "source": "Safety risk identification practice",
    "question": "Which hazards require specialist analysis?",
    "fields": [
      "Activity and system boundary",
      "Potential hazards",
      "Affected people or assets",
      "Existing safeguards",
      "Evidence and action owner"
    ],
    "output": "Record hazards for competent technical assessment."
  },
  {
    "id": "r-hazard-and-operability-study-hazop",
    "pillar": "risk",
    "name": "Hazard and operability study (HAZOP)",
    "category": "Assessment",
    "source": "IEC 61882, HAZOP studies",
    "question": "What deviations from intended operation merit review?",
    "fields": [
      "Intended operation",
      "Potential deviation",
      "Causes",
      "Consequences and existing safeguards",
      "Specialist follow-up"
    ],
    "output": "Record review questions; formal studies require qualified multidisciplinary teams."
  },
  {
    "id": "r-layers-of-protection-analysis-lopa",
    "pillar": "risk",
    "name": "Layers of protection analysis (LOPA)",
    "category": "Assessment",
    "source": "CCPS, Layer of Protection Analysis",
    "question": "Which independent protective layers require specialist verification?",
    "fields": [
      "Initiating event and consequence",
      "Claimed protection layers",
      "Independence evidence",
      "Reliability evidence",
      "Further assessment"
    ],
    "output": "Record assumptions and request specialist validation, not a safety determination."
  },
  {
    "id": "r-swiss-cheese-model",
    "pillar": "risk",
    "name": "Swiss cheese model",
    "category": "Assessment",
    "source": "Reason, Human Error (1990); organisational accident model",
    "question": "How can multiple defence failures combine?",
    "fields": [
      "Hazard and outcome",
      "Defensive layers",
      "Latent conditions",
      "Active failures",
      "Assurance and improvements"
    ],
    "output": "Identify system-level defences and avoid individual blame without evidence."
  },
  {
    "id": "r-system-theoretic-process-analysis-stpa",
    "pillar": "risk",
    "name": "System-theoretic process analysis (STPA)",
    "category": "Assessment",
    "source": "Leveson, Engineering a Safer World (2011)",
    "question": "How can inadequate system control create hazards?",
    "fields": [
      "System losses and hazards",
      "Control structure",
      "Unsafe control conditions",
      "Causal scenarios",
      "Safety constraints for expert validation"
    ],
    "output": "Document control-system hypotheses for qualified review."
  },
  {
    "id": "r-functional-resonance-analysis-fram",
    "pillar": "risk",
    "name": "Functional resonance analysis (FRAM)",
    "category": "Assessment",
    "source": "Hollnagel, FRAM (2012)",
    "question": "How might variability across functions combine?",
    "fields": [
      "Functions and inputs",
      "Outputs and dependencies",
      "Normal performance variability",
      "Potential coupling",
      "Monitoring and adjustments"
    ],
    "output": "Map interactions and conditions that require further examination."
  },
  {
    "id": "r-alarp-assessment",
    "pillar": "risk",
    "name": "ALARP assessment",
    "category": "Assessment",
    "source": "UK HSE, ALARP guidance",
    "question": "What evidence supports consideration of further risk reduction?",
    "fields": [
      "Hazard and consequence",
      "Current measures",
      "Alternative measures",
      "Evidence of practicability",
      "Competent independent review"
    ],
    "output": "Record questions for the dutyholder; this is not a legal or engineering determination."
  },
  {
    "id": "r-haccp-hazard-analysis",
    "pillar": "risk",
    "name": "HACCP hazard analysis",
    "category": "Assessment",
    "source": "Codex Alimentarius, General Principles of Food Hygiene",
    "question": "What food-safety hazards need controlled processes?",
    "fields": [
      "Product and process scope",
      "Hazards and controls",
      "Monitoring evidence",
      "Corrective action arrangements",
      "Verification by qualified specialists"
    ],
    "output": "Record assessment evidence; use applicable food safety standards and competent experts."
  },
  {
    "id": "r-risk-scenario-analysis",
    "pillar": "risk",
    "name": "Risk scenario analysis",
    "category": "Quantitative",
    "source": "IEC 31010:2019 and scenario analysis practice",
    "question": "How would materially different conditions affect objectives?",
    "fields": [
      "Scenario definition",
      "Drivers and assumptions",
      "Consequences",
      "Evidence and controls",
      "Response triggers"
    ],
    "output": "Assess exposure across coherent scenarios without claiming forecast accuracy.",
    "url": "https://www.iso.org/standard/72140.html"
  },
  {
    "id": "r-sensitivity-analysis",
    "pillar": "risk",
    "name": "Sensitivity analysis",
    "category": "Quantitative",
    "source": "Decision analysis and financial risk practice",
    "question": "Which uncertain variable changes the outcome most?",
    "fields": [
      "Baseline model",
      "Variables and plausible ranges",
      "Dependencies",
      "Output under changes",
      "Decision threshold"
    ],
    "output": "Rank sensitivity while identifying nonlinear interactions."
  },
  {
    "id": "r-expected-loss",
    "pillar": "risk",
    "name": "Expected loss",
    "category": "Quantitative",
    "source": "Probability-weighted loss tradition",
    "question": "What is the expected loss under a stated probability and consequence?",
    "fields": [
      "Event boundary",
      "Probability evidence",
      "Loss severity estimate",
      "Dependencies and time horizon"
    ],
    "output": "Estimate mean loss; a mean does not describe tail risk."
  },
  {
    "id": "r-expected-monetary-value",
    "pillar": "risk",
    "name": "Expected monetary value",
    "category": "Quantitative",
    "source": "Decision analysis tradition",
    "question": "Which outcomes influence a probability-weighted decision?",
    "fields": [
      "Outcome definition",
      "Probabilities and evidence",
      "Monetary consequences",
      "Risk tolerance and tails"
    ],
    "output": "Compare weighted outcomes without assuming decision-maker risk neutrality."
  },
  {
    "id": "r-bayesian-updating",
    "pillar": "risk",
    "name": "Bayesian updating",
    "category": "Quantitative",
    "source": "Bayesian probability and diagnostic inference",
    "question": "How does new evidence alter an estimated event probability?",
    "fields": [
      "Prior estimate",
      "Evidence definition",
      "Likelihood under event and non-event",
      "Calibration assumptions"
    ],
    "output": "Update an explicitly stated probability using conditional evidence."
  },
  {
    "id": "r-monte-carlo-simulation",
    "pillar": "risk",
    "name": "Monte Carlo simulation",
    "category": "Quantitative",
    "source": "Stochastic simulation tradition",
    "question": "What distribution of outcomes follows uncertain inputs?",
    "fields": [
      "Model and output",
      "Input distributions",
      "Dependence assumptions",
      "Simulation design and validation",
      "Tail interpretation"
    ],
    "output": "Use the simulation laboratory after documenting distribution assumptions."
  },
  {
    "id": "r-value-at-risk-var",
    "pillar": "risk",
    "name": "Value at Risk (VaR)",
    "category": "Quantitative",
    "source": "Jorion, Value at Risk; market risk practice",
    "question": "What loss quantile is implied by the chosen model?",
    "fields": [
      "Portfolio and horizon",
      "Confidence level",
      "Return distribution",
      "Estimation method",
      "Backtesting and limitations"
    ],
    "output": "Estimate a loss quantile; VaR is not a worst-case loss."
  },
  {
    "id": "r-expected-shortfall",
    "pillar": "risk",
    "name": "Expected shortfall",
    "category": "Quantitative",
    "source": "Artzner et al., coherent risk measures (1999); Basel market risk",
    "question": "What average loss occurs beyond a specified quantile?",
    "fields": [
      "Portfolio and horizon",
      "Confidence level",
      "Tail observations or distribution",
      "Estimation and validation"
    ],
    "output": "Describe tail severity and model sensitivity."
  },
  {
    "id": "r-stress-testing",
    "pillar": "risk",
    "name": "Stress testing",
    "category": "Quantitative",
    "source": "BCBS stress testing principles; general risk practice",
    "question": "How would a severe but plausible shock affect resilience?",
    "fields": [
      "Stress scenario",
      "Transmission channels",
      "Impact estimates",
      "Liquidity or operational constraints",
      "Management responses"
    ],
    "output": "Assess exposure and compare it with stated capacity."
  },
  {
    "id": "r-reverse-stress-testing",
    "pillar": "risk",
    "name": "Reverse stress testing",
    "category": "Quantitative",
    "source": "Financial risk and resilience practice",
    "question": "What circumstances make the current plan unviable?",
    "fields": [
      "Failure criterion",
      "Vulnerable assumptions",
      "Compound shock pathways",
      "Leading indicators",
      "Preventive response"
    ],
    "output": "Identify plausible paths to failure and indicators, not predictions."
  },
  {
    "id": "r-risk-adjusted-performance",
    "pillar": "risk",
    "name": "Risk-adjusted performance",
    "category": "Quantitative",
    "source": "Risk-adjusted return practice",
    "question": "Is performance sufficient given uncertainty and capital at risk?",
    "fields": [
      "Return measure",
      "Risk or capital measure",
      "Comparability period",
      "Assumptions and limitations"
    ],
    "output": "Compare risk-adjusted outcomes with documented definitions."
  },
  {
    "id": "r-correlation-and-concentration-analysis",
    "pillar": "risk",
    "name": "Correlation and concentration analysis",
    "category": "Quantitative",
    "source": "Portfolio and concentration risk practice",
    "question": "Which exposures could move together or dominate losses?",
    "fields": [
      "Exposure segments",
      "Historical dependence evidence",
      "Common risk drivers",
      "Concentration and limits",
      "Stress dependence"
    ],
    "output": "Identify concentrations and test changing correlations."
  },
  {
    "id": "r-operational-resilience-mapping",
    "pillar": "risk",
    "name": "Operational resilience mapping",
    "category": "Resilience",
    "source": "Operational resilience practice",
    "question": "Which critical services depend on vulnerable resources?",
    "fields": [
      "Critical services",
      "Impact tolerance",
      "People, processes and technology",
      "Third-party dependencies",
      "Testing and response"
    ],
    "output": "Map dependencies and identify tests; applicable regulatory requirements vary."
  },
  {
    "id": "r-business-impact-analysis-bia",
    "pillar": "risk",
    "name": "Business impact analysis (BIA)",
    "category": "Resilience",
    "source": "ISO 22301, business continuity management",
    "question": "What is the impact of disruption over time?",
    "fields": [
      "Critical activities",
      "Time-dependent impact",
      "Dependencies and resources",
      "Recovery priorities",
      "Evidence and approval"
    ],
    "output": "Establish recovery priorities for continuity planning."
  },
  {
    "id": "r-business-continuity-management",
    "pillar": "risk",
    "name": "Business continuity management",
    "category": "Resilience",
    "source": "ISO 22301:2019",
    "question": "How should the organisation prepare and recover from disruption?",
    "fields": [
      "Scope and critical activities",
      "Continuity strategies",
      "Response roles and communications",
      "Exercises",
      "Review and improvements"
    ],
    "output": "Identify arrangements to verify with an approved continuity plan."
  },
  {
    "id": "r-recovery-time-and-point-objectives",
    "pillar": "risk",
    "name": "Recovery time and point objectives",
    "category": "Resilience",
    "source": "Business continuity and disaster recovery practice",
    "question": "How quickly must services and data be restored?",
    "fields": [
      "Service scope",
      "Maximum tolerable interruption",
      "Recovery time target",
      "Data loss tolerance",
      "Capability test"
    ],
    "output": "Compare recovery targets with tested capability and escalation."
  },
  {
    "id": "r-crisis-management-framework",
    "pillar": "risk",
    "name": "Crisis management framework",
    "category": "Resilience",
    "source": "ISO 22361, crisis management guidelines",
    "question": "How should exceptional events be governed?",
    "fields": [
      "Escalation triggers",
      "Decision authority",
      "Communication responsibilities",
      "Stakeholder needs",
      "Recovery and learning"
    ],
    "output": "Define response coordination and exercise arrangements."
  },
  {
    "id": "r-third-party-risk-management",
    "pillar": "risk",
    "name": "Third-party risk management",
    "category": "Resilience",
    "source": "Third-party risk and supply-chain governance practice",
    "question": "Which suppliers create material dependencies?",
    "fields": [
      "Service and criticality",
      "Due diligence evidence",
      "Contract and control obligations",
      "Concentration and exit",
      "Ongoing monitoring"
    ],
    "output": "Prioritise supplier oversight and contingency plans."
  },
  {
    "id": "r-supply-chain-risk-mapping",
    "pillar": "risk",
    "name": "Supply-chain risk mapping",
    "category": "Resilience",
    "source": "ISO 28000 and supply-chain risk practice",
    "question": "Where can disruption propagate through the supply network?",
    "fields": [
      "Suppliers and critical inputs",
      "Tier dependencies and routes",
      "Disruption scenarios",
      "Alternative capacity",
      "Early warning and response"
    ],
    "output": "Identify vulnerabilities and credible alternatives."
  },
  {
    "id": "r-project-risk-breakdown-structure",
    "pillar": "risk",
    "name": "Project risk breakdown structure",
    "category": "Resilience",
    "source": "PMI project risk management tradition",
    "question": "Which uncertainty categories affect project objectives?",
    "fields": [
      "Work and scope assumptions",
      "Schedule and resources",
      "Commercial and technical risks",
      "Stakeholder and external risks",
      "Owner and response"
    ],
    "output": "Connect risk categories with project actions."
  },
  {
    "id": "r-project-risk-response-planning",
    "pillar": "risk",
    "name": "Project risk response planning",
    "category": "Resilience",
    "source": "PMI; PRINCE2 risk management tradition",
    "question": "What actions should be taken on prioritised project risk?",
    "fields": [
      "Risk and effect",
      "Avoidance or prevention options",
      "Transfer or sharing",
      "Reduction or acceptance",
      "Owner and review"
    ],
    "output": "Record a costed response and residual exposure."
  },
  {
    "id": "r-nist-cybersecurity-framework-2-0",
    "pillar": "risk",
    "name": "NIST Cybersecurity Framework 2.0",
    "category": "Digital and cyber",
    "source": "NIST CSF 2.0 (2024)",
    "question": "Where does cyber risk governance or capability need attention?",
    "fields": [
      "Govern",
      "Identify",
      "Protect",
      "Detect",
      "Respond",
      "Recover"
    ],
    "output": "Identify current and desired outcomes; use official guidance for implementation.",
    "url": "https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20"
  },
  {
    "id": "r-nist-risk-management-framework",
    "pillar": "risk",
    "name": "NIST Risk Management Framework",
    "category": "Digital and cyber",
    "source": "NIST SP 800-37, RMF",
    "question": "How is information-system risk governed through its lifecycle?",
    "fields": [
      "System scope and categorisation",
      "Control selection",
      "Implementation and assessment evidence",
      "Authorisation responsibilities",
      "Continuous monitoring"
    ],
    "output": "Record decisions and evidence gaps; not an authorisation.",
    "url": "https://csrc.nist.gov/pubs/sp/800/37/r2/final"
  },
  {
    "id": "r-iso-iec-27001",
    "pillar": "risk",
    "name": "ISO/IEC 27001",
    "category": "Digital and cyber",
    "source": "ISO/IEC 27001:2022, information security management systems",
    "question": "How is information security risk governed?",
    "fields": [
      "Scope and interested parties",
      "Security objectives and risk treatment",
      "Control implementation evidence",
      "Performance and audit evidence",
      "Improvement actions"
    ],
    "output": "Identify management-system evidence gaps without claiming certification."
  },
  {
    "id": "r-fair-information-risk",
    "pillar": "risk",
    "name": "FAIR information risk",
    "category": "Digital and cyber",
    "source": "The Open Group, Open FAIR risk taxonomy and analysis",
    "question": "What drives estimated frequency and magnitude of information loss?",
    "fields": [
      "Loss event scenario",
      "Frequency assumptions",
      "Magnitude assumptions",
      "Uncertainty and data quality",
      "Treatment choices"
    ],
    "output": "Document quantitative assumptions; consult official methodology for formal FAIR analysis."
  },
  {
    "id": "r-stride-threat-modelling",
    "pillar": "risk",
    "name": "STRIDE threat modelling",
    "category": "Digital and cyber",
    "source": "Microsoft threat modelling tradition",
    "question": "Which categories of misuse merit design review?",
    "fields": [
      "System boundary and assets",
      "Identity and integrity concerns",
      "Accountability and confidentiality concerns",
      "Availability and privilege concerns",
      "Defensive controls and verification"
    ],
    "output": "Create a defensive threat inventory; no exploit instructions."
  },
  {
    "id": "r-octave-risk-assessment",
    "pillar": "risk",
    "name": "OCTAVE risk assessment",
    "category": "Digital and cyber",
    "source": "CERT/SEI, OCTAVE methods",
    "question": "Which information assets and organisational practices create exposure?",
    "fields": [
      "Critical assets",
      "Organisational practices",
      "Threat scenarios",
      "Weaknesses and impact",
      "Mitigation and owner"
    ],
    "output": "Identify information-risk priorities for review."
  },
  {
    "id": "r-cvss-vulnerability-assessment",
    "pillar": "risk",
    "name": "CVSS vulnerability assessment",
    "category": "Digital and cyber",
    "source": "FIRST, Common Vulnerability Scoring System",
    "question": "How should known vulnerability severity be interpreted in context?",
    "fields": [
      "Published vulnerability and CVSS vector",
      "Affected assets and exposure",
      "Existing mitigations",
      "Business impact",
      "Remediation priority"
    ],
    "output": "Combine published severity with contextual risk; do not treat CVSS as enterprise risk.",
    "url": "https://www.first.org/cvss/specification-document"
  },
  {
    "id": "r-mitre-att-ck-defensive-mapping",
    "pillar": "risk",
    "name": "MITRE ATT&CK defensive mapping",
    "category": "Digital and cyber",
    "source": "MITRE ATT&CK knowledge base",
    "question": "Which documented threat behaviours need detection coverage?",
    "fields": [
      "Defensive scope",
      "Relevant published behaviour categories",
      "Existing detection evidence",
      "Control coverage gaps",
      "Monitoring improvements"
    ],
    "output": "Map defensive coverage and improvement priorities."
  },
  {
    "id": "r-cobit-governance",
    "pillar": "risk",
    "name": "COBIT governance",
    "category": "Digital and cyber",
    "source": "ISACA, COBIT 2019",
    "question": "Are information and technology governance aligned with enterprise objectives?",
    "fields": [
      "Stakeholder needs",
      "Governance objectives",
      "Management practices",
      "Performance evidence",
      "Accountability and improvement"
    ],
    "output": "Identify governance priorities; formal assessment requires the official framework."
  },
  {
    "id": "r-basel-supervisory-risk-framework",
    "pillar": "risk",
    "name": "Basel supervisory risk framework",
    "category": "Financial and systemic",
    "source": "BCBS, Basel Framework",
    "question": "Which prudential risk categories need specialist assessment?",
    "fields": [
      "Credit risk",
      "Market risk",
      "Operational risk",
      "Capital and liquidity evidence",
      "Governance and supervisory scope"
    ],
    "output": "Identify applicable review questions; no regulatory compliance conclusion."
  },
  {
    "id": "r-credit-risk-assessment",
    "pillar": "risk",
    "name": "Credit risk assessment",
    "category": "Financial and systemic",
    "source": "Credit risk management practice",
    "question": "Which factors influence a counterparty's repayment capacity?",
    "fields": [
      "Counterparty and exposure",
      "Cash-flow and financial evidence",
      "Security and covenant terms",
      "Probability and loss assumptions",
      "Monitoring triggers"
    ],
    "output": "Document credit assessment evidence for qualified approval."
  },
  {
    "id": "r-counterparty-concentration-risk",
    "pillar": "risk",
    "name": "Counterparty concentration risk",
    "category": "Financial and systemic",
    "source": "BCBS large exposures framework; counterparty risk practice",
    "question": "Where do related counterparties concentrate exposure?",
    "fields": [
      "Counterparties and group relationships",
      "Exposure measures",
      "Collateral and netting assumptions",
      "Concentration",
      "Stress and actions"
    ],
    "output": "Identify concentrations for specialist review; not a regulatory exposure calculation."
  },
  {
    "id": "r-liquidity-risk-assessment",
    "pillar": "risk",
    "name": "Liquidity risk assessment",
    "category": "Financial and systemic",
    "source": "BCBS liquidity risk principles",
    "question": "Could obligations exceed available liquidity under stress?",
    "fields": [
      "Cash-flow timing",
      "Funding sources",
      "Liquid resources",
      "Stress assumptions",
      "Contingency funding"
    ],
    "output": "Evaluate gaps subject to verified inputs and governing requirements."
  },
  {
    "id": "r-country-and-geopolitical-risk",
    "pillar": "risk",
    "name": "Country and geopolitical risk",
    "category": "External and climate",
    "source": "Political risk and country-risk practice",
    "question": "How could country-specific conditions alter outcomes?",
    "fields": [
      "Political conditions",
      "Institutional and regulatory evidence",
      "Currency and transfer exposure",
      "Conflict or disruption scenarios",
      "Mitigation and signposts"
    ],
    "output": "Record sourced risk scenarios without assigning unsupported country ratings."
  },
  {
    "id": "r-economic-risk-assessment",
    "pillar": "risk",
    "name": "Economic risk assessment",
    "category": "External and climate",
    "source": "Macroeconomic risk practice",
    "question": "Which economic conditions change the plan's exposure?",
    "fields": [
      "Demand and growth",
      "Inflation and costs",
      "Interest and exchange rates",
      "Policy and financial stability",
      "Sensitivity and responses"
    ],
    "output": "Connect observed signals to scenario assumptions."
  },
  {
    "id": "r-climate-physical-risk",
    "pillar": "risk",
    "name": "Climate physical risk",
    "category": "External and climate",
    "source": "IFRS S2 climate-related disclosures; TCFD legacy recommendations",
    "question": "Which physical climate hazards affect assets and operations?",
    "fields": [
      "Assets and locations",
      "Acute and chronic hazards",
      "Exposure and vulnerability",
      "Time horizon and scenario",
      "Adaptation evidence"
    ],
    "output": "Document exposure hypotheses and need for location-specific assessment.",
    "url": "https://www.ifrs.org/sustainability/knowledge-hub/making-the-transition-from-tcfd-to-issb/"
  },
  {
    "id": "r-climate-transition-risk",
    "pillar": "risk",
    "name": "Climate transition risk",
    "category": "External and climate",
    "source": "IFRS S2; TCFD legacy recommendations",
    "question": "How could transition pathways alter cost and demand?",
    "fields": [
      "Policy and market transitions",
      "Technology shifts",
      "Value-chain dependencies",
      "Asset and revenue sensitivity",
      "Adaptation choices"
    ],
    "output": "Record transition assumptions and evidence; use applicable disclosure requirements.",
    "url": "https://www.ifrs.org/sustainability/knowledge-hub/making-the-transition-from-tcfd-to-issb/"
  },
  {
    "id": "r-double-materiality-assessment",
    "pillar": "risk",
    "name": "Double materiality assessment",
    "category": "External and climate",
    "source": "ESRS materiality concepts",
    "question": "Which sustainability impacts and financial effects warrant assessment?",
    "fields": [
      "Impacts on people and environment",
      "Financial risks and opportunities",
      "Value-chain boundary",
      "Evidence and stakeholder perspectives",
      "Materiality judgement"
    ],
    "output": "Record assessment questions without determining legal reporting applicability."
  },
  {
    "id": "f-three-statement-model",
    "pillar": "finance",
    "name": "Three-statement model",
    "category": "Financial statements",
    "source": "Financial modelling practice; integrated income statement, balance sheet and cash flow",
    "question": "Do profit, financial position and cash tell one consistent story?",
    "fields": [
      "Revenue and cost drivers",
      "Working capital assumptions",
      "Capital expenditure and depreciation",
      "Debt, interest and tax",
      "Balance sheet check and cash reconciliation"
    ],
    "output": "A forecast where the balance sheet balances and closing cash agrees with the cash flow statement in every period.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-common-size-analysis",
    "pillar": "finance",
    "name": "Common-size analysis",
    "category": "Financial statements",
    "source": "Financial statement analysis tradition (vertical analysis)",
    "question": "How is each statement made up relative to its base?",
    "fields": [
      "Statement and period",
      "Base line (revenue or total assets)",
      "Lines as a percentage of the base",
      "Comparison periods or peers"
    ],
    "output": "Identify shifts in cost structure or asset mix that absolute amounts hide.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-trend-analysis",
    "pillar": "finance",
    "name": "Trend analysis",
    "category": "Financial statements",
    "source": "Financial statement analysis tradition (horizontal analysis)",
    "question": "How have key lines moved over time?",
    "fields": [
      "Lines analysed",
      "Base period",
      "Period-on-period and compound growth",
      "Explanations for breaks in trend"
    ],
    "output": "Separate sustained trends from one-off movements before they are carried into a forecast.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-gross-profit-margin",
    "pillar": "finance",
    "name": "Gross profit margin",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How much revenue remains after cost of sales?",
    "fields": [
      "Revenue",
      "Cost of sales",
      "Cost classification",
      "Period and product mix"
    ],
    "output": "Compute gross margin and explain mix or cost effects."
  },
  {
    "id": "f-ebitda-margin",
    "pillar": "finance",
    "name": "EBITDA margin",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How large is EBITDA relative to revenue?",
    "fields": [
      "EBITDA definition",
      "Revenue",
      "Non-recurring adjustments",
      "Period and peer comparability"
    ],
    "output": "Calculate a stated margin; EBITDA is not cash flow."
  },
  {
    "id": "f-operating-profit-margin",
    "pillar": "finance",
    "name": "Operating profit margin",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How much revenue is retained as operating profit?",
    "fields": [
      "Operating profit",
      "Revenue",
      "Operating expense adjustments",
      "Period and business mix"
    ],
    "output": "Compute operating margin under consistent definitions."
  },
  {
    "id": "f-net-profit-margin",
    "pillar": "finance",
    "name": "Net profit margin",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How much revenue becomes net profit?",
    "fields": [
      "Net profit",
      "Revenue",
      "Tax and financing impacts",
      "Accounting and period"
    ],
    "output": "Calculate net margin and isolate unusual items."
  },
  {
    "id": "f-asset-turnover",
    "pillar": "finance",
    "name": "Asset turnover",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How efficiently are assets used to generate sales?",
    "fields": [
      "Revenue",
      "Average total assets",
      "Asset valuation basis",
      "Capacity utilisation context"
    ],
    "output": "Compute turnover and compare businesses with similar asset intensity."
  },
  {
    "id": "f-current-ratio",
    "pillar": "finance",
    "name": "Current ratio",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "Can current assets cover current liabilities on an accounting basis?",
    "fields": [
      "Current assets",
      "Current liabilities",
      "Asset quality",
      "Timing of obligations"
    ],
    "output": "Calculate the current ratio; it is not a cash-flow forecast."
  },
  {
    "id": "f-quick-ratio",
    "pillar": "finance",
    "name": "Quick ratio",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How much near-liquid asset value is available against current liabilities?",
    "fields": [
      "Cash and equivalents",
      "Marketable securities",
      "Receivables",
      "Current liabilities"
    ],
    "output": "Calculate the acid-test ratio using defined near-liquid components."
  },
  {
    "id": "f-cash-ratio",
    "pillar": "finance",
    "name": "Cash ratio",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "What immediate liquid resources cover current liabilities?",
    "fields": [
      "Cash and equivalents",
      "Eligible short-term investments",
      "Current liabilities",
      "Restrictions on cash"
    ],
    "output": "Calculate narrowly defined liquidity coverage."
  },
  {
    "id": "f-interest-coverage-ratio",
    "pillar": "finance",
    "name": "Interest coverage ratio",
    "category": "Ratio analysis",
    "source": "Financial statement analysis tradition",
    "question": "How much operating income covers interest expense?",
    "fields": [
      "EBIT or selected numerator",
      "Interest expense",
      "Reporting period",
      "Adjustments and volatility"
    ],
    "output": "Calculate interest coverage with stated numerator."
  },
  {
    "id": "f-capital-rationing",
    "pillar": "finance",
    "name": "Capital rationing",
    "category": "Capital budgeting",
    "source": "Weingartner, Mathematical Programming and the Analysis of Capital Budgeting Problems (1963); capital budgeting practice",
    "question": "Which combination of projects creates most value within a capital limit?",
    "fields": [
      "Capital available and period",
      "Candidate projects with outlay and NPV",
      "Divisibility and dependencies",
      "Selection rule and result"
    ],
    "output": "Choose the combination with the highest total NPV within the limit, and state where ranking by profitability index differs.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-cost-benefit-analysis",
    "pillar": "finance",
    "name": "Cost-benefit analysis",
    "category": "Capital budgeting",
    "source": "HM Treasury, Green Book appraisal guidance; CBA tradition",
    "question": "Do benefits justify costs under the stated appraisal boundary?",
    "fields": [
      "Alternatives and counterfactual",
      "Monetised benefit flows",
      "Monetised cost flows",
      "Discounting and distribution",
      "Non-monetised impacts"
    ],
    "output": "Compare net present benefit and explain exclusions and uncertainties.",
    "url": "https://www.gov.uk/government/publications/the-green-book--2"
  },
  {
    "id": "f-cost-effectiveness-analysis",
    "pillar": "finance",
    "name": "Cost-effectiveness analysis",
    "category": "Capital budgeting",
    "source": "Economic evaluation practice",
    "question": "Which option achieves a defined outcome at least cost?",
    "fields": [
      "Common outcome unit",
      "Alternatives",
      "Incremental costs",
      "Outcome evidence",
      "Constraints and uncertainty"
    ],
    "output": "Compare cost per outcome unit only where outcomes are comparable."
  },
  {
    "id": "f-total-cost-of-ownership-tco",
    "pillar": "finance",
    "name": "Total cost of ownership (TCO)",
    "category": "Capital budgeting",
    "source": "Life-cycle costing and procurement practice",
    "question": "Which option has the lowest full life-cycle cost?",
    "fields": [
      "Acquisition costs",
      "Operating and support costs",
      "Transition and disposal costs",
      "Lifecycle and discount basis",
      "Residual value"
    ],
    "output": "Compare complete cost streams under consistent scope."
  },
  {
    "id": "f-net-present-value-npv",
    "pillar": "finance",
    "name": "Net present value (NPV)",
    "category": "Investment appraisal",
    "source": "Brealey, Myers and Allen, Principles of Corporate Finance",
    "question": "Does the investment create value at the stated discount rate?",
    "fields": [
      "Initial expenditure",
      "Incremental after-tax cash flows",
      "Discount rate and basis",
      "Timing and terminal assumptions"
    ],
    "output": "Evaluate discounted incremental cash flows; a positive result is conditional on inputs.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-internal-rate-of-return-irr",
    "pillar": "finance",
    "name": "Internal rate of return (IRR)",
    "category": "Investment appraisal",
    "source": "Capital budgeting tradition",
    "question": "What discount rate sets project NPV to zero?",
    "fields": [
      "Initial outlay",
      "Incremental cash flows",
      "Timing and sign changes",
      "Comparison hurdle and limitations"
    ],
    "output": "Calculate a return only when a meaningful root exists; compare alternatives using NPV too.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-modified-internal-rate-of-return-mirr",
    "pillar": "finance",
    "name": "Modified internal rate of return (MIRR)",
    "category": "Investment appraisal",
    "source": "Modified IRR capital budgeting method",
    "question": "What return results from stated financing and reinvestment rates?",
    "fields": [
      "Negative cash flows",
      "Positive cash flows",
      "Finance rate",
      "Reinvestment rate and horizon"
    ],
    "output": "Compare modified return under explicitly stated assumptions.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-simple-payback-period",
    "pillar": "finance",
    "name": "Simple payback period",
    "category": "Investment appraisal",
    "source": "Capital budgeting practice",
    "question": "How long until undiscounted incremental cash inflows recover the outlay?",
    "fields": [
      "Initial investment",
      "Annual cash flows",
      "Cash-flow timing",
      "Maximum acceptable recovery period"
    ],
    "output": "Calculate elapsed payback; it omits time value and subsequent cash flows.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-discounted-payback-period",
    "pillar": "finance",
    "name": "Discounted payback period",
    "category": "Investment appraisal",
    "source": "Discounted cash-flow appraisal practice",
    "question": "How long until discounted cash inflows recover the investment?",
    "fields": [
      "Initial investment",
      "Annual cash flows",
      "Discount rate",
      "Required recovery horizon"
    ],
    "output": "Calculate discounted recovery and note if no recovery occurs.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-profitability-index",
    "pillar": "finance",
    "name": "Profitability index",
    "category": "Investment appraisal",
    "source": "Capital budgeting practice",
    "question": "How much discounted benefit is generated per unit of initial investment?",
    "fields": [
      "Initial investment",
      "Future net cash flows",
      "Discount rate and timing",
      "Capital constraints"
    ],
    "output": "Compute present value of future net flows divided by initial outlay.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-accounting-rate-of-return-arr",
    "pillar": "finance",
    "name": "Accounting rate of return (ARR)",
    "category": "Investment appraisal",
    "source": "Management accounting practice",
    "question": "What average accounting profit is earned relative to investment?",
    "fields": [
      "Average annual accounting profit",
      "Investment base and definition",
      "Depreciation basis",
      "Target return"
    ],
    "output": "Calculate ARR using the explicitly selected investment base."
  },
  {
    "id": "f-real-options-analysis",
    "pillar": "finance",
    "name": "Real options analysis",
    "category": "Investment appraisal",
    "source": "Dixit and Pindyck, Investment under Uncertainty (1994)",
    "question": "What flexibility exists to defer, expand, abandon or change an investment?",
    "fields": [
      "Underlying project",
      "Decision rights and timing",
      "Uncertain drivers",
      "Exercise costs and benefits",
      "Evidence and constraints"
    ],
    "output": "Describe the flexibility and when it can be used, then value it in Investment appraisal with stated volatility and rate assumptions.",
    "studio": "/app/financial-studio/appraisal",
    "studioLabel": "Investment appraisal"
  },
  {
    "id": "f-free-cash-flow-to-firm-fcff",
    "pillar": "finance",
    "name": "Free cash flow to firm (FCFF)",
    "category": "Valuation",
    "source": "Damodaran, Investment Valuation",
    "question": "What cash flow is available to all capital providers?",
    "fields": [
      "Operating profit after tax",
      "Non-cash charges",
      "Capital expenditure",
      "Change in operating working capital"
    ],
    "output": "Calculate operating free cash flow on a consistent cash-flow definition.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-free-cash-flow-to-equity-fcfe",
    "pillar": "finance",
    "name": "Free cash flow to equity (FCFE)",
    "category": "Valuation",
    "source": "Damodaran, Investment Valuation",
    "question": "What cash flow remains for equity holders?",
    "fields": [
      "Net income",
      "Non-cash charges",
      "Capital expenditure",
      "Working-capital change",
      "Net borrowing"
    ],
    "output": "Calculate equity cash flow using consistent signs and financing assumptions."
  },
  {
    "id": "f-enterprise-dcf-valuation",
    "pillar": "finance",
    "name": "Enterprise DCF valuation",
    "category": "Valuation",
    "source": "Damodaran, Investment Valuation; corporate finance literature",
    "question": "What is the operating business worth under forecast cash flows?",
    "fields": [
      "Explicit forecast FCFF",
      "WACC and basis",
      "Terminal growth or exit multiple",
      "Cash, debt and other claims",
      "Sensitivity"
    ],
    "output": "Separate enterprise value from equity value and test assumptions.",
    "studio": "/app/financial-studio",
    "studioLabel": "Model cash flows"
  },
  {
    "id": "f-adjusted-present-value-apv",
    "pillar": "finance",
    "name": "Adjusted present value (APV)",
    "category": "Valuation",
    "source": "Myers, Interactions of Corporate Financing and Investment Decisions (1974)",
    "question": "What is value before and after financing effects?",
    "fields": [
      "Unlevered business or project value",
      "Tax effects of financing",
      "Other financing effects",
      "Timing and discounting"
    ],
    "output": "Separate operating value and financing side effects."
  },
  {
    "id": "f-dividend-discount-model-gordon-growth",
    "pillar": "finance",
    "name": "Dividend discount model (Gordon growth)",
    "category": "Valuation",
    "source": "Gordon and Shapiro (1956); Gordon growth model",
    "question": "What equity value follows a perpetuity of growing dividends?",
    "fields": [
      "Next period dividend",
      "Required equity return",
      "Sustainable growth rate",
      "Payout and stability assumptions"
    ],
    "output": "Compute a conditional valuation only when discount rate exceeds growth."
  },
  {
    "id": "f-comparable-company-analysis",
    "pillar": "finance",
    "name": "Comparable company analysis",
    "category": "Valuation",
    "source": "Market multiples valuation practice",
    "question": "How does valuation compare with economically similar businesses?",
    "fields": [
      "Peer-selection criteria",
      "Comparable metrics and periods",
      "Multiples and adjustments",
      "Subject company evidence",
      "Differences and dispersion"
    ],
    "output": "Produce a range rather than an unsupported target value."
  },
  {
    "id": "f-precedent-transaction-analysis",
    "pillar": "finance",
    "name": "Precedent transaction analysis",
    "category": "Valuation",
    "source": "Mergers and acquisitions valuation practice",
    "question": "What have comparable acquisition transactions implied?",
    "fields": [
      "Transaction comparability",
      "Deal date and consideration",
      "Financial metrics",
      "Control premium and synergies",
      "Adjustments and range"
    ],
    "output": "Distinguish historical transaction pricing from current standalone value."
  },
  {
    "id": "f-ev-ebitda-multiple",
    "pillar": "finance",
    "name": "EV/EBITDA multiple",
    "category": "Valuation",
    "source": "Enterprise value multiples practice",
    "question": "How does enterprise value compare with EBITDA?",
    "fields": [
      "Enterprise value definition",
      "EBITDA and period",
      "Accounting adjustments",
      "Peer and growth evidence"
    ],
    "output": "Calculate multiple; negative or near-zero EBITDA limits interpretation."
  },
  {
    "id": "f-ev-revenue-multiple",
    "pillar": "finance",
    "name": "EV/revenue multiple",
    "category": "Valuation",
    "source": "Enterprise value multiples practice",
    "question": "How does enterprise value compare with revenue?",
    "fields": [
      "Enterprise value",
      "Revenue and period",
      "Margin profile",
      "Comparable business characteristics"
    ],
    "output": "Calculate multiple and consider profitability differences."
  },
  {
    "id": "f-price-earnings-ratio-p-e",
    "pillar": "finance",
    "name": "Price/earnings ratio (P/E)",
    "category": "Valuation",
    "source": "Equity valuation multiples practice",
    "question": "How does the share price compare with earnings per share?",
    "fields": [
      "Share price or equity value",
      "Earnings per share or net income",
      "Period and accounting basis",
      "Growth and risk differences"
    ],
    "output": "Calculate P/E for positive comparable earnings."
  },
  {
    "id": "f-price-book-ratio-p-b",
    "pillar": "finance",
    "name": "Price/book ratio (P/B)",
    "category": "Valuation",
    "source": "Equity valuation multiples practice",
    "question": "How does market equity value compare with book equity?",
    "fields": [
      "Market equity value",
      "Book equity",
      "Asset valuation adjustments",
      "Profitability and industry context"
    ],
    "output": "Calculate P/B only on a meaningful positive book base."
  },
  {
    "id": "f-net-asset-value-nav",
    "pillar": "finance",
    "name": "Net asset value (NAV)",
    "category": "Valuation",
    "source": "Asset-based valuation practice",
    "question": "What is estimated net value of assets and liabilities?",
    "fields": [
      "Assets and valuation basis",
      "Liabilities and claims",
      "Contingencies",
      "Adjustments and dates"
    ],
    "output": "Compute adjusted net asset value and disclose valuation limitations."
  },
  {
    "id": "f-sum-of-the-parts-valuation",
    "pillar": "finance",
    "name": "Sum-of-the-parts valuation",
    "category": "Valuation",
    "source": "Conglomerate valuation practice",
    "question": "What value arises from separately valuing business units?",
    "fields": [
      "Business segments",
      "Valuation technique per segment",
      "Intercompany and central costs",
      "Net debt and adjustments"
    ],
    "output": "Aggregate segment values with consistent definitions."
  },
  {
    "id": "f-residual-income-valuation",
    "pillar": "finance",
    "name": "Residual income valuation",
    "category": "Valuation",
    "source": "Ohlson, Earnings, Book Values and Dividends in Equity Valuation (1995)",
    "question": "What value is generated above the required charge on book equity?",
    "fields": [
      "Opening book equity",
      "Earnings forecast",
      "Cost of equity",
      "Residual income persistence",
      "Accounting consistency"
    ],
    "output": "Evaluate residual earnings and book value assumptions."
  },
  {
    "id": "f-weighted-average-cost-of-capital-wacc",
    "pillar": "finance",
    "name": "Weighted average cost of capital (WACC)",
    "category": "Corporate finance",
    "source": "Corporate finance cost of capital literature",
    "question": "What weighted financing cost is consistent with the cash flows?",
    "fields": [
      "Market value of equity",
      "Market value of debt",
      "Cost of equity",
      "Pre-tax cost of debt",
      "Tax assumptions"
    ],
    "output": "Compute weighting using market-value financing and an explicit tax assumption."
  },
  {
    "id": "f-capital-asset-pricing-model-capm",
    "pillar": "finance",
    "name": "Capital asset pricing model (CAPM)",
    "category": "Corporate finance",
    "source": "Sharpe (1964); Lintner (1965)",
    "question": "What conditional equity return follows systematic risk assumptions?",
    "fields": [
      "Risk-free rate",
      "Beta",
      "Expected market risk premium",
      "Currency, horizon and estimation evidence"
    ],
    "output": "Estimate required return under model assumptions."
  },
  {
    "id": "f-beta-estimation",
    "pillar": "finance",
    "name": "Beta estimation",
    "category": "Corporate finance",
    "source": "CAPM and market model tradition",
    "question": "How sensitive are asset returns to benchmark returns?",
    "fields": [
      "Asset return history",
      "Benchmark return history",
      "Frequency and sample window",
      "Covariance and benchmark variance"
    ],
    "output": "Estimate historical beta with uncertainty and sample limitations."
  },
  {
    "id": "f-dividend-policy-analysis",
    "pillar": "finance",
    "name": "Dividend policy analysis",
    "category": "Corporate finance",
    "source": "Corporate payout policy literature",
    "question": "How should distributable resources be allocated?",
    "fields": [
      "Investment opportunities",
      "Cash requirements",
      "Shareholder and financing considerations",
      "Payout options and constraints"
    ],
    "output": "Compare retention, dividends and repurchases under verified constraints."
  },
  {
    "id": "f-activity-based-costing-abc",
    "pillar": "finance",
    "name": "Activity-based costing (ABC)",
    "category": "Cost management",
    "source": "Kaplan and Cooper, Cost and Effect (1998)",
    "question": "Which activities and cost drivers explain product or service costs?",
    "fields": [
      "Cost pools",
      "Activity drivers",
      "Driver volumes",
      "Cost objects and usage"
    ],
    "output": "Allocate costs using justified causal drivers."
  },
  {
    "id": "f-cost-volume-profit-analysis",
    "pillar": "finance",
    "name": "Cost-volume-profit analysis",
    "category": "Cost management",
    "source": "Cost-volume-profit analysis tradition; management accounting",
    "question": "What volume delivers the required profit and how much room is there above break-even?",
    "fields": [
      "Selling price and variable cost per unit",
      "Fixed costs for the period",
      "Target profit",
      "Expected volume and sales mix"
    ],
    "output": "Volume needed for the target profit, margin of safety and the effect of price or cost changes."
  },
  {
    "id": "f-contribution-margin",
    "pillar": "finance",
    "name": "Contribution margin",
    "category": "Cost management",
    "source": "Cost-volume-profit analysis tradition",
    "question": "What unit contribution remains after variable cost?",
    "fields": [
      "Unit selling price",
      "Unit variable cost",
      "Volume and mix",
      "Cost classification and constraints"
    ],
    "output": "Compute unit and percentage contribution."
  },
  {
    "id": "f-break-even-analysis",
    "pillar": "finance",
    "name": "Break-even analysis",
    "category": "Cost management",
    "source": "Cost-volume-profit analysis tradition",
    "question": "What sales volume covers fixed costs at the stated unit contribution?",
    "fields": [
      "Fixed costs",
      "Unit selling price",
      "Unit variable cost",
      "Relevant capacity range"
    ],
    "output": "Compute break-even units when contribution is positive."
  },
  {
    "id": "f-operating-leverage",
    "pillar": "finance",
    "name": "Operating leverage",
    "category": "Cost management",
    "source": "Cost-volume-profit analysis tradition",
    "question": "How sensitive is operating profit to sales at the current cost structure?",
    "fields": [
      "Sales revenue",
      "Variable costs",
      "Fixed operating costs",
      "Relevant operating range"
    ],
    "output": "Calculate degree of operating leverage at a defined sales point."
  },
  {
    "id": "f-cash-conversion-cycle",
    "pillar": "finance",
    "name": "Cash conversion cycle",
    "category": "Working capital",
    "source": "Working capital management tradition",
    "question": "How long is operating cash tied up?",
    "fields": [
      "Days inventory outstanding",
      "Days sales outstanding",
      "Days payable outstanding",
      "Seasonality and measurement period"
    ],
    "output": "Compute inventory days plus receivable days minus payable days."
  },
  {
    "id": "f-inventory-days-dio",
    "pillar": "finance",
    "name": "Inventory days (DIO)",
    "category": "Working capital",
    "source": "Working capital management tradition",
    "question": "How long is inventory held relative to cost of sales?",
    "fields": [
      "Average inventory",
      "Cost of sales",
      "Measurement days",
      "Stock mix and valuation"
    ],
    "output": "Estimate inventory days using representative averages."
  },
  {
    "id": "f-receivable-days-dso",
    "pillar": "finance",
    "name": "Receivable days (DSO)",
    "category": "Working capital",
    "source": "Working capital management tradition",
    "question": "How quickly are credit sales collected?",
    "fields": [
      "Average trade receivables",
      "Credit sales",
      "Measurement days",
      "Bad debt and seasonality"
    ],
    "output": "Estimate collection days using consistent credit sales."
  },
  {
    "id": "f-payable-days-dpo",
    "pillar": "finance",
    "name": "Payable days (DPO)",
    "category": "Working capital",
    "source": "Working capital management tradition",
    "question": "How long does the organisation take to pay suppliers?",
    "fields": [
      "Average trade payables",
      "Credit purchases or stated proxy",
      "Measurement days",
      "Payment terms"
    ],
    "output": "Estimate payment days and state the denominator used."
  },
  {
    "id": "f-operating-working-capital",
    "pillar": "finance",
    "name": "Operating working capital",
    "category": "Working capital",
    "source": "Working capital management tradition",
    "question": "What operating resources are tied up net of non-debt operating liabilities?",
    "fields": [
      "Operating receivables",
      "Inventory",
      "Other operating current assets",
      "Operating payables and accruals"
    ],
    "output": "Compute operating working capital under explicitly defined scope."
  },
  {
    "id": "f-economic-order-quantity-eoq",
    "pillar": "finance",
    "name": "Economic order quantity (EOQ)",
    "category": "Working capital",
    "source": "Harris, How Many Parts to Make at Once (1913)",
    "question": "What order size minimises the combined cost of ordering and holding stock?",
    "fields": [
      "Annual demand in units",
      "Cost per order",
      "Holding cost per unit per year",
      "Lead time, discounts and constraints"
    ],
    "output": "An order quantity and frequency, with the assumptions of steady demand and no quantity discounts stated."
  },
  {
    "id": "f-13-week-cash-flow-forecast",
    "pillar": "finance",
    "name": "13-week cash-flow forecast",
    "category": "Working capital",
    "source": "Treasury cash forecasting practice",
    "question": "Can expected cash flows meet near-term obligations?",
    "fields": [
      "Opening cash",
      "Weekly receipts",
      "Weekly disbursements",
      "Financing and contingencies",
      "Minimum cash needs"
    ],
    "output": "Create a weekly forecast and identify cash shortfalls with dated assumptions."
  },
  {
    "id": "f-rolling-forecast",
    "pillar": "finance",
    "name": "Rolling forecast",
    "category": "Forecasting",
    "source": "Management accounting and FP&A practice",
    "question": "How should the planning horizon be updated as evidence changes?",
    "fields": [
      "Forecast horizon",
      "Updated actuals and drivers",
      "Reforecast assumptions",
      "Scenario and resource effects",
      "Review cadence"
    ],
    "output": "Record revised expectations and decisions.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-financial-scenario-analysis",
    "pillar": "finance",
    "name": "Financial scenario analysis",
    "category": "Forecasting",
    "source": "Financial planning and risk practice",
    "question": "How do internally consistent alternative futures change financial outcomes?",
    "fields": [
      "Base case assumptions",
      "Downside assumptions",
      "Upside assumptions",
      "Cash and covenant impact",
      "Response options"
    ],
    "output": "Compare outcomes using consistent model definitions.",
    "studio": "/app/financial-studio/analysis",
    "studioLabel": "Sensitivity and value"
  },
  {
    "id": "f-financial-sensitivity-analysis",
    "pillar": "finance",
    "name": "Financial sensitivity analysis",
    "category": "Forecasting",
    "source": "Financial modelling practice",
    "question": "Which model assumptions exert greatest influence on value?",
    "fields": [
      "Baseline model",
      "Key variables and ranges",
      "Result under changes",
      "Dependencies and break points",
      "Management action"
    ],
    "output": "Identify influential assumptions and where results change direction.",
    "studio": "/app/financial-studio/analysis",
    "studioLabel": "Sensitivity and value"
  },
  {
    "id": "f-mean-variance-portfolio-analysis",
    "pillar": "finance",
    "name": "Mean-variance portfolio analysis",
    "category": "Portfolio analysis",
    "source": "Markowitz, Portfolio Selection (1952)",
    "question": "How do expected return and covariance influence allocation?",
    "fields": [
      "Asset universe",
      "Expected returns",
      "Variances and covariances",
      "Weight and exposure constraints"
    ],
    "output": "Compare portfolios under stated estimates; not investment advice."
  },
  {
    "id": "f-sharpe-ratio",
    "pillar": "finance",
    "name": "Sharpe ratio",
    "category": "Risk-adjusted returns",
    "source": "Sharpe, Mutual Fund Performance (1966)",
    "question": "What excess return is earned per unit of total return volatility?",
    "fields": [
      "Portfolio return",
      "Risk-free return",
      "Return standard deviation",
      "Horizon and data consistency"
    ],
    "output": "Calculate excess return per unit volatility from comparable periods."
  },
  {
    "id": "f-sortino-ratio",
    "pillar": "finance",
    "name": "Sortino ratio",
    "category": "Risk-adjusted returns",
    "source": "Sortino and Price, Performance Measurement in a Downside Risk Framework (1994)",
    "question": "What excess return is earned per unit of downside deviation?",
    "fields": [
      "Portfolio return",
      "Target or minimum acceptable return",
      "Downside deviation",
      "Horizon and methodology"
    ],
    "output": "Calculate conditional ratio using the specified downside measure."
  },
  {
    "id": "f-treynor-ratio",
    "pillar": "finance",
    "name": "Treynor ratio",
    "category": "Risk-adjusted returns",
    "source": "Treynor, How to Rate Management of Investment Funds (1965)",
    "question": "What excess return is earned per unit of systematic risk?",
    "fields": [
      "Portfolio return",
      "Risk-free return",
      "Portfolio beta",
      "Benchmark and period"
    ],
    "output": "Calculate excess return per unit beta where meaningful."
  },
  {
    "id": "f-altman-z-score-assessment",
    "pillar": "finance",
    "name": "Altman Z-score assessment",
    "category": "Financial distress",
    "source": "Altman, Financial Ratios, Discriminant Analysis and the Prediction of Corporate Bankruptcy (1968)",
    "question": "What does a specified distress model indicate about a comparable firm?",
    "fields": [
      "Applicable model version",
      "Financial ratio inputs",
      "Reporting date and industry",
      "Model calibration limitations"
    ],
    "output": "Record model selection and evidence; avoid a universal insolvency prediction."
  },
  {
    "id": "f-altman-z-prime-score-private-companies",
    "pillar": "finance",
    "name": "Altman Z′-score (private companies)",
    "category": "Financial distress",
    "source": "Altman, Corporate Financial Distress (1983); re-estimated Z-score for private firms",
    "question": "What does the private-company version of the Z-score indicate?",
    "fields": [
      "Working capital / total assets",
      "Retained earnings / total assets",
      "EBIT / total assets",
      "Book equity / total liabilities",
      "Sales / total assets"
    ],
    "output": "Report the score and its zone as a screen against the original sample, not a probability of default."
  },
  {
    "id": "f-altman-z-double-prime-score-non-manufacturers",
    "pillar": "finance",
    "name": "Altman Z″-score (non-manufacturers)",
    "category": "Financial distress",
    "source": "Altman, Corporate Financial Distress (1983); Altman, Hartzell and Peck (1995) for emerging markets",
    "question": "What does the four-ratio Z-score indicate for a non-manufacturing or service firm?",
    "fields": [
      "Working capital / total assets",
      "Retained earnings / total assets",
      "EBIT / total assets",
      "Book equity / total liabilities"
    ],
    "output": "Report the score and its zone as a screen against the original sample, not a probability of default."
  },
  {
    "id": "f-financial-stress-testing",
    "pillar": "finance",
    "name": "Financial stress testing",
    "category": "Financial distress",
    "source": "Financial planning and treasury risk practice; reverse stress testing",
    "question": "Which plausible but severe conditions would breach liquidity, covenants or solvency?",
    "fields": [
      "Stress scenarios and their rationale",
      "Shocks to revenue, margin, rates and currency",
      "Effect on cash, headroom and covenants",
      "Reverse stress test: what would cause failure",
      "Management actions and triggers"
    ],
    "output": "Show the conditions under which the plan fails and the actions available before that point.",
    "studio": "/app/financial-studio/analysis",
    "studioLabel": "Sensitivity and value"
  },
  {
    "id": "f-cash-flow-at-risk",
    "pillar": "finance",
    "name": "Cash flow at risk",
    "category": "Financial risk",
    "source": "Corporate risk measurement practice",
    "question": "What adverse operating cash-flow outcome does the model imply?",
    "fields": [
      "Cash-flow horizon",
      "Cash-flow distributions",
      "Dependence assumptions",
      "Loss or shortfall quantile",
      "Backtesting and liquidity plans"
    ],
    "output": "Estimate a conditional cash-flow risk measure with model limitations."
  },
  {
    "id": "f-fx-exposure-assessment",
    "pillar": "finance",
    "name": "FX exposure assessment",
    "category": "Financial risk",
    "source": "Corporate treasury foreign-exchange risk practice",
    "question": "How can exchange-rate movements affect cash and value?",
    "fields": [
      "Currency cash inflows",
      "Currency cash outflows",
      "Timing and settlement assumptions",
      "Hedging arrangements",
      "Sensitivity and counterparty risk"
    ],
    "output": "Identify net exposures and test exchange-rate scenarios.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-hedge-ratio-assessment",
    "pillar": "finance",
    "name": "Hedge ratio assessment",
    "category": "Financial risk",
    "source": "Corporate treasury and hedging practice",
    "question": "What fraction of a defined exposure is covered?",
    "fields": [
      "Exposure amount and currency",
      "Hedge notional",
      "Maturity alignment",
      "Basis and counterparty risk"
    ],
    "output": "Calculate notional coverage only; assess effectiveness separately."
  },
  {
    "id": "f-liquidity-coverage-ratio-lcr",
    "pillar": "finance",
    "name": "Liquidity coverage ratio (LCR)",
    "category": "Financial risk",
    "source": "BCBS Basel Framework, liquidity coverage ratio",
    "question": "How do defined eligible liquid assets compare to stressed net outflows?",
    "fields": [
      "Eligible HQLA after relevant adjustments",
      "Stressed net cash outflows",
      "Applicable rule scope",
      "Data and interpretation limits"
    ],
    "output": "Calculate an illustrative ratio with verified regulatory inputs; no compliance determination."
  },
  {
    "id": "f-net-stable-funding-ratio-nsfr",
    "pillar": "finance",
    "name": "Net stable funding ratio (NSFR)",
    "category": "Financial risk",
    "source": "BCBS Basel Framework, net stable funding ratio",
    "question": "How does available stable funding compare with required stable funding?",
    "fields": [
      "Available stable funding as defined",
      "Required stable funding as defined",
      "Applicable scope",
      "Data and regulatory assumptions"
    ],
    "output": "Calculate illustrative funding ratio; definitions require current applicable rules."
  },
  {
    "id": "f-modigliani-miller-propositions",
    "pillar": "finance",
    "name": "Modigliani-Miller propositions",
    "category": "Capital structure",
    "source": "Modigliani and Miller, The Cost of Capital, Corporation Finance and the Theory of Investment (1958; 1963)",
    "question": "How does financing affect value under stated assumptions?",
    "fields": [
      "Business cash flows",
      "Leverage alternatives",
      "Taxes and distress costs",
      "Information and market assumptions"
    ],
    "output": "Compare capital-structure implications and departures from ideal assumptions."
  },
  {
    "id": "f-trade-off-theory-of-capital-structure",
    "pillar": "finance",
    "name": "Trade-off theory of capital structure",
    "category": "Capital structure",
    "source": "Kraus and Litzenberger (1973); capital structure literature",
    "question": "How do financing benefits and distress costs interact?",
    "fields": [
      "Tax benefits",
      "Expected distress costs",
      "Debt capacity",
      "Agency and flexibility costs"
    ],
    "output": "Evaluate capital-structure scenarios with stated assumptions."
  },
  {
    "id": "f-pecking-order-theory",
    "pillar": "finance",
    "name": "Pecking order theory",
    "category": "Capital structure",
    "source": "Myers and Majluf (1984)",
    "question": "How do information asymmetries influence financing preferences?",
    "fields": [
      "Internal cash availability",
      "Debt financing conditions",
      "Equity financing conditions",
      "Information asymmetry and flexibility"
    ],
    "output": "Identify financing choices and reasons without treating theory as a universal rule."
  },
  {
    "id": "f-debt-to-equity-ratio",
    "pillar": "finance",
    "name": "Debt-to-equity ratio",
    "category": "Capital structure",
    "source": "Financial statement analysis tradition",
    "question": "How much debt is carried relative to equity?",
    "fields": [
      "Debt definition",
      "Equity definition",
      "Reporting basis",
      "Off-balance-sheet considerations"
    ],
    "output": "Calculate a clearly defined leverage ratio."
  },
  {
    "id": "f-debt-to-assets-ratio",
    "pillar": "finance",
    "name": "Debt-to-assets ratio",
    "category": "Capital structure",
    "source": "Financial statement analysis tradition",
    "question": "What share of assets is financed with defined debt?",
    "fields": [
      "Debt measure",
      "Total assets",
      "Reporting period",
      "Valuation and financing context"
    ],
    "output": "Compute ratio under consistent accounting definitions."
  },
  {
    "id": "f-net-debt-ebitda",
    "pillar": "finance",
    "name": "Net debt/EBITDA",
    "category": "Capital structure",
    "source": "Credit and market analysis practice",
    "question": "How large is net debt relative to operating earnings?",
    "fields": [
      "Gross debt",
      "Cash included in net debt",
      "EBITDA",
      "Adjustments and period"
    ],
    "output": "Calculate leverage only when EBITDA is meaningfully positive."
  },
  {
    "id": "f-debt-service-coverage-ratio-dscr",
    "pillar": "finance",
    "name": "Debt service coverage ratio (DSCR)",
    "category": "Capital structure",
    "source": "Project finance and credit practice",
    "question": "How much cash flow is available for scheduled debt service?",
    "fields": [
      "Cash available for debt service",
      "Principal due",
      "Interest due",
      "Period and covenant definition"
    ],
    "output": "Calculate coverage against explicitly defined debt service; covenant definitions vary.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-debt-maturity-ladder",
    "pillar": "finance",
    "name": "Debt maturity ladder",
    "category": "Capital structure",
    "source": "Treasury and liquidity management practice",
    "question": "When do financing obligations fall due?",
    "fields": [
      "Debt instruments",
      "Scheduled payments by period",
      "Refinancing options",
      "Interest and covenant scenarios"
    ],
    "output": "Identify maturity concentrations and funding options.",
    "studio": "/app/financial-studio/statements",
    "studioLabel": "Three statements"
  },
  {
    "id": "f-financial-leverage",
    "pillar": "finance",
    "name": "Financial leverage",
    "category": "Capital structure",
    "source": "Corporate finance leverage analysis",
    "question": "How sensitive are equity earnings to operating profit?",
    "fields": [
      "EBIT",
      "Interest expense",
      "Tax and preference claims",
      "Financing terms and limitations"
    ],
    "output": "Calculate simplified degree of financial leverage where applicable."
  },
  {
    "id": "f-economic-value-added-eva",
    "pillar": "finance",
    "name": "Economic value added (EVA)",
    "category": "Performance measurement",
    "source": "Stern Stewart economic value added tradition; residual income",
    "question": "Does operating profit exceed the capital charge?",
    "fields": [
      "NOPAT",
      "Invested capital",
      "Cost of capital",
      "Accounting adjustments"
    ],
    "output": "Calculate economic profit conditional on definitions."
  },
  {
    "id": "f-return-on-invested-capital-roic",
    "pillar": "finance",
    "name": "Return on invested capital (ROIC)",
    "category": "Performance measurement",
    "source": "Corporate finance performance measurement",
    "question": "How much after-tax operating profit is produced per invested capital?",
    "fields": [
      "NOPAT",
      "Average invested capital",
      "Accounting adjustments",
      "Cost of capital comparison"
    ],
    "output": "Compute ROIC and compare consistently defined capital costs."
  },
  {
    "id": "f-return-on-equity-roe",
    "pillar": "finance",
    "name": "Return on equity (ROE)",
    "category": "Performance measurement",
    "source": "Financial statement analysis tradition",
    "question": "What accounting return accrues to equity?",
    "fields": [
      "Net income attributable to equity",
      "Average equity",
      "Period and adjustments",
      "Leverage context"
    ],
    "output": "Calculate ROE; negative equity makes interpretation difficult."
  },
  {
    "id": "f-return-on-assets-roa",
    "pillar": "finance",
    "name": "Return on assets (ROA)",
    "category": "Performance measurement",
    "source": "Financial statement analysis tradition",
    "question": "How effectively do assets generate accounting returns?",
    "fields": [
      "Net income or defined operating numerator",
      "Average assets",
      "Period and accounting basis",
      "Asset intensity"
    ],
    "output": "Compute return using the selected definition."
  },
  {
    "id": "f-dupont-decomposition",
    "pillar": "finance",
    "name": "DuPont decomposition",
    "category": "Performance measurement",
    "source": "DuPont financial analysis tradition",
    "question": "Which margins, turnover and leverage explain ROE?",
    "fields": [
      "Net profit",
      "Sales",
      "Average assets",
      "Average equity"
    ],
    "output": "Decompose ROE into net margin, asset turnover and equity multiplier."
  },
  {
    "id": "f-budget-variance-analysis",
    "pillar": "finance",
    "name": "Budget variance analysis",
    "category": "Management accounting",
    "source": "Management accounting tradition",
    "question": "Where has actual performance diverged from plan?",
    "fields": [
      "Budgeted amount",
      "Actual amount",
      "Volume or price drivers",
      "Controllable and uncontrollable factors"
    ],
    "output": "Quantify variance and investigate its cause before assigning responsibility.",
    "studio": "/app/financial-studio/variance",
    "studioLabel": "Budget and variance"
  },
  {
    "id": "f-zero-based-budgeting",
    "pillar": "finance",
    "name": "Zero-based budgeting",
    "category": "Management accounting",
    "source": "Pyhrr, Zero-Base Budgeting (1970)",
    "question": "What spending is justified from a defined activity base?",
    "fields": [
      "Activity and purpose",
      "Service level options",
      "Incremental resources",
      "Benefits and trade-offs",
      "Decision package"
    ],
    "output": "Prioritise spending using justified activity needs."
  },
  {
    "id": "f-activity-based-budgeting",
    "pillar": "finance",
    "name": "Activity-based budgeting",
    "category": "Management accounting",
    "source": "Activity-based management tradition",
    "question": "How much resource capacity does forecast activity require?",
    "fields": [
      "Demand forecast",
      "Activity volumes",
      "Capacity rates",
      "Resource costs",
      "Constraints and changes"
    ],
    "output": "Translate planned activity into resource requirements."
  },
  {
    "id": "f-capital-allocation-framework",
    "pillar": "finance",
    "name": "Capital allocation framework",
    "category": "Financial strategy",
    "source": "Corporate finance portfolio allocation tradition",
    "question": "Which uses of funds best support strategy under constraints?",
    "fields": [
      "Investment alternatives",
      "Incremental value and returns",
      "Risk and cash constraints",
      "Interdependencies",
      "Decision authority and milestones"
    ],
    "output": "Recommend a documented allocation choice subject to scenario analysis."
  },
  {
    "id": "f-sustainable-growth-rate",
    "pillar": "finance",
    "name": "Sustainable growth rate",
    "category": "Financial strategy",
    "source": "Higgins, Analysis for Financial Management",
    "question": "How fast can the business grow without new equity or a change in leverage?",
    "fields": [
      "Return on equity",
      "Earnings retention ratio",
      "Target leverage and payout policy",
      "Planned growth compared with the sustainable rate"
    ],
    "output": "Compare planned growth with the rate the current financial policies support, and identify the policy that would have to change."
  }
]
