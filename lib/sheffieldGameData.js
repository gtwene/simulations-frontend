/**
 * Baobab / Sheffield Brew Decision Game — Complete 9-Stage Pedagogical Engine
 * Expert Tier: Sheffield Brew Company Ltd's Strategic Market Entry into Ghana
 */

export const SHEFFIELD_STAGES = [
  { id: 1, key: 'g1', short: '1. Anchor', title: 'Decision Game 1: Selecting the Overarching Architecture', level: 'Level 1 — Anchor Framework', weight: 15 },
  { id: 2, key: 'g2', short: '2. Macro Env', title: 'Decision Game 2: Understanding Ghana’s Business Environment', level: 'Level 2 & 3 — External Diagnosis', weight: 10 },
  { id: 3, key: 'g3', short: '3. Industry', title: 'Decision Game 3: Competitive Structure of Ghana’s Beer Industry', level: 'Level 2 & 3 — Industry Analysis', weight: 10 },
  { id: 4, key: 'g4', short: '4. Capability', title: 'Decision Game 4: Organisational Capability & Strategic Synthesis', level: 'Level 2 & 3 — Internal & Synthesis', weight: 10 },
  { id: 5, key: 'g5', short: '5. Growth & SMART', title: 'Decision Game 5: Growth Direction, Portfolio & Objectives', level: 'Level 2 & 3 — Growth & Targets', weight: 15 },
  { id: 6, key: 'g6', short: '6. Strategy', title: 'Decision Game 6: Market Entry, Competitive & Customer Strategy', level: 'Level 2 & 3 — Strategic Choices', weight: 15 },
  { id: 7, key: 'g7', short: '7. Tactics & 5M', title: 'Decision Game 7: Marketing Programme & GH₵5M Allocation', level: 'Level 2 & 3 — Tactics & Budget', weight: 10 },
  { id: 8, key: 'g8', short: '8. Action Plan', title: 'Decision Game 8: Implementation Timeline, RACI & Risk', level: 'Level 2 & 3 — Execution Plan', weight: 5 },
  { id: 9, key: 'g9', short: '9. Risk & Control', title: 'Decision Game 9: Currency Shock, Analytics & Strategic Control', level: 'Level 3 — Dynamic Shock & Control', weight: 10 },
];

export const RECALL_CHALLENGES = {
  g1_anchor: {
    prompt: 'The Board requires a comprehensive marketing plan starting from environmental assessment through objectives, strategy, tactics, implementation, and performance control. Which overarching theoretical framework provides this complete architecture?',
    accepted: ['sostac', 'sostac model', 'sostac framework'],
    displayAnswer: 'SOSTAC Model',
    hints: [
      { label: 'Hint 1 — Conceptual Clue', text: 'It is a 6-stage marketing planning model moving from "Where are we now?" to "How do we know we are succeeding?".' },
      { label: 'Hint 2 — Theoretical Clue', text: 'Its acronym stands for Situation, Objectives, Strategy, Tactics, Action, and Control.' },
      { label: 'Hint 3 — Recognition Choices', options: ['ROSTIR Model', 'SOSTAC Model', 'SMART Framework', 'Integrated Marketing Communications (IMC)', 'Ansoff Matrix', 'STP Framework'] },
    ],
    feedbackCorrect: 'Correct! SOSTAC provides a comprehensive marketing planning architecture from Situation Analysis to Control.',
    feedbackWrong: 'Reconsider the scope of the framework. Look for a complete 6-stage planning architecture from environmental assessment to control.',
  },
  g2_framework: {
    prompt: 'Which diagnostic framework systematically examines broad national conditions beyond Sheffield Brew’s immediate control (political, economic, socio-cultural, technological, environmental, and legal)?',
    accepted: ['pestel', 'pestel analysis', 'pestle', 'pestle analysis', 'pest', 'pest analysis', 'test', 'test analysis'],
    displayAnswer: 'PESTEL Analysis',
    hints: [
      { label: 'Hint 1 — Conceptual Clue', text: 'It examines six macro-environmental dimensions at the national level.' },
      { label: 'Hint 2 — Theoretical Clue', text: 'Each letter stands for Political, Economic, Social, Technological, Environmental, and Legal.' },
      { label: 'Hint 3 — Recognition Choices', options: ['BCG Growth-Share Matrix', 'SWOT Analysis', 'PESTEL Analysis', 'McKinsey 7S Framework', 'Porter’s Five Forces', 'VRIO Framework'] },
    ],
    feedbackCorrect: 'Correct! PESTEL systematically examines the six macro-environmental forces shaping Ghana’s beer market.',
    feedbackWrong: 'Consider a framework that examines broad national conditions beyond the company’s immediate competitive environment.',
  },
  g3_framework: {
    prompt: 'Which framework evaluates the structural attractiveness and profitability of the Ghanaian beer industry across five competitive pressures?',
    accepted: ['porter\'s five forces', 'porters five forces', 'five forces', '5 forces', 'porter 5 forces'],
    displayAnswer: 'Porter’s Five Forces',
    hints: [
      { label: 'Hint 1 — Conceptual Clue', text: 'Developed by Michael Porter, it evaluates industry structure rather than national macro trends.' },
      { label: 'Hint 2 — Theoretical Clue', text: 'It assesses rivalry, new entrants, substitutes, buyer power, and supplier power.' },
      { label: 'Hint 3 — Recognition Choices', options: ['Porter’s Five Forces', 'BCG Matrix', 'McKinsey 7S', 'Porter’s Diamond', 'Ansoff Matrix', 'VRIO'] },
    ],
    feedbackCorrect: 'Correct! Porter’s Five Forces diagnoses structural competitive pressures and industry profitability.',
    feedbackWrong: 'Select the industry-structure framework analysing rivalry, entrants, substitutes, buyers, and suppliers.',
  },
  g5_ansoff: {
    prompt: 'Which framework evaluates alternative growth directions based on the relationship between existing vs. new products and existing vs. new markets?',
    accepted: ['ansoff', 'ansoff matrix', 'ansoff\'s matrix', 'product-market growth matrix'],
    displayAnswer: 'Ansoff Matrix',
    hints: [
      { label: 'Hint 1 — Conceptual Clue', text: 'It maps four growth strategies in a 2×2 product-market grid.' },
      { label: 'Hint 2 — Theoretical Clue', text: 'Its four quadrants are Market Penetration, Market Development, Product Development, and Diversification.' },
      { label: 'Hint 3 — Recognition Choices', options: ['BCG Matrix', 'Ansoff Matrix', 'SWOT Matrix', 'TOWS Matrix', 'SMART Framework', 'McKinsey 7S'] },
    ],
    feedbackCorrect: 'Correct! The Ansoff Matrix classifies growth across existing/new products and existing/new markets.',
    feedbackWrong: 'Reconsider the framework focused specifically on product-market growth alternatives.',
  },
};

export const G1_ELEMENTS = [
  { id: 'tactics', label: 'Tactics', isReal: true, order: 4 },
  { id: 'seg', label: 'Market segmentation', isReal: false },
  { id: 'control', label: 'Control', isReal: true, order: 6 },
  { id: 'comp', label: 'Competitive advantage', isReal: false },
  { id: 'situation', label: 'Situation analysis', isReal: true, order: 1 },
  { id: 'pos', label: 'Brand positioning', isReal: false },
  { id: 'objectives', label: 'Objectives', isReal: true, order: 2 },
  { id: 'res', label: 'Resource acquisition', isReal: false },
  { id: 'action', label: 'Action', isReal: true, order: 5 },
  { id: 'strategy', label: 'Strategy', isReal: true, order: 3 },
];

export const G1_QUESTIONS = [
  { q: 'What specific activities will deliver the strategy?', answer: 'Tactics' },
  { q: 'Where are we now?', answer: 'Situation analysis' },
  { q: 'How do we know whether we are succeeding?', answer: 'Control' },
  { q: 'How do we intend to get there?', answer: 'Strategy' },
  { q: 'Who does what, when and with what resources?', answer: 'Action' },
  { q: 'Where do we want to be?', answer: 'Objectives' },
];

export const G2_INDICATORS = [
  { id: 'p1', text: 'Ghana’s democratic stability', expected: ['Political'] },
  { id: 'p2', text: 'Government encouragement of foreign investment', expected: ['Political'] },
  { id: 'e1', text: 'Inflation easing from 23.8% to ~3% (Q1 2026)', expected: ['Economic'] },
  { id: 'e2', text: 'Exchange rate volatility & stabilisation', expected: ['Economic'] },
  { id: 's1', text: 'Population ~35 million (median age 21)', expected: ['Social'] },
  { id: 's2', text: 'Growing festival & tourism culture ("December in GH")', expected: ['Social'] },
  { id: 't1', text: '26.3 million internet users (74.6%)', expected: ['Technological'] },
  { id: 't2', text: '8.6 million social media users', expected: ['Technological'] },
  { id: 'l1', text: 'Mandatory health warnings on alcoholic products', expected: ['Legal'] },
  { id: 'l2', text: 'FDA and GSA compliance requirements', expected: ['Legal'] },
  { id: 'l3', text: 'Excise tax obligations (GRA)', expected: ['Legal', 'Economic', 'Political'] },
];

export const G3_FORCES_BANK = [
  { id: 'd2', label: 'Technological adoption', isReal: false },
  { id: 'buyers', label: 'Bargaining power of buyers', isReal: true },
  { id: 'd4', label: 'Product life cycle', isReal: false },
  { id: 'entrants', label: 'Threat of new entrants', isReal: true },
  { id: 'rivalry', label: 'Competitive rivalry', isReal: true },
  { id: 'd1', label: 'Market growth rate', isReal: false },
  { id: 'suppliers', label: 'Bargaining power of suppliers', isReal: true },
  { id: 'd3', label: 'Internal staff capabilities', isReal: false },
  { id: 'substitutes', label: 'Threat of substitutes', isReal: true },
];

export const G3_INDICATORS = [
  { id: 'i1', text: 'High initial capital & brewery setup requirements', expected: 'Threat of new entrants' },
  { id: 'i2', text: 'FDA/GSA licensing and regulatory approval requirements', expected: 'Threat of new entrants' },
  { id: 'i3', text: 'Locally sourced sorghum vs. imported malted barley/hops', expected: 'Bargaining power of suppliers' },
  { id: 'i4', text: 'Consumer price sensitivity across income tiers', expected: 'Bargaining power of buyers' },
  { id: 'i5', text: 'Palm wine, akpeteshie & Kasapreko herbal bitters', expected: 'Threat of substitutes' },
  { id: 'i6', text: 'Dominance of Guinness Ghana (50%+) & Accra Brewery (30–40%)', expected: 'Competitive rivalry' },
];

export const G3_BENCHMARKS = [
  { key: 'entrants', label: 'Threat of New Entrants', benchmark: 3, note: '3 – Moderate (FDI openness vs. licensing & distribution barriers)' },
  { key: 'suppliers', label: 'Bargaining Power of Suppliers', benchmark: 2.5, note: '2.5 – Low to Moderate (local sorghum vs. imported inputs)' },
  { key: 'buyers', label: 'Bargaining Power of Buyers', benchmark: 3, note: '3 – Moderate (price sensitivity balanced by brand loyalty)' },
  { key: 'substitutes', label: 'Threat of Substitutes', benchmark: 4, note: '4 – High (bitters, palm wine, akpeteshie & soft drinks)' },
  { key: 'rivalry', label: 'Competitive Rivalry', benchmark: 4, note: '4 – High (duopoly incumbents with deep distribution)' },
];

export const G4_SWOT_CARDS = [
  { id: 'sw1', text: 'British brewing heritage & 4 established UK brands', expected: 'Strengths' },
  { id: 'sw2', text: 'Asian market entry experience (10–15% export growth)', expected: 'Strengths' },
  { id: 'sw3', text: 'Low brand recognition in Ghana', expected: 'Weaknesses' },
  { id: 'sw4', text: 'No local distribution network & limited financial scale', expected: 'Weaknesses' },
  { id: 'sw5', text: 'Expanding urban middle class & "December in GH" tourism', expected: 'Opportunities' },
  { id: 'sw6', text: 'Strong digital reach (26.3M internet / 8.6M social users)', expected: 'Opportunities' },
  { id: 'sw7', text: 'Dominant incumbents (Guinness Ghana & Accra Brewery)', expected: 'Threats' },
  { id: 'sw8', text: 'Currency depreciation, excise tax & substitute beverages', expected: 'Threats' },
];

export const G4_TOWS_OPTIONS = [
  { id: 'SO', pair: 'Strengths–Opportunities (SO)', expected: 'Target Ghana’s growing urban premium segment with differentiated British craft brands' },
  { id: 'WO', pair: 'Weaknesses–Opportunities (WO)', expected: 'Partner with local distributors to bridge distribution and local market knowledge gaps' },
  { id: 'ST', pair: 'Strengths–Threats (ST)', expected: 'Leverage international experience and product differentiation to avoid pure price wars' },
  { id: 'WT', pair: 'Weaknesses–Threats (WT)', expected: 'Limit initial capital exposure through a phased market entry strategy' },
];

export const G5_BCG_BRANDS = [
  { id: 'lager', name: 'Sheffield Gold Lager', sales: 12, growth: 3, share: 1.40, expected: 'Cash cow', color: '#f59e0b' },
  { id: 'ipa', name: 'Northern Hops IPA', sales: 9, growth: 12, share: 1.20, expected: 'Star', color: '#10b981' },
  { id: 'stout', name: 'Sheffield Reserve Stout', sales: 4, growth: 11, share: 0.35, expected: 'Question mark', color: '#8b5cf6' },
  { id: 'ale', name: 'Steel City Ale', sales: 7, growth: 2, share: 0.55, expected: 'Dog', color: '#64748b' },
];

export const G6_ENTRY_MODES = [
  { id: 'indirect', label: 'Indirect Exporting', capital: 'Low', control: 'Low', speed: 'Fast' },
  { id: 'direct', label: 'Direct Exporting (Local Distributor)', capital: 'Low–Moderate', control: 'Moderate', speed: 'Fast' },
  { id: 'licensing', label: 'Licensing', capital: 'Low', control: 'Low–Moderate', speed: 'Moderate' },
  { id: 'contract', label: 'Contract Brewing (Phased)', capital: 'Moderate', control: 'Moderate', speed: 'Moderate' },
  { id: 'jv', label: 'Joint Venture', capital: 'Moderate–High', control: 'Shared', speed: 'Moderate' },
  { id: 'wholly_owned', label: 'Wholly Owned Brewery', capital: 'High', control: 'High', speed: 'Slow' },
];

export const G6_SEGMENT_VARS = [
  { id: 'sg1', text: 'Accra, Kumasi & Sekondi-Takoradi', expected: 'Geographic' },
  { id: 'sg2', text: 'Income level & occupation (legal-age adults 18–34+)', expected: 'Demographic' },
  { id: 'sg3', text: 'Urban nightlife lifestyle & craft taste preferences', expected: 'Psychographic' },
  { id: 'sg4', text: 'Brand loyalty & weekend purchasing frequency', expected: 'Behavioural' },
  { id: 'sg5', text: 'Hospitality outlet size & licensed distributor tier', expected: 'Firmographic (B2B)' },
  { id: 'sg6', text: 'Trade order volume & cold-chain service requirements', expected: 'B2B behavioural' },
];

export const G7_4PS_DECISIONS = [
  { id: 'm1', text: 'Evaluate FDA packaging & mandatory health-warning labels', expected: 'Product' },
  { id: 'm2', text: 'Calculate landed cost, excise taxes & FX margin impact', expected: 'Price' },
  { id: 'm3', text: 'Select qualified licensed distributors & hospitality venues', expected: 'Place' },
  { id: 'm4', text: 'Run compliant digital campaigns & "December in GH" activations', expected: 'Promotion' },
  { id: 'm5', text: 'Undertake shelf-life & tropical climate quality assessments', expected: 'Product' },
  { id: 'm6', text: 'Establish minimum acceptable trade contribution margins', expected: 'Price' },
];

export const G7_4CS_PAIRS = [
  { p: 'Product', expected: 'Customer needs and solutions' },
  { p: 'Price', expected: 'Total cost to the customer' },
  { p: 'Place', expected: 'Customer convenience' },
  { p: 'Promotion', expected: 'Communication and multidirectional dialogue' },
];

export const G7_DEFAULT_BUDGET = {
  product: 25,
  pricing: 10,
  distribution: 35,
  comms: 20,
  reserve: 10,
};

export const G8_GANTT_ACTIVITIES = [
  { id: 'a1', name: 'Market research & partner due diligence', months: [1, 2, 3] },
  { id: 'a2', name: 'FDA / GSA / GRA regulatory approvals', months: [2, 3, 4, 5] },
  { id: 'a3', name: 'Distribution setup & logistics readiness', months: [4, 5, 6] },
  { id: 'a4', name: 'Commercial pilot launch (Accra & Cape Coast)', months: [7, 8] },
  { id: 'a5', name: 'Performance review & controlled expansion', months: [9, 10, 11, 12] },
];

export const G8_RACI = [
  { id: 'r1', activity: 'Product registration & FDA/GSA compliance', expected: 'Regulatory affairs' },
  { id: 'r2', activity: 'Distributor assessment & contract negotiation', expected: 'Business development & legal' },
  { id: 'r3', activity: 'Pricing & FX financial feasibility', expected: 'Finance & marketing' },
  { id: 'r4', activity: 'Inventory & cold-chain replenishment', expected: 'Supply chain & sales' },
  { id: 'r5', activity: 'Performance KPIs & budget variance monitoring', expected: 'Marketing analytics & finance' },
];

export const G9_ANALYTICS_QUESTIONS = [
  { id: 'q2_vol_share', label: 'Q2 Market Share in Volume (%)', expected: 2.27, tol: 0.03, unit: '%', formula: '125,000 ÷ 5,500,000 × 100 = 2.27%' },
  { id: 'q2_val_share', label: 'Q2 Market Share in Value (%)', expected: 2.62, tol: 0.03, unit: '%', formula: '1,875,000 ÷ 71,500,000 × 100 = 2.62%' },
  { id: 'q2_vol_growth', label: 'Q2 Sales Growth in Volume (%)', expected: 25.00, tol: 0.05, unit: '%', formula: '(125,000 − 100,000) ÷ 100,000 × 100 = 25.00%' },
  { id: 'q2_val_growth', label: 'Q2 Sales Growth in Value (%)', expected: 25.00, tol: 0.05, unit: '%', formula: '(1,875,000 − 1,500,000) ÷ 1,500,000 × 100 = 25.00%' },
  { id: 'q2_cac', label: 'Q2 Customer Acquisition Cost (GH₵)', expected: 1200.00, tol: 0.25, unit: 'GH₵', formula: '72,000 ÷ 60 = GH₵1,200.00' },
  { id: 'q2_retention', label: 'Q2 Trade Customer Retention Rate (%)', expected: 85.00, tol: 0.05, unit: '%', formula: '(230 − 60) ÷ 200 × 100 = 85.00%' },
];

export function initialSheffieldState() {
  return {
    stage: 1,
    completedStages: [],
    attempts: 1,
    recalls: {
      g1_anchor: { input: '', hintsUsed: 0, submitted: false, score: 0 },
      g2_framework: { input: '', hintsUsed: 0, submitted: false, score: 0 },
      g3_framework: { input: '', hintsUsed: 0, submitted: false, score: 0 },
      g5_ansoff: { input: '', hintsUsed: 0, submitted: false, score: 0 },
    },
    g1: { selectedOrder: [], matches: {}, checked: false },
    g2: { domain: '', elements: ['', '', '', '', '', ''], classifications: {}, missingGap: '', checked: false },
    g3: { domain: '', selectedForces: [], classifications: {}, ratings: { entrants: 0, suppliers: 0, buyers: 0, substitutes: 0, rivalry: 0 }, boardDecision: '', checked: false },
    g4: { frameworks: [], swot: {}, tows: {}, checked: false },
    g5: { growthDirection: '', bcgFramework: '', bcg: {}, smartFramework: '', smartPicked: [], checked: false },
    g6: { entryMode: '', entryTheory: '', compFramework: '', compStrategy: '', segFramework: '', segments: {}, underageExcluded: false, checked: false },
    g7: { mixFramework: '', decisions: {}, fourCs: {}, budget: { ...G7_DEFAULT_BUDGET }, justification: '', checked: false },
    g8: { tools: [], pilotAfterApproval: true, raci: {}, riskResponse: '', checked: false },
    g9: {
      fxIncreasePct: 15,
      sellingPrice: 15.0,
      shockDecision: '',
      analytics: {},
      analyticsChecked: false,
      learningType: '',
      checked: false,
    },
    showDashboard: false,
  };
}

export function calcCurrencyShock(fxIncreasePct = 15, sellingPrice = 15) {
  const localCost = 6.0;
  const fxBase = 4.0;
  const revisedLandedCost = +(localCost + fxBase * (1 + Number(fxIncreasePct) / 100)).toFixed(2);
  const contribution = +(Number(sellingPrice) - revisedLandedCost).toFixed(2);
  const marginPct = Number(sellingPrice) > 0 ? +((contribution / Number(sellingPrice)) * 100).toFixed(1) : 0;
  const changeFromBasePct = +(((contribution - 5.0) / 5.0) * 100).toFixed(1);
  return { revisedLandedCost, contribution, marginPct, changeFromBasePct };
}

export function evaluateSheffieldGame(rawState) {
  const st = { ...initialSheffieldState(), ...(rawState || {}) };

  // Level 1: Anchor Framework (15 marks)
  const r1Score = st.recalls?.g1_anchor?.score || 0; // max 10
  const realIds = G1_ELEMENTS.filter((e) => e.isReal).sort((a, b) => a.order - b.order).map((e) => e.id);
  const orderOk = realIds.every((id, idx) => st.g1?.selectedOrder?.[idx] === id);
  const g1OrderScore = orderOk ? 2.5 : Math.min(2, (st.g1?.selectedOrder || []).filter((id, idx) => realIds[idx] === id).length * 0.4);
  const g1MatchHits = G1_QUESTIONS.filter((item) => st.g1?.matches?.[item.q] === item.answer).length;
  const g1MatchScore = (g1MatchHits / G1_QUESTIONS.length) * 2.5;
  const g1Total = +(r1Score + g1OrderScore + g1MatchScore).toFixed(1); // /15

  // Game 2 (10 marks)
  const r2Score = ((st.recalls?.g2_framework?.score || 0) / 10) * 3;
  const g2Hits = G2_INDICATORS.filter((ind) => ind.expected.includes(st.g2?.classifications?.[ind.id])).length;
  const g2ClassScore = (g2Hits / G2_INDICATORS.length) * 5;
  const g2GapScore = st.g2?.missingGap === 'Environmental' ? 2 : 0;
  const g2Total = +(r2Score + g2ClassScore + g2GapScore).toFixed(1); // /10

  // Game 3 (10 marks)
  const r3Score = ((st.recalls?.g3_framework?.score || 0) / 10) * 3;
  const g3Hits = G3_INDICATORS.filter((ind) => st.g3?.classifications?.[ind.id] === ind.expected).length;
  const g3ClassScore = (g3Hits / G3_INDICATORS.length) * 4;
  const g3DecScore = st.g3?.boardDecision === 'C' ? 3 : 0;
  const g3Total = +(r3Score + g3ClassScore + g3DecScore).toFixed(1); // /10

  // Game 4 (10 marks)
  const swotHits = G4_SWOT_CARDS.filter((c) => st.g4?.swot?.[c.id] === c.expected).length;
  const towsHits = G4_TOWS_OPTIONS.filter((t) => st.g4?.tows?.[t.id] === t.expected).length;
  const g4Total = +(((swotHits / G4_SWOT_CARDS.length) * 6) + ((towsHits / G4_TOWS_OPTIONS.length) * 4)).toFixed(1); // /10

  // Game 5 (15 marks)
  const r5Score = ((st.recalls?.g5_ansoff?.score || 0) / 10) * 4;
  const g5DirScore = st.g5?.growthDirection === 'Market development' ? 3 : 0;
  const bcgHits = G5_BCG_BRANDS.filter((b) => st.g5?.bcg?.[b.id] === b.expected).length;
  const g5BcgScore = (bcgHits / G5_BCG_BRANDS.length) * 4;
  const g5SmartScore = st.g5?.smartFramework === 'SMART' && (st.g5?.smartPicked?.length || 0) >= 2 ? 4 : st.g5?.smartFramework === 'SMART' ? 2 : 0;
  const g5Total = +(r5Score + g5DirScore + g5BcgScore + g5SmartScore).toFixed(1); // /15

  // Game 6 (15 marks)
  const g6EntryOk = ['direct', 'contract', 'jv'].includes(st.g6?.entryMode);
  const g6CompOk = ['Differentiation', 'Differentiation focus'].includes(st.g6?.compStrategy);
  const segHits = G6_SEGMENT_VARS.filter((s) => st.g6?.segments?.[s.id] === s.expected).length;
  const g6Total = +(
    (g6EntryOk ? 4 : st.g6?.entryMode ? 2 : 0) +
    (g6CompOk ? 4 : st.g6?.compStrategy ? 2 : 0) +
    (segHits / G6_SEGMENT_VARS.length) * 5 +
    (st.g6?.underageExcluded ? 2 : 0)
  ).toFixed(1); // /15

  // Game 7 (10 marks)
  const mixHits = G7_4PS_DECISIONS.filter((d) => st.g7?.decisions?.[d.id] === d.expected).length;
  const cHits = G7_4CS_PAIRS.filter((p) => st.g7?.fourCs?.[p.p] === p.expected).length;
  const b = st.g7?.budget || G7_DEFAULT_BUDGET;
  const bSum = Object.values(b).reduce((acc, v) => acc + Number(v || 0), 0);
  const budgetValid = bSum === 100 && Number(b.reserve || 0) >= 5 && Number(b.distribution || 0) >= 20;
  const g7Total = +(((mixHits / G7_4PS_DECISIONS.length) * 4) + ((cHits / G7_4CS_PAIRS.length) * 3) + (budgetValid ? 3 : bSum === 100 ? 1.5 : 0)).toFixed(1); // /10

  // Game 8 (5 marks)
  const raciHits = G8_RACI.filter((r) => st.g8?.raci?.[r.id] === r.expected).length;
  const gantt = st.g8?.gantt || {};
  const a2Months = Object.keys(gantt.a2 || {}).map(Number).filter((m) => gantt.a2[m]);
  const a4Months = Object.keys(gantt.a4 || {}).map(Number).filter((m) => gantt.a4[m]);
  const hasGantt = Object.values(gantt).some((row) => Object.keys(row || {}).length > 0);
  const ganttSeqOk = a2Months.length > 0 && a4Months.length > 0 && Math.min(...a4Months) > Math.max(...a2Months);
  const g8SeqScore = hasGantt ? (ganttSeqOk ? 1.5 : 0.5) : 0;
  const g8Total = +(((raciHits / G8_RACI.length) * 3.5) + g8SeqScore).toFixed(1); // /5

  // Game 9 (10 marks)
  const q9bHits = G9_ANALYTICS_QUESTIONS.filter((q) => {
    const val = parseFloat(String(st.g9?.analytics?.[q.id] ?? '').replace(/,/g, ''));
    return Number.isFinite(val) && Math.abs(val - q.expected) <= q.tol;
  }).length;
  const g9ShockOk = Boolean(st.g9?.shockDecision);
  const g9LearnOk = st.g9?.learningType === 'Double-loop learning';
  const g9Total = +(((q9bHits / G9_ANALYTICS_QUESTIONS.length) * 6) + (g9ShockOk ? 2 : 0) + (g9LearnOk ? 2 : 0)).toFixed(1); // /10

  const totalScore = Math.min(100, Math.round(g1Total + g2Total + g3Total + g4Total + g5Total + g6Total + g7Total + g8Total + g9Total));

  // Strategic Consistency Checks
  const consistencyChecks = [
    {
      label: 'Capability ↔ Entry Mode',
      ok: st.g6?.entryMode ? st.g6.entryMode !== 'wholly_owned' : null,
      detail: st.g6?.entryMode === 'wholly_owned'
        ? 'Inconsistency: Wholly owned brewery conflicts with Sheffield Brew’s limited financial scale & local knowledge in Game 4.'
        : 'Coherent: Phased export/partnership aligns with Sheffield Brew’s current scale and risk profile.',
    },
    {
      label: 'Industry Rivalry ↔ Competitive Strategy',
      ok: st.g6?.compStrategy ? ['Differentiation', 'Differentiation focus'].includes(st.g6.compStrategy) : null,
      detail: ['Differentiation', 'Differentiation focus'].includes(st.g6?.compStrategy)
        ? 'Coherent: Differentiation avoids a losing scale/price war against Guinness Ghana and Accra Brewery.'
        : 'Risky: Pure Cost Leadership is hard to sustain against established incumbents with local economies of scale.',
    },
    {
      label: 'Distribution Barrier ↔ Budget Allocation',
      ok: st.g7?.checked ? Number(b.distribution || 0) >= 20 : null,
      detail: Number(b.distribution || 0) >= 20
        ? `Coherent: ${b.distribution}% allocated to Distribution & Trade Development directly addresses the distribution gap.`
        : `Inconsistency: Only ${b.distribution}% allocated to distribution despite identifying distribution access as a core weakness.`,
    },
    {
      label: 'Regulatory Compliance ↔ Reserve & Ethics',
      ok: st.g6?.checked || st.g7?.checked ? (Boolean(st.g6?.underageExcluded) && Number(b.reserve || 0) >= 5) : null,
      detail: Boolean(st.g6?.underageExcluded) && Number(b.reserve || 0) >= 5
        ? 'Coherent: Underage consumers excluded and compliance contingency reserve funded.'
        : 'Check: Ensure underage exclusion and compliance reserve are both active.',
    },
  ];

  const level1Pct = Math.round((g1Total / 15) * 100);
  const level2Pct = Math.round(((g2Total + g3Total + g4Total) / 30) * 100);
  const level3Pct = Math.round(((g5Total + g6Total + g7Total + g8Total + g9Total) / 55) * 100);

  return {
    totalScore,
    level1Pct,
    level2Pct,
    level3Pct,
    games: [
      { id: 1, name: '1. Anchor Framework (SOSTAC)', score: g1Total, max: 15 },
      { id: 2, name: '2. Macro-Environment (PESTEL)', score: g2Total, max: 10 },
      { id: 3, name: '3. Industry Structure (Five Forces)', score: g3Total, max: 10 },
      { id: 4, name: '4. Capability & Synthesis (SWOT/TOWS)', score: g4Total, max: 10 },
      { id: 5, name: '5. Growth, BCG & SMART', score: g5Total, max: 15 },
      { id: 6, name: '6. Strategy (Entry, Generic, STP)', score: g6Total, max: 15 },
      { id: 7, name: '7. Marketing Mix & GH₵5M Budget', score: g7Total, max: 10 },
      { id: 8, name: '8. Implementation (Gantt & RACI)', score: g8Total, max: 5 },
      { id: 9, name: '9. Currency Shock & Analytics', score: g9Total, max: 10 },
    ],
    q9bHits,
    consistencyChecks,
  };
}
