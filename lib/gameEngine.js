export const DEFAULT_MAX_ROUND_BUDGET = 150000;
export const MAX_ACTIVE_DEPARTMENTS = 5;

export const DEPARTMENT_CATALOG = [
  {
    key: 'acquisitionBudget',
    title: 'Targeted Paid Acquisition',
    subtitle: 'Drives top-of-funnel leads and new customer growth.',
    effect: 'acquisition',
  },
  {
    key: 'retentionBudget',
    title: 'Loyalty & Retention Programmes',
    subtitle: 'Directly protects your customer base against defection.',
    effect: 'retention',
  },
  {
    key: 'careBudget',
    title: 'Customer Service Desk',
    subtitle: 'Enhances satisfaction scores and shortens AIPT.',
    effect: 'care',
  },
  {
    key: 'socialBudget',
    title: 'Social Media Community & Content',
    subtitle: 'Drives viral organic word-of-mouth and lowers CAC.',
    effect: 'social',
  },
  {
    key: 'brandBudget',
    title: 'Brand & PR Communications',
    subtitle: 'Builds long-term brand equity, trust, and pricing power.',
    effect: 'brand',
  },
  {
    key: 'productBudget',
    title: 'Product & Experience R&D',
    subtitle: 'Improves product quality and lifts gross margin per customer.',
    effect: 'product',
  },
  {
    key: 'partnershipsBudget',
    title: 'Sales & Channel Partnerships',
    subtitle: 'Expands distribution via B2B and affiliate partner channels.',
    effect: 'partnerships',
  },
  {
    key: 'analyticsBudget',
    title: 'CRM & Data Analytics',
    subtitle: 'Sharpens customer targeting efficiency and retention insight.',
    effect: 'analytics',
  },
];

export const STRATEGIC_INITIATIVES = [
  {
    id: 'vip_tier',
    name: 'Tiered VIP Loyalty Club',
    cost: 25000,
    description: 'Introduces tiered traveller badges, exclusive airport lounge access, and repeat booking rewards.',
    impact: '+9% Retention, +14% Wallet Share',
  },
  {
    id: 'referral_rewards',
    name: 'Traveller Referral Engine',
    cost: 15000,
    description: 'Rewards existing customers with travel credits when friends book their first tour.',
    impact: '-25% CAC, +40,000 Organic Reach',
  },
  {
    id: 'post_trip_nurture',
    name: 'Post-Trip Re-engagement Sequence',
    cost: 12000,
    description: 'Automated itinerary memories and seasonal destination recommendations.',
    impact: 'Reduces AIPT from 3.0 to 2.2 months',
  },
  {
    id: 'curated_addons',
    name: 'Curated Add-on Experience Bundling',
    cost: 18000,
    description: 'Cross-sells airport transfers, local cooking classes, and photography packages.',
    impact: '+GH₵85 Gross Margin per booking',
  },
  {
    id: 'concierge_desk',
    name: 'Dedicated 24/7 Concierge Care',
    cost: 20000,
    description: 'Direct WhatsApp/phone support for on-the-ground traveller enquiries.',
    impact: 'Satisfaction 85 -> 93, P(Active) +10%',
  },
];

export const INITIAL_ROUNDS = [
  {
    round: 0,
    label: 'Baseline (Pre-Simulation)',
    budget: 0,
    acquisitionBudget: 135000,
    retentionBudget: 20000,
    careBudget: 15000,
    socialBudget: 30000,
    departmentBudgets: {
      acquisitionBudget: 135000,
      retentionBudget: 20000,
      careBudget: 15000,
      socialBudget: 30000,
    },
    activeInitiatives: [],
    marketShare: 16.0,
    revenue: 4000000,
    cac: 75.0,
    retentionRate: 83.3,
    clv: 1956,
    activeCustomers: 1350,
    netProfit: 520000,
  },
];

export function emptyDecisions() {
  return {
    selectedDepartments: [],
    customDepartments: [],
    departmentBudgets: {},
    acquisitionBudget: 0,
    retentionBudget: 0,
    careBudget: 0,
    socialBudget: 0,
    selectedInitiatives: [],
    rationale: '',
  };
}

export function initialGameState() {
  return {
    currentRound: 1,
    roundsHistory: INITIAL_ROUNDS.map((r) => ({
      ...r,
      activeInitiatives: [...r.activeInitiatives],
    })),
    roundDecisions: emptyDecisions(),
    maxRoundBudget: DEFAULT_MAX_ROUND_BUDGET,
  };
}

export function normalizeGameState(value) {
  if (!value || typeof value !== 'object') {
    return initialGameState();
  }
  const base = initialGameState();
  const rawDecisions = value.roundDecisions && typeof value.roundDecisions === 'object'
    ? value.roundDecisions
    : {};
  const roundsHistory = Array.isArray(value.roundsHistory) && value.roundsHistory.length > 0
    ? value.roundsHistory
    : base.roundsHistory;
  const maxRoundBudget = Number.isFinite(Number(value.maxRoundBudget)) && Number(value.maxRoundBudget) >= 1000
    ? Number(value.maxRoundBudget)
    : DEFAULT_MAX_ROUND_BUDGET;
  const currentRound = Number.isFinite(Number(value.currentRound)) && Number(value.currentRound) >= 1
    ? Number(value.currentRound)
    : roundsHistory.length;

  const customDepartments = Array.isArray(rawDecisions.customDepartments)
    ? rawDecisions.customDepartments
    : [];

  const rawMap = rawDecisions.departmentBudgets && typeof rawDecisions.departmentBudgets === 'object'
    ? { ...rawDecisions.departmentBudgets }
    : {};

  // Backward-compatible hydration from legacy 4 fields if present
  for (const k of ['acquisitionBudget', 'retentionBudget', 'careBudget', 'socialBudget']) {
    if (rawMap[k] === undefined && Number(rawDecisions[k] || 0) > 0) {
      rawMap[k] = Math.max(0, Number(rawDecisions[k] || 0));
    }
  }

  let selectedDepartments = Array.isArray(rawDecisions.selectedDepartments)
    ? rawDecisions.selectedDepartments.slice(0, MAX_ACTIVE_DEPARTMENTS)
    : Object.keys(rawMap).filter((k) => Number(rawMap[k] || 0) > 0).slice(0, MAX_ACTIVE_DEPARTMENTS);

  // Clean budget map to only keep non-negative numbers for selected departments
  const departmentBudgets = {};
  for (const k of selectedDepartments) {
    departmentBudgets[k] = Math.max(0, Number(rawMap[k] || 0));
  }

  return {
    currentRound,
    roundsHistory,
    roundDecisions: {
      selectedDepartments,
      customDepartments,
      departmentBudgets,
      acquisitionBudget: departmentBudgets.acquisitionBudget || 0,
      retentionBudget: departmentBudgets.retentionBudget || 0,
      careBudget: departmentBudgets.careBudget || 0,
      socialBudget: departmentBudgets.socialBudget || 0,
      selectedInitiatives: Array.isArray(rawDecisions.selectedInitiatives)
        ? [...rawDecisions.selectedInitiatives]
        : [],
      rationale: typeof rawDecisions.rationale === 'string' ? rawDecisions.rationale : '',
    },
    maxRoundBudget,
  };
}

export function totalBudget(decisions = {}) {
  const deptMap = decisions.departmentBudgets && typeof decisions.departmentBudgets === 'object'
    ? decisions.departmentBudgets
    : {
        acquisitionBudget: decisions.acquisitionBudget || 0,
        retentionBudget: decisions.retentionBudget || 0,
        careBudget: decisions.careBudget || 0,
        socialBudget: decisions.socialBudget || 0,
      };

  const deptTotal = Object.values(deptMap).reduce((acc, v) => acc + Math.max(0, Number(v || 0)), 0);
  const initCost = (decisions.selectedInitiatives || []).reduce((acc, id) => {
    const init = STRATEGIC_INITIATIVES.find((i) => i.id === id);
    return acc + (init ? init.cost : 0);
  }, 0);
  return deptTotal + initCost;
}

export function toggleDepartment(state, key) {
  const s = normalizeGameState(state);
  const cur = s.roundDecisions.selectedDepartments;
  const exists = cur.includes(key);
  if (!exists && cur.length >= MAX_ACTIVE_DEPARTMENTS) {
    return s;
  }
  const nextSelected = exists ? cur.filter((k) => k !== key) : [...cur, key];
  const nextBudgets = { ...s.roundDecisions.departmentBudgets };
  if (exists) {
    delete nextBudgets[key];
  } else if (nextBudgets[key] === undefined) {
    nextBudgets[key] = 0;
  }
  return normalizeGameState({
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      selectedDepartments: nextSelected,
      departmentBudgets: nextBudgets,
    },
  });
}

export function addCustomDepartment(state, title) {
  const clean = String(title || '').trim();
  if (!clean) return state;
  const s = normalizeGameState(state);
  if (s.roundDecisions.selectedDepartments.length >= MAX_ACTIVE_DEPARTMENTS) return s;

  const key = `custom_${Date.now().toString(36)}`;
  const newDept = {
    key,
    title: clean,
    subtitle: 'Custom departmental budget allocation.',
    effect: 'balanced',
  };
  return normalizeGameState({
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      customDepartments: [...s.roundDecisions.customDepartments, newDept],
      selectedDepartments: [...s.roundDecisions.selectedDepartments, key],
      departmentBudgets: {
        ...s.roundDecisions.departmentBudgets,
        [key]: 0,
      },
    },
  });
}

export function setDepartmentBudget(state, key, amount) {
  const s = normalizeGameState(state);
  const parsed = Math.max(0, Number(amount) || 0);
  return normalizeGameState({
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      departmentBudgets: {
        ...s.roundDecisions.departmentBudgets,
        [key]: parsed,
      },
    },
  });
}

export function toggleInitiative(state, id) {
  const s = normalizeGameState(state);
  const current = s.roundDecisions.selectedInitiatives;
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [...current, id];
  return {
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      selectedInitiatives: next,
    },
  };
}

export function executeRound(state, maxRounds = null) {
  const s = normalizeGameState(state);
  const completedCount = s.roundsHistory.filter((r) => r.round > 0).length;
  if (maxRounds && completedCount >= maxRounds) {
    return s;
  }
  const budget = totalBudget(s.roundDecisions);
  if (budget > s.maxRoundBudget) {
    return s;
  }

  const prevRound = s.roundsHistory[s.roundsHistory.length - 1] || INITIAL_ROUNDS[0];
  const d = s.roundDecisions;
  const deptMap = d.departmentBudgets || {};
  const selected = d.selectedInitiatives || [];

  const acqSpend = Number(deptMap.acquisitionBudget || 0);
  const retSpend = Number(deptMap.retentionBudget || 0);
  const careSpend = Number(deptMap.careBudget || 0);
  const socialSpend = Number(deptMap.socialBudget || 0);
  const brandSpend = Number(deptMap.brandBudget || 0);
  const productSpend = Number(deptMap.productBudget || 0);
  const partnerSpend = Number(deptMap.partnershipsBudget || 0);
  const analyticsSpend = Number(deptMap.analyticsBudget || 0);
  const customSpend = (d.customDepartments || []).reduce(
    (sum, cd) => sum + Number(deptMap[cd.key] || 0),
    0
  );

  const hasVip = selected.includes('vip_tier');
  const hasReferral = selected.includes('referral_rewards');
  const hasAddons = selected.includes('curated_addons');
  const hasConcierge = selected.includes('concierge_desk');

  let newRetention =
    83.3 +
    (retSpend / 20000) * 2.5 +
    (careSpend / 25000) * 1.4 +
    (analyticsSpend / 25000) * 1.6 +
    (customSpend / 40000) * 1.0 +
    (hasVip ? 8.5 : 0) +
    (hasConcierge ? 3.0 : 0);
  newRetention = Math.min(96.0, Math.max(65.0, Number(newRetention.toFixed(1))));

  let baseCac =
    75.0 -
    (hasReferral ? 22.0 : 0) -
    (socialSpend / 25000) * 5.0 -
    (brandSpend / 30000) * 4.0 -
    (analyticsSpend / 30000) * 3.0;
  baseCac = Math.max(38.0, Number(baseCac.toFixed(1)));

  const growthSpend = acqSpend + partnerSpend * 0.9 + customSpend * 0.5;
  const newAcquisitions = Math.round(growthSpend / baseCac);

  const retainedFromPrev = Math.round(prevRound.activeCustomers * (newRetention / 100));
  const newTotalActiveCustomers = retainedFromPrev + newAcquisitions;

  const baseMargin =
    650 +
    (hasAddons ? 85 : 0) +
    Math.round((productSpend / 25000) * 35) +
    Math.round((brandSpend / 30000) * 20);
  const newRevenue = Math.round(newTotalActiveCustomers * (baseMargin * 1.6));
  const newMarketShare = Number(((newRevenue / 26000000) * 100).toFixed(1));

  const rDec = newRetention / 100;
  const clv = Math.round((baseMargin * rDec) / (1 + 0.10 - rDec) - baseCac);

  const operatingExpenses = budget + newTotalActiveCustomers * 120;
  const grossProfit = newTotalActiveCustomers * baseMargin;
  const netProfit = Math.round(grossProfit - operatingExpenses);

  const newRoundResult = {
    round: s.currentRound,
    label: `Round ${s.currentRound} (Year ${s.currentRound})`,
    budget,
    acquisitionBudget: acqSpend,
    retentionBudget: retSpend,
    careBudget: careSpend,
    socialBudget: socialSpend,
    departmentBudgets: { ...deptMap },
    customDepartments: [...(d.customDepartments || [])],
    activeInitiatives: [...selected],
    rationale: String(d.rationale || '').trim(),
    marketShare: newMarketShare,
    revenue: newRevenue,
    cac: baseCac,
    retentionRate: newRetention,
    clv,
    activeCustomers: newTotalActiveCustomers,
    netProfit,
  };

  return {
    ...s,
    currentRound: s.currentRound + 1,
    roundsHistory: [...s.roundsHistory, newRoundResult],
    roundDecisions: emptyDecisions(),
  };
}

export function resetBudget(state) {
  const s = normalizeGameState(state);
  const zeroed = {};
  for (const k of s.roundDecisions.selectedDepartments) {
    zeroed[k] = 0;
  }
  return normalizeGameState({
    ...s,
    roundDecisions: {
      ...s.roundDecisions,
      departmentBudgets: zeroed,
      selectedInitiatives: [],
    },
  });
}

export function resetGame(state) {
  const maxRoundBudget =
    state && Number.isFinite(Number(state.maxRoundBudget)) && Number(state.maxRoundBudget) >= 1000
      ? Number(state.maxRoundBudget)
      : DEFAULT_MAX_ROUND_BUDGET;
  return {
    ...initialGameState(),
    maxRoundBudget,
  };
}
