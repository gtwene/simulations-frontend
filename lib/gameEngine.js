export const DEFAULT_MAX_ROUND_BUDGET = 150000;

export const STRATEGIC_INITIATIVES = [
  {
    id: 'vip_tier',
    name: 'Tiered VIP Loyalty Club',
    cost: 25000,
    description: 'Introduces tiered traveler badges, exclusive airport lounge access, and repeat booking rewards.',
    impact: '+9% Retention, +14% Wallet Share',
  },
  {
    id: 'referral_rewards',
    name: 'Traveler Referral Engine',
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
    description: 'Direct WhatsApp/phone support for on-the-ground traveler inquiries.',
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
    acquisitionBudget: 0,
    retentionBudget: 0,
    careBudget: 0,
    socialBudget: 0,
    selectedInitiatives: [],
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

  return {
    currentRound,
    roundsHistory,
    roundDecisions: {
      acquisitionBudget: Math.max(0, Number(rawDecisions.acquisitionBudget || 0)),
      retentionBudget: Math.max(0, Number(rawDecisions.retentionBudget || 0)),
      careBudget: Math.max(0, Number(rawDecisions.careBudget || 0)),
      socialBudget: Math.max(0, Number(rawDecisions.socialBudget || 0)),
      selectedInitiatives: Array.isArray(rawDecisions.selectedInitiatives)
        ? [...rawDecisions.selectedInitiatives]
        : [],
    },
    maxRoundBudget,
  };
}

export function totalBudget(decisions = {}) {
  const acq = Number(decisions.acquisitionBudget || 0);
  const ret = Number(decisions.retentionBudget || 0);
  const care = Number(decisions.careBudget || 0);
  const soc = Number(decisions.socialBudget || 0);
  const initCost = (decisions.selectedInitiatives || []).reduce((acc, id) => {
    const init = STRATEGIC_INITIATIVES.find((i) => i.id === id);
    return acc + (init ? init.cost : 0);
  }, 0);
  return acq + ret + care + soc + initCost;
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

export function executeRound(state) {
  const s = normalizeGameState(state);
  const budget = totalBudget(s.roundDecisions);
  if (budget > s.maxRoundBudget) {
    return s;
  }

  const prevRound = s.roundsHistory[s.roundsHistory.length - 1] || INITIAL_ROUNDS[0];
  const d = s.roundDecisions;
  const selected = d.selectedInitiatives || [];

  const hasVip = selected.includes('vip_tier');
  const hasReferral = selected.includes('referral_rewards');
  const hasAddons = selected.includes('curated_addons');
  const hasConcierge = selected.includes('concierge_desk');

  let newRetention =
    83.3 +
    (Number(d.retentionBudget || 0) / 20000) * 2.5 +
    (hasVip ? 8.5 : 0) +
    (hasConcierge ? 3.0 : 0);
  newRetention = Math.min(96.0, Math.max(65.0, Number(newRetention.toFixed(1))));

  let baseCac =
    75.0 -
    (hasReferral ? 22.0 : 0) -
    (Number(d.socialBudget || 0) / 25000) * 5.0;
  baseCac = Math.max(38.0, Number(baseCac.toFixed(1)));
  const newAcquisitions = Math.round(Number(d.acquisitionBudget || 0) / baseCac);

  const retainedFromPrev = Math.round(prevRound.activeCustomers * (newRetention / 100));
  const newTotalActiveCustomers = retainedFromPrev + newAcquisitions;

  const baseMargin = 650 + (hasAddons ? 85 : 0);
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
    acquisitionBudget: Number(d.acquisitionBudget || 0),
    retentionBudget: Number(d.retentionBudget || 0),
    careBudget: Number(d.careBudget || 0),
    socialBudget: Number(d.socialBudget || 0),
    activeInitiatives: [...selected],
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
  };
}

export function resetBudget(state) {
  const s = normalizeGameState(state);
  return {
    ...s,
    roundDecisions: emptyDecisions(),
  };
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
