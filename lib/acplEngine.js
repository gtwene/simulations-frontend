// Basic — Level 2: Akwaaba Consumer Products Ltd. (ACPL)
// Four-Quarter Marketing & Relationship Marketing Simulation Engine (British English)

export const ACPL_MAX_QUARTERS = 4;

// Content "stage" for any quarter: Q1–Q4 use their own briefs; any extended quarter (Q5+) reuses the Q4 optimisation brief
export const acplStage = (q) => Math.min(Math.max(1, Number(q) || 1), 4);

export function getAcplQuarterMeta(q) {
  const stage = acplStage(q);
  const base = ACPL_QUARTERS[stage];
  if (q <= 4) return base;
  return {
    ...base,
    quarter: q,
    title: `Continued Portfolio Optimisation (Extended Quarter ${q})`,
    externalEvent: 'Market Update: Competitive intensity and operating costs remain elevated this quarter.',
  };
}

export const ACPL_BASELINE = {
  round: 0,
  label: 'Baseline',
  budget: 0,
  marketVolume: 500000,
  marketValue: 5000000,
  companyVolume: 80000,
  revenue: 800000,
  marketShare: 16.0,
  marketShareVolume: 16.0,
  sellingPrice: 10,
  variableCost: 6,
  grossProfit: 320000,
  netProfit: 320000,
  salesGrowth: 0,
  marketingExpRatio: 0,
  activeCustomers: 1350,
  outlets: 150,
  newCustomers: 0,
  defectedCustomers: 0,
  car: 0,
  cac: 0,
  retentionRate: 83.3,
  defectionRate: 16.7,
  aipt: 3.0,
  pActive: 0.83,
  survivalRate: 0.83,
  clv: 1956,
  customerEquity: 2640600,
};

export const ACPL_QUARTERS = {
  1: {
    quarter: 1,
    title: 'Traditional Marketing Management (4Ps)',
    budgetCeiling: 100000,
    objective: 'Compete for market share (MS) and sales growth (SG) while expanding retail coverage beyond 150 outlets.',
    challenge: 'Competitors have introduced attractive packaging, competitive pricing, aggressive promotions and wider distribution. Allocate GH₵100,000 across the 4Ps to grow sales volume, value, market share and profitability.',
    externalEvent: 'Competitor Alert: A major rival has reduced unit prices by 10% across regional outlets.',
    focusMetrics: ['Market Share (Volume & Value)', 'Sales Growth (%)', 'Gross Profit', 'Marketing Expenditure Ratio'],
  },
  2: {
    quarter: 2,
    title: 'Relationship Marketing & Acquisition (4Cs)',
    budgetCeiling: 120000,
    objective: 'Acquire customers efficiently by integrating the 4Ps with the 4Cs and selecting high-yield acquisition channels.',
    challenge: 'Management cannot distinguish growth from new customers vs. repeat purchases and has limited insight into acquisition costs. Allocate GH₵120,000 across the 4Cs and Acquisition Channels.',
    externalEvent: 'Market Shift: Digital advertising costs have increased by 20% this quarter.',
    focusMetrics: ['Customer Acquisition Rate (CAR)', 'Customer Acquisition Cost (CAC)', 'Customer Base Growth', 'Conversion Rate'],
  },
  3: {
    quarter: 3,
    title: 'Customer Activity, Retention & Defection',
    budgetCeiling: 140000,
    objective: 'Manage defection, shorten Average Interpurchase Time (AIPT) and sustain active customer probability P(Active).',
    challenge: 'Sales audits reveal single-purchase and irregular accounts on the verge of defection. Review Customer A, B and C purchase timelines and allocate GH₵140,000 to retention, engagement and recovery.',
    externalEvent: 'Competitive Threat: A rival has launched an attractive customer loyalty programme.',
    focusMetrics: ['Average Interpurchase Time (AIPT)', 'Retention Rate (RR)', 'Defection Rate (DR)', 'P(Active)'],
  },
  4: {
    quarter: 4,
    title: 'Strategic Customer Value & Portfolio Optimisation',
    budgetCeiling: 160000,
    objective: 'Optimise Customer Lifetime Value (CLV), Survival Rate (SR) and aggregate Customer Equity.',
    challenge: 'Transition ACPL into a sustainable, CLV-driven organisation. Allocate GH₵160,000 to protect high-value cohorts, lift margins and maximise long-term customer equity.',
    externalEvent: 'Cost Pressure: Rising operational costs are squeezing segment profitability.',
    focusMetrics: ['Survival Rate (SR)', 'Customer Lifetime Value (CLV)', 'Customer Equity', 'Net Profit'],
  },
};

export const ACPL_ELEMENTS_BY_QUARTER = {
  1: [
    {
      element: 'Product',
      activities: [
        { key: 'q1_prod_quality', title: 'Quality improvement', effect: 'product' },
        { key: 'q1_prod_packaging', title: 'Packaging redesign', effect: 'product' },
        { key: 'q1_prod_flavours', title: 'Additional flavours', effect: 'product' },
        { key: 'q1_prod_branding', title: 'Branding', effect: 'brand' },
        { key: 'q1_prod_features', title: 'Features and benefits', effect: 'product' },
      ],
    },
    {
      element: 'Price',
      activities: [
        { key: 'q1_price_maintain', title: 'Maintain price', effect: 'price_maintain' },
        { key: 'q1_price_reduce', title: 'Reduce price', effect: 'price_reduce' },
        { key: 'q1_price_increase', title: 'Increase price', effect: 'price_increase' },
        { key: 'q1_price_volume', title: 'Volume discounts', effect: 'price' },
        { key: 'q1_price_incentives', title: 'Competitive pricing incentives', effect: 'price' },
      ],
    },
    {
      element: 'Place',
      activities: [
        { key: 'q1_place_outlets', title: 'Increase retail outlets', effect: 'place' },
        { key: 'q1_place_logistics', title: 'Logistics', effect: 'place' },
        { key: 'q1_place_supermarkets', title: 'Supermarket partnerships', effect: 'place' },
        { key: 'q1_place_availability', title: 'Availability', effect: 'place' },
        { key: 'q1_place_online', title: 'Online distribution', effect: 'place' },
      ],
    },
    {
      element: 'Promotion',
      activities: [
        { key: 'q1_promo_mass', title: 'Traditional mass media TV/radio', effect: 'promo' },
        { key: 'q1_promo_social', title: 'Social media advertising', effect: 'promo' },
        { key: 'q1_promo_sales', title: 'Sales promotions', effect: 'promo' },
        { key: 'q1_promo_influencers', title: 'Influencers', effect: 'promo' },
        { key: 'q1_promo_sampling', title: 'Sampling and demonstrations', effect: 'promo' },
        { key: 'q1_promo_outdoor', title: 'Outdoor advertising', effect: 'promo' },
      ],
    },
  ],
  2: [
    {
      element: 'Customer needs',
      activities: [
        { key: 'q2_needs_assessment', title: 'Needs assessment', effect: 'needs' },
        { key: 'q2_needs_segmentation', title: 'Segmentation', effect: 'needs' },
        { key: 'q2_needs_satisfaction', title: 'Satisfaction research', effect: 'needs' },
        { key: 'q2_needs_customisation', title: 'Customisation', effect: 'needs' },
        { key: 'q2_needs_feedback', title: 'Feedback', effect: 'needs' },
        { key: 'q2_needs_cocreation', title: 'Co-creation', effect: 'needs' },
      ],
    },
    {
      element: 'Cost to customer',
      activities: [
        { key: 'q2_cost_delivery', title: 'Reduce transaction and delivery costs', effect: 'cost' },
        { key: 'q2_cost_payments', title: 'Flexible payments', effect: 'cost' },
        { key: 'q2_cost_pricing', title: 'Customer-specific pricing', effect: 'cost' },
        { key: 'q2_cost_bundles', title: 'Bundles', effect: 'cost' },
      ],
    },
    {
      element: 'Convenience',
      activities: [
        { key: 'q2_conv_online', title: 'Online ordering', effect: 'convenience' },
        { key: 'q2_conv_delivery', title: 'Home delivery', effect: 'convenience' },
        { key: 'q2_conv_mobile', title: 'Mobile payments', effect: 'convenience' },
        { key: 'q2_conv_access', title: 'Service accessibility', effect: 'convenience' },
        { key: 'q2_conv_availability', title: 'Availability', effect: 'convenience' },
      ],
    },
    {
      element: 'Multidirectional communication',
      activities: [
        { key: 'q2_comm_crm', title: 'CRM', effect: 'comm' },
        { key: 'q2_comm_feedback', title: 'Feedback channels', effect: 'comm' },
        { key: 'q2_comm_social', title: 'Social engagement', effect: 'comm' },
        { key: 'q2_comm_communities', title: 'Communities', effect: 'comm' },
        { key: 'q2_comm_referrals', title: 'Referrals', effect: 'comm' },
        { key: 'q2_comm_personalised', title: 'Personalised communication', effect: 'comm' },
      ],
    },
  ],
  3: [
    {
      element: 'Retention & Loyalty',
      activities: [
        { key: 'q3_ret_tiers', title: 'Tiered loyalty programme', effect: 'retention' },
        { key: 'q3_ret_rewards', title: 'Repeat-purchase rewards', effect: 'retention' },
        { key: 'q3_ret_vip', title: 'Key account retention desk', effect: 'retention' },
        { key: 'q3_ret_bundles', title: 'Subscription & bundle lock-in', effect: 'retention' },
      ],
    },
    {
      element: 'Customer Activity & Engagement',
      activities: [
        { key: 'q3_eng_aipt', title: 'AIPT shortening reminders', effect: 'engagement' },
        { key: 'q3_eng_personalised', title: 'Personalised re-order nudges', effect: 'engagement' },
        { key: 'q3_eng_community', title: 'Brand community engagement', effect: 'engagement' },
      ],
    },
    {
      element: 'Defection Recovery',
      activities: [
        { key: 'q3_rec_atrisk', title: 'At-risk account outreach', effect: 'recovery' },
        { key: 'q3_rec_winback', title: 'Defected customer win-back offers', effect: 'recovery' },
        { key: 'q3_rec_service', title: 'Service recovery & care desk', effect: 'recovery' },
      ],
    },
  ],
  4: [
    {
      element: 'Survival & Margin Growth',
      activities: [
        { key: 'q4_val_crosssell', title: 'Cross-selling & beverage bundles', effect: 'margin' },
        { key: 'q4_val_premium', title: 'Premium product & segment investment', effect: 'margin' },
        { key: 'q4_val_survival', title: 'Cohort survival protection', effect: 'survival' },
      ],
    },
    {
      element: 'Portfolio & CLV Optimisation',
      activities: [
        { key: 'q4_opt_clv', title: 'CLV-guided budget reallocation', effect: 'clv' },
        { key: 'q4_opt_predictive', title: 'Predictive churn intervention', effect: 'survival' },
        { key: 'q4_opt_partners', title: 'High-equity B2B partnerships', effect: 'margin' },
      ],
    },
  ],
};

export const ACPL_ACQUISITION_CHANNELS = [
  { id: 'ch_social', name: 'Social media advertising', estCac: 80, maxAcq: 600, cost: 18000, impact: 'Est. CAC GH₵80 · Max Acquisition 600' },
  { id: 'ch_referrals', name: 'Referrals', estCac: 50, maxAcq: 300, cost: 12000, impact: 'Est. CAC GH₵50 · Max Acquisition 300' },
  { id: 'ch_sampling', name: 'Sampling', estCac: 100, maxAcq: 400, cost: 16000, impact: 'Est. CAC GH₵100 · Max Acquisition 400' },
  { id: 'ch_direct', name: 'Direct marketing', estCac: 120, maxAcq: 250, cost: 14000, impact: 'Est. CAC GH₵120 · Max Acquisition 250' },
  { id: 'ch_influencers', name: 'Influencers', estCac: 90, maxAcq: 500, cost: 18000, impact: 'Est. CAC GH₵90 · Max Acquisition 500' },
  { id: 'ch_retail', name: 'Retail promotions', estCac: 70, maxAcq: 450, cost: 15000, impact: 'Est. CAC GH₵70 · Max Acquisition 450' },
  { id: 'ch_corporate', name: 'Corporate partnerships', estCac: 150, maxAcq: 200, cost: 20000, impact: 'Est. CAC GH₵150 · Max Acquisition 200' },
];

export const ACPL_Q3_CUSTOMERS = [
  { name: 'Customer A', op: 30, fpd: '2 Jan.', lpd: '27 Jan.', n: 6, bfp: 1, alp: 4, aipt: 5, status: 'Active (Frequent)' },
  { name: 'Customer B', op: 30, fpd: '5 Jan.', lpd: '29 Jan.', n: 4, bfp: 4, alp: 2, aipt: 8, status: 'Active (Moderate)' },
  { name: 'Customer C', op: 30, fpd: '3 Jan.', lpd: '15 Jan.', n: 3, bfp: 2, alp: 16, aipt: 6, status: 'At Risk / Inactive (16d since last)' },
];

export const DEFAULT_DISTRACTOR_ELEMENTS = [
  {
    id: 'dist_payroll',
    quarter: '1',
    element: 'Payroll Tax Audit',
    activities: ['PAYE statutory filing', 'SSNIT reconciliation', 'Staff overtime ledger'],
  },
  {
    id: 'dist_furniture',
    quarter: '1',
    element: 'Office Furniture Leasing',
    activities: ['Boardroom chair procurement', 'Reception desk refurbishment'],
  },
  {
    id: 'dist_generator',
    quarter: '2',
    element: 'Generator Fuel & Maintenance',
    activities: ['Diesel bulk purchase', 'Standby plant servicing'],
  },
  {
    id: 'dist_depreciation',
    quarter: '2',
    element: 'Fixed Asset Depreciation',
    activities: ['Vehicle write-down schedule', 'Factory machinery valuation'],
  },
  {
    id: 'dist_pest',
    quarter: '3',
    element: 'Warehouse Pest Control',
    activities: ['Quarterly fumigation', 'Loading bay inspection'],
  },
  {
    id: 'dist_catering',
    quarter: '4',
    element: 'Executive Boardroom Catering',
    activities: ['Quarterly lunch packs', 'Conference refreshment service'],
  },
];

export const ACPL_CASE_QUESTIONS = {
  1: [
    {
      id: 'acpl_q1_gp',
      label: 'Baseline Gross Profit',
      prompt: 'From the ACPL Business Case baseline (Selling price GH₵10, Variable unit cost GH₵6, Company sales volume 80,000 units), calculate ACPL’s baseline Gross Profit (GH₵).',
      unit: 'GH₵',
      expected: 320000,
      tolerance: 1,
    },
    {
      id: 'acpl_q1_ms',
      label: 'Baseline Value Market Share',
      prompt: 'ACPL generated GH₵800,000 in sales out of a total market value of GH₵5,000,000. Calculate ACPL’s Value Market Share (%).',
      unit: '%',
      expected: 16,
      tolerance: 0.1,
    },
  ],
  2: [
    {
      id: 'acpl_q2_car',
      label: 'Customer Acquisition Rate (CAR)',
      prompt: 'If ACPL engages a target prospect population of 5,000 and converts 900 into new customers, calculate the Customer Acquisition Rate (%).',
      unit: '%',
      expected: 18,
      tolerance: 0.1,
    },
    {
      id: 'acpl_q2_cac',
      label: 'Customer Acquisition Cost (CAC)',
      prompt: 'If ACPL spends GH₵72,000 on acquisition to acquire 900 new customers, calculate the Customer Acquisition Cost (GH₵).',
      unit: 'GH₵',
      expected: 80,
      tolerance: 0.5,
    },
  ],
  3: [
    {
      id: 'acpl_q3_aipt_a',
      label: 'Customer A — AIPT (days)',
      prompt: 'Using Customer A’s 30-day record (OP = 30, FPD = 2 Jan., LPD = 27 Jan., N = 6, BFP = 1, ALP = 4), calculate Customer A’s Average Interpurchase Time (AIPT in days).',
      unit: 'days',
      expected: 5,
      tolerance: 0.1,
    },
    {
      id: 'acpl_q3_aipt_b',
      label: 'Customer B — AIPT (days)',
      prompt: 'Using Customer B’s 30-day record (OP = 30, FPD = 5 Jan., LPD = 29 Jan., N = 4, BFP = 4, ALP = 2), calculate Customer B’s AIPT (days).',
      unit: 'days',
      expected: 8,
      tolerance: 0.1,
    },
    {
      id: 'acpl_q3_aipt_c',
      label: 'Customer C — AIPT (days)',
      prompt: 'Using Customer C’s 30-day record (OP = 30, FPD = 3 Jan., LPD = 15 Jan., N = 3, BFP = 2, ALP = 16), calculate Customer C’s AIPT (days).',
      unit: 'days',
      expected: 6,
      tolerance: 0.1,
    },
  ],
  4: [
    {
      id: 'acpl_q4_sr2',
      label: 'Year 2 Cumulative Survival Rate (SR2)',
      prompt: 'A customer cohort has a Year 1 Survival Rate (SR1) of 0.80 and a Year 2 Retention Rate (RR2) of 0.75. Compute the Year 2 Cumulative Survival Rate (SR2 as a decimal).',
      unit: '',
      expected: 0.6,
      tolerance: 0.02,
    },
    {
      id: 'acpl_q4_clv',
      label: 'Customer Lifetime Value (CLV)',
      prompt: 'Given Gross Margin = GH₵400, Retention Rate = 0.80, Discount Rate = 0.10, and CAC = GH₵80, calculate CLV (GH₵) using M × r ÷ (1 + d − r) − CAC.',
      unit: 'GH₵',
      expected: 986.67,
      tolerance: 1.5,
    },
  ],
};

// Combines real Marketing Elements for the quarter + built-in distractors + Admin-added distractors
export function getQuarterElementGroups(quarter, adminDistractors = []) {
  const stage = acplStage(quarter);
  const realGroups = (ACPL_ELEMENTS_BY_QUARTER[stage] || []).map((g) => ({
    ...g,
    isDistractor: false,
  }));

  const combinedDistractors = [
    ...DEFAULT_DISTRACTOR_ELEMENTS,
    ...(Array.isArray(adminDistractors) ? adminDistractors : []),
  ]
    .filter((d) => d && d.element && (String(d.quarter) === String(stage) || String(d.quarter) === 'ALL'))
    .map((d, idx) => {
      const slug = String(d.id || d.element).toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const acts = Array.isArray(d.activities) && d.activities.length > 0
        ? d.activities
        : [`${d.element} review`, `${d.element} allocation`];
      return {
        element: d.element,
        isDistractor: true,
        activities: acts.map((title, ai) => ({
          key: `dist_${stage}_${slug}_${idx}_${ai}`,
          title: String(title),
          effect: 'distractor',
        })),
      };
    });

  // Interleave distractors among real elements so the student must genuinely identify the right ones
  const mixed = [];
  const maxLen = Math.max(realGroups.length, combinedDistractors.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (i < realGroups.length) mixed.push(realGroups[i]);
    if (i < combinedDistractors.length) mixed.push(combinedDistractors[i]);
  }
  return mixed;
}

export function allAcplActivitiesForQuarter(quarter) {
  const groups = ACPL_ELEMENTS_BY_QUARTER[acplStage(quarter)] || [];
  return groups.flatMap((g) => g.activities.map((a) => ({ ...a, element: g.element })));
}

export function findAcplActivityTitle(key) {
  for (const q of [1, 2, 3, 4]) {
    const found = allAcplActivitiesForQuarter(q).find((a) => a.key === key);
    if (found) return found.title;
  }
  return key;
}

export function emptyAcplDecisions() {
  return {
    selectedElements: [],
    selectedActivities: [],
    activityBudgets: {},
    selectedChannels: [],
    caseAnswers: {},
    caseVerified: {},
    rationale: '',
  };
}

export function initialAcplState() {
  return {
    currentRound: 1,
    roundsHistory: [{ ...ACPL_BASELINE }],
    roundDecisions: emptyAcplDecisions(),
  };
}

export function normalizeAcplState(val) {
  if (!val || typeof val !== 'object') return initialAcplState();
  const base = initialAcplState();
  const roundsHistory = Array.isArray(val.roundsHistory) && val.roundsHistory.length > 0
    ? val.roundsHistory
    : base.roundsHistory;
  const currentRound = Number.isFinite(Number(val.currentRound)) && Number(val.currentRound) >= 1
    ? Number(val.currentRound)
    : roundsHistory.length;
  const rawD = val.roundDecisions && typeof val.roundDecisions === 'object' ? val.roundDecisions : {};
  const selectedActivities = Array.isArray(rawD.selectedActivities) ? rawD.selectedActivities : [];
  const activityBudgets = {};
  for (const k of selectedActivities) {
    activityBudgets[k] = Math.max(0, Number(rawD.activityBudgets?.[k] || 0));
  }
  return {
    currentRound,
    roundsHistory,
    roundDecisions: {
      selectedElements: Array.isArray(rawD.selectedElements) ? [...rawD.selectedElements] : [],
      selectedActivities,
      activityBudgets,
      selectedChannels: Array.isArray(rawD.selectedChannels) ? [...rawD.selectedChannels] : [],
      caseAnswers: rawD.caseAnswers && typeof rawD.caseAnswers === 'object' ? { ...rawD.caseAnswers } : {},
      caseVerified: rawD.caseVerified && typeof rawD.caseVerified === 'object' ? { ...rawD.caseVerified } : {},
      rationale: typeof rawD.rationale === 'string' ? rawD.rationale : '',
    },
  };
}

export function toggleAcplElement(state, elementName, adminDistractors = []) {
  const s = normalizeAcplState(state);
  const d = s.roundDecisions;
  const exists = d.selectedElements.includes(elementName);
  const nextElements = exists
    ? d.selectedElements.filter((e) => e !== elementName)
    : [...d.selectedElements, elementName];

  // If deselected, also remove any activities belonging to that element
  let nextActivities = d.selectedActivities;
  const nextBudgets = { ...d.activityBudgets };
  if (exists) {
    const grp = getQuarterElementGroups(s.currentRound, adminDistractors).find((g) => g.element === elementName);
    const keysToRemove = new Set((grp?.activities || []).map((a) => a.key));
    nextActivities = d.selectedActivities.filter((k) => !keysToRemove.has(k));
    for (const k of keysToRemove) delete nextBudgets[k];
  }

  return {
    ...s,
    roundDecisions: {
      ...d,
      selectedElements: nextElements,
      selectedActivities: nextActivities,
      activityBudgets: nextBudgets,
    },
  };
}

export function totalAcplBudget(decisions = {}) {
  const actSum = Object.values(decisions.activityBudgets || {}).reduce((s, v) => s + Math.max(0, Number(v) || 0), 0);
  const chanSum = (decisions.selectedChannels || []).reduce((s, id) => {
    const ch = ACPL_ACQUISITION_CHANNELS.find((c) => c.id === id);
    return s + (ch ? ch.cost : 0);
  }, 0);
  return actSum + chanSum;
}

export function toggleAcplActivity(state, key) {
  const s = normalizeAcplState(state);
  const d = s.roundDecisions;
  const exists = d.selectedActivities.includes(key);
  const nextSelected = exists
    ? d.selectedActivities.filter((k) => k !== key)
    : [...d.selectedActivities, key];
  const nextBudgets = { ...d.activityBudgets };
  if (exists) delete nextBudgets[key];
  else if (nextBudgets[key] === undefined) nextBudgets[key] = 0;

  return {
    ...s,
    roundDecisions: { ...d, selectedActivities: nextSelected, activityBudgets: nextBudgets },
  };
}

export function setAcplActivityBudget(state, key, rawAmount) {
  const s = normalizeAcplState(state);
  const amount = Math.max(0, Math.round(Number(rawAmount) || 0));
  const nextSelected = s.roundDecisions.selectedActivities.includes(key)
    ? s.roundDecisions.selectedActivities
    : [...s.roundDecisions.selectedActivities, key];
  return {
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      selectedActivities: nextSelected,
      activityBudgets: { ...s.roundDecisions.activityBudgets, [key]: amount },
    },
  };
}

export function toggleAcplChannel(state, id) {
  const s = normalizeAcplState(state);
  const cur = s.roundDecisions.selectedChannels;
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  return { ...s, roundDecisions: { ...s.roundDecisions, selectedChannels: next } };
}

export function resetAcplBudget(state) {
  const s = normalizeAcplState(state);
  const zeroed = {};
  for (const k of s.roundDecisions.selectedActivities) zeroed[k] = 0;
  return {
    ...s,
    roundDecisions: { ...s.roundDecisions, activityBudgets: zeroed, selectedChannels: [] },
  };
}

export function resetAcplGame() {
  return initialAcplState();
}

// Dynamic ACPL 4-Quarter response engine (NC = K(1 - exp(-B/S)) + carryover + external events + element scoring)
export function executeAcplQuarter(state, maxQuarters = ACPL_MAX_QUARTERS, adminDistractors = []) {
  const s = normalizeAcplState(state);
  const q = s.currentRound;
  if (q > maxQuarters) return s;

  const qMeta = getAcplQuarterMeta(q);
  const budget = totalAcplBudget(s.roundDecisions);
  if (budget > qMeta.budgetCeiling) return s;

  const prev = s.roundsHistory[s.roundsHistory.length - 1] || ACPL_BASELINE;
  const d = s.roundDecisions;
  const acts = allAcplActivitiesForQuarter(q);

  // Evaluate selected Marketing Elements (real vs. distractor)
  const allGroups = getQuarterElementGroups(q, adminDistractors);
  const realNames = allGroups.filter((g) => !g.isDistractor).map((g) => g.element);
  const distractorNames = new Set(allGroups.filter((g) => g.isDistractor).map((g) => g.element));
  const chosenElements = d.selectedElements || [];
  const correctElements = chosenElements.filter((e) => realNames.includes(e));
  const wrongElements = chosenElements.filter((e) => distractorNames.has(e));
  const missedElements = realNames.filter((e) => !chosenElements.includes(e));
  const elementScore = realNames.length
    ? Math.max(0, Math.round(((correctElements.length - wrongElements.length) / realNames.length) * 100))
    : 100;
  const distractorPenaltyFactor = Math.pow(0.88, wrongElements.length);

  const spendByEffect = {};
  for (const a of acts) {
    spendByEffect[a.effect] = (spendByEffect[a.effect] || 0) + Number(d.activityBudgets[a.key] || 0);
  }
  const channelSpend = (d.selectedChannels || []).reduce((sum, id) => {
    const ch = ACPL_ACQUISITION_CHANNELS.find((c) => c.id === id);
    return sum + (ch ? ch.cost : 0);
  }, 0);

  // External events modifiers by quarter
  const competitorPriceDrag = q === 1 ? 0.96 : 1.0;
  const adCostInflation = q === 2 ? 1.2 : 1.0;
  const rivalLoyaltyDrag = q === 3 ? -2.2 : 0;
  const opsCostLift = q >= 4 ? 1.08 : 1.0;

  // Diminishing-returns acquisition: NC = K * (1 - exp(-B / S))
  const acqSpend =
    (spendByEffect.promo || 0) +
    (spendByEffect.place || 0) * 0.5 +
    (spendByEffect.comm || 0) * 0.6 +
    (spendByEffect.convenience || 0) * 0.4 +
    channelSpend;
  const K = 600 + (d.selectedChannels?.length || 0) * 140;
  const S = 32000 * adCostInflation;
  const newCustomers = Math.max(40, Math.round(K * (1 - Math.exp(-acqSpend / S)) * competitorPriceDrag * distractorPenaltyFactor));

  // Retention & Defection dynamics
  const retSpend =
    (spendByEffect.retention || 0) +
    (spendByEffect.engagement || 0) * 0.8 +
    (spendByEffect.recovery || 0) * 0.9 +
    (spendByEffect.needs || 0) * 0.5 +
    (spendByEffect.product || 0) * 0.4 +
    (spendByEffect.survival || 0) * 0.85;

  let retentionRate = 82.0 + 13.5 * (1 - Math.exp(-retSpend / 55000)) + rivalLoyaltyDrag;
  retentionRate = Number(Math.min(96.5, Math.max(70.0, retentionRate)).toFixed(1));
  const defectionRate = Number((100 - retentionRate).toFixed(1));

  const retainedCustomers = Math.round(prev.activeCustomers * (retentionRate / 100));
  const defectedCustomers = Math.max(0, prev.activeCustomers - retainedCustomers);
  const activeCustomers = retainedCustomers + newCustomers;

  // AIPT & P(Active)
  const aiptReduction = 0.95 * (1 - Math.exp(-((spendByEffect.engagement || 0) + (spendByEffect.convenience || 0)) / 45000));
  const aipt = Number(Math.max(1.8, 3.0 - aiptReduction).toFixed(2));
  const pActive = Number(Math.min(0.96, Math.max(0.68, retentionRate / 100)).toFixed(2));

  // CAC & CAR
  const prospectPool = 5000;
  const car = Number(((newCustomers / prospectPool) * 100).toFixed(1));
  const effectiveAcqOutlay = Math.max(1000, acqSpend || budget * 0.5 || 15000);
  const cac = Number((effectiveAcqOutlay / Math.max(1, newCustomers)).toFixed(1));

  // Volume, Revenue, Market Share & Profit
  const priceReduceSpend = spendByEffect.price_reduce || 0;
  const priceIncreaseSpend = spendByEffect.price_increase || 0;
  const priceMaintainSpend = spendByEffect.price_maintain || 0;
  const pricePromoSpend = spendByEffect.price || 0;
  const priceVolumeFactor =
    1 +
    (pricePromoSpend > 0 ? 0.04 : 0) +
    Math.min(0.08, (priceReduceSpend / 30000) * 0.06) +
    Math.min(0.02, (priceMaintainSpend / 30000) * 0.01) -
    Math.min(0.06, (priceIncreaseSpend / 30000) * 0.04);
  const unitsPerCustomer = Number((52 + (spendByEffect.product || 0) / 8000 + (spendByEffect.margin || 0) / 9000).toFixed(1));
  const companyVolume = Math.round(activeCustomers * unitsPerCustomer * priceVolumeFactor * competitorPriceDrag);
  const marginLift = ((spendByEffect.margin || 0) + (spendByEffect.brand || 0)) / 40000;
  const priceDelta =
    Math.min(1.5, (priceIncreaseSpend / 30000) * 0.8) -
    Math.min(1.2, (priceReduceSpend / 30000) * 0.6);
  const sellingPrice = Number(Math.max(7.5, 10 + marginLift * 0.8 + priceDelta).toFixed(2));
  const variableCost = Number((6 * opsCostLift).toFixed(2));
  const revenue = Math.round(companyVolume * sellingPrice);
  const cogs = Math.round(companyVolume * variableCost);
  const grossProfit = revenue - cogs;
  const netProfit = Math.round(grossProfit - budget);

  const marketValue = Math.round((prev.marketValue || 5000000) * 1.07);
  const marketVolume = Math.round((prev.marketVolume || 500000) * 1.07);
  const marketShare = Number(Math.min(45, (revenue / marketValue) * 100).toFixed(1));
  const marketShareVolume = Number(Math.min(45, (companyVolume / marketVolume) * 100).toFixed(1));
  const salesGrowth = prev.revenue > 0 ? Number((((revenue - prev.revenue) / prev.revenue) * 100).toFixed(2)) : 0;
  const marketingExpRatio = revenue > 0 ? Number(((budget / revenue) * 100).toFixed(2)) : 0;
  const outlets = Math.round((prev.outlets || 150) + (spendByEffect.place || 0) / 1400);

  // Survival & CLV
  const survivalRate = Number((retentionRate / 100).toFixed(2));
  const quarterlyMarginPerCustomer = Math.max(80, Math.round(grossProfit / Math.max(1, activeCustomers)));
  const rDec = retentionRate / 100;
  const clv = Math.round((quarterlyMarginPerCustomer * rDec) / (1 + 0.08 - rDec) - cac);
  const customerEquity = Math.round(clv * activeCustomers);

  const result = {
    round: q,
    label: `Quarter ${q} (Q${q})`,
    budget,
    departmentBudgets: { ...d.activityBudgets },
    activeInitiatives: [...(d.selectedChannels || [])],
    rationale: String(d.rationale || '').trim(),
    elementAudit: {
      correctElements,
      missedElements,
      wrongElements,
      elementScore,
    },
    marketVolume,
    marketValue,
    companyVolume,
    revenue,
    marketShare,
    marketShareVolume,
    sellingPrice,
    variableCost,
    grossProfit,
    netProfit,
    salesGrowth,
    marketingExpRatio,
    activeCustomers,
    outlets,
    newCustomers,
    defectedCustomers,
    car,
    cac,
    retentionRate,
    defectionRate,
    aipt,
    pActive,
    survivalRate,
    clv,
    customerEquity,
  };

  return {
    ...s,
    currentRound: q + 1,
    roundsHistory: [...s.roundsHistory, result],
    roundDecisions: emptyAcplDecisions(),
  };
}
