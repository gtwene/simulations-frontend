// Guided Mathematical Working Templates
// Formulas, meaningful variables, safe evaluation, and step-by-step working generation.

import { evaluateFormula } from './safeMath.js';

const fmtNum = (val, maxDp = 4) => {
  if (val === undefined || val === null || val === '') return null;
  const num = typeof val === 'number' ? val : Number(String(val).replace(/,/g, '').trim());
  if (!Number.isFinite(num)) return null;
  return num.toLocaleString(undefined, { maximumFractionDigits: maxDp });
};

const valOrSym = (vars, id, sym) => {
  const f = fmtNum(vars?.[id], 4);
  return f !== null ? f : sym;
};

const numOf = (vars, id) => {
  const raw = vars?.[id];
  if (raw === undefined || raw === null || raw === '') return null;
  const n = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
};

export const formatResultWithUnit = (val, decimalPlaces = 2, unit = '') => {
  if (val === null || val === undefined || !Number.isFinite(val)) return '';
  const numStr = Number(val.toFixed(decimalPlaces)).toLocaleString(undefined, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces
  });
  const u = (unit || '').trim();
  if (!u) return numStr;
  if (u === '%') return `${numStr}%`;
  if (u === 'GHS' || u === 'GH₵') return `GH₵ ${numStr}`;
  if (u === ': 1') return `${numStr} : 1`;
  if (u.startsWith('/')) return `${numStr}${u}`;
  return `${numStr} ${u}`;
};

const makeRatioPercentTemplate = ({
  id,
  title,
  lhs,
  numId,
  numLabel,
  numSym,
  numPlaceholder,
  denId,
  denLabel,
  denSym,
  denPlaceholder,
  unit = '%'
}) => ({
  id,
  title,
  lhs,
  unit,
  inputs: [
    { id: numId, symbol: numSym, label: numLabel, placeholder: numPlaceholder },
    { id: denId, symbol: denSym, label: denLabel, placeholder: denPlaceholder }
  ],
  expression: `(${numId} / ${denId}) * 100`,
  formulaSpec: {
    type: 'fraction',
    num: numLabel,
    den: denLabel,
    suffix: '× 100%'
  },
  calc: (v) => evaluateFormula(`(${numId} / ${denId}) * 100`, v),
  buildWorking: (v, result, dp = 2) => {
    const nVal = numOf(v, numId);
    const dVal = numOf(v, denId);
    const subSpec = {
      type: 'fraction',
      num: valOrSym(v, numId, numLabel),
      den: valOrSym(v, denId, denLabel),
      suffix: '× 100%'
    };
    const steps = [];
    if (nVal !== null && dVal !== null && dVal !== 0) {
      const ratio = nVal / dVal;
      steps.push(`${fmtNum(ratio, 4)} × 100%`);
    }
    return {
      formulaSpec: { type: 'fraction', num: numLabel, den: denLabel, suffix: '× 100%' },
      substitutionSpec: subSpec,
      intermediateSteps: steps,
      finalText: result !== null ? formatResultWithUnit(result, dp, unit) : null
    };
  }
});

const makeSimpleDivTemplate = ({
  id,
  title,
  lhs,
  numId,
  numLabel,
  numSym,
  numPlaceholder,
  denId,
  denLabel,
  denSym,
  denPlaceholder,
  unit = ''
}) => ({
  id,
  title,
  lhs,
  unit,
  inputs: [
    { id: numId, symbol: numSym, label: numLabel, placeholder: numPlaceholder },
    { id: denId, symbol: denSym, label: denLabel, placeholder: denPlaceholder }
  ],
  expression: `${numId} / ${denId}`,
  formulaSpec: {
    type: 'fraction',
    num: numLabel,
    den: denLabel
  },
  calc: (v) => evaluateFormula(`${numId} / ${denId}`, v),
  buildWorking: (v, result, dp = 2) => ({
    formulaSpec: { type: 'fraction', num: numLabel, den: denLabel },
    substitutionSpec: {
      type: 'fraction',
      num: valOrSym(v, numId, numLabel),
      den: valOrSym(v, denId, denLabel)
    },
    intermediateSteps: [],
    finalText: result !== null ? formatResultWithUnit(result, dp, unit) : null
  })
});

export const FORMULA_TEMPLATES = {
  marketShareRev: makeRatioPercentTemplate({
    id: 'marketShareRev',
    title: 'Market Share (Revenue Value)',
    lhs: 'Market Share',
    numId: 'firmSales',
    numLabel: 'Firm Sales Revenue',
    numSym: 'S_f',
    numPlaceholder: 'e.g. 250000',
    denId: 'marketSales',
    denLabel: 'Total Market Sales Revenue',
    denSym: 'S_m',
    denPlaceholder: 'e.g. 1000000',
    unit: '%'
  }),

  marketShareUnits: makeRatioPercentTemplate({
    id: 'marketShareUnits',
    title: 'Market Share (Sales Volume)',
    lhs: 'Market Share',
    numId: 'firmUnits',
    numLabel: 'Firm Units Sold',
    numSym: 'Q_f',
    numPlaceholder: 'e.g. 75000',
    denId: 'marketUnits',
    denLabel: 'Total Market Units Sold',
    denSym: 'Q_m',
    denPlaceholder: 'e.g. 500000',
    unit: '%'
  }),

  salesGrowth: {
    id: 'salesGrowth',
    title: 'Sales Growth Rate',
    lhs: 'Sales Growth',
    unit: '%',
    inputs: [
      { id: 'currentSales', symbol: 'CS', label: 'Current Period Sales (CS)', placeholder: 'e.g. 920000' },
      { id: 'priorSales', symbol: 'PS', label: 'Prior Period Sales (PS)', placeholder: 'e.g. 800000' }
    ],
    expression: '((currentSales - priorSales) / priorSales) * 100',
    formulaSpec: {
      type: 'fraction',
      num: 'Current Sales (CS) − Prior Sales (PS)',
      den: 'Prior Sales (PS)',
      suffix: '× 100%'
    },
    calc: (v) => evaluateFormula('((currentSales - priorSales) / priorSales) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const cs = numOf(v, 'currentSales');
      const ps = numOf(v, 'priorSales');
      const csTxt = valOrSym(v, 'currentSales', 'CS');
      const psTxt = valOrSym(v, 'priorSales', 'PS');
      const steps = [];
      if (cs !== null && ps !== null && ps !== 0) {
        const diff = cs - ps;
        const ratio = diff / ps;
        steps.push({ type: 'fraction', num: fmtNum(diff, 4), den: psTxt, suffix: '× 100%' });
        steps.push(`${fmtNum(ratio, 4)} × 100%`);
      }
      return {
        formulaSpec: {
          type: 'fraction',
          num: 'CS − PS',
          den: 'PS',
          suffix: '× 100%'
        },
        substitutionSpec: {
          type: 'fraction',
          num: `${csTxt} − ${psTxt}`,
          den: psTxt,
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  acquisitionRate: makeRatioPercentTemplate({
    id: 'acquisitionRate',
    title: 'Customer Acquisition Rate',
    lhs: 'Acquisition Rate',
    numId: 'acquired',
    numLabel: 'New Customers Acquired',
    numSym: 'CA',
    numPlaceholder: 'e.g. 1200',
    denId: 'targeted',
    denLabel: 'Total Prospects Targeted',
    denSym: 'PT',
    denPlaceholder: 'e.g. 6000',
    unit: '%'
  }),

  cac: makeSimpleDivTemplate({
    id: 'cac',
    title: 'Customer Acquisition Cost (CAC)',
    lhs: 'CAC',
    numId: 'spend',
    numLabel: 'Total Acquisition Spend',
    numSym: 'Spend',
    numPlaceholder: 'e.g. 50000',
    denId: 'acquired',
    denLabel: 'New Customers Acquired',
    denSym: 'CA',
    denPlaceholder: 'e.g. 1000',
    unit: 'GHS'
  }),

  cpl: makeSimpleDivTemplate({
    id: 'cpl',
    title: 'Cost per Lead (CPL)',
    lhs: 'CPL',
    numId: 'spend',
    numLabel: 'Total Acquisition Spend',
    numSym: 'Spend',
    numPlaceholder: 'e.g. 50000',
    denId: 'leads',
    denLabel: 'Total Targeted Prospects / Leads',
    denSym: 'Leads',
    denPlaceholder: 'e.g. 5000',
    unit: 'GHS'
  }),

  clvCacRatio: makeSimpleDivTemplate({
    id: 'clvCacRatio',
    title: 'CLV : CAC Ratio',
    lhs: 'CLV : CAC',
    numId: 'clv',
    numLabel: 'Expected Customer Lifetime Value (CLV)',
    numSym: 'CLV',
    numPlaceholder: 'e.g. 500',
    denId: 'cac',
    denLabel: 'Customer Acquisition Cost (CAC)',
    denSym: 'CAC',
    denPlaceholder: 'e.g. 50',
    unit: ': 1'
  }),

  aiptObservation: makeSimpleDivTemplate({
    id: 'aiptObservation',
    title: 'Observation-Period AIPT',
    lhs: 'AIPT',
    numId: 'window',
    numLabel: 'Observation Period (T)',
    numSym: 'T',
    numPlaceholder: 'e.g. 120 days',
    denId: 'purchases',
    denLabel: 'Total Number of Purchases (n)',
    denSym: 'n',
    denPlaceholder: 'e.g. 5',
    unit: 'days'
  }),

  aiptPurchaseSpan: {
    id: 'aiptPurchaseSpan',
    title: 'Active Purchase Span',
    lhs: 'Purchase Span',
    unit: 'days',
    inputs: [
      { id: 'lastDay', symbol: 't_last', label: 'Day of Last Purchase', placeholder: 'e.g. 110' },
      { id: 'firstDay', symbol: 't_first', label: 'Day of First Purchase', placeholder: 'e.g. 10' }
    ],
    expression: 'lastDay - firstDay',
    calc: (v) => evaluateFormula('lastDay - firstDay', v),
    buildWorking: (v, result, dp = 2) => ({
      formulaSpec: 'Day of Last Purchase − Day of First Purchase',
      substitutionSpec: `${valOrSym(v, 'lastDay', 't_last')} − ${valOrSym(v, 'firstDay', 't_first')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'days') : null
    })
  },

  aiptPurchaseGap: {
    id: 'aiptPurchaseGap',
    title: 'Observed Purchase-Gap AIPT',
    lhs: 'AIPT',
    unit: 'days',
    inputs: [
      { id: 'lastDay', symbol: 't_last', label: 'Day of Last Purchase', placeholder: 'e.g. 110' },
      { id: 'firstDay', symbol: 't_first', label: 'Day of First Purchase', placeholder: 'e.g. 10' },
      { id: 'purchases', symbol: 'n', label: 'Total Number of Purchases (n)', placeholder: 'e.g. 5' }
    ],
    expression: '(lastDay - firstDay) / (purchases - 1)',
    calc: (v) => evaluateFormula('(lastDay - firstDay) / (purchases - 1)', v),
    buildWorking: (v, result, dp = 2) => {
      const ld = numOf(v, 'lastDay');
      const fd = numOf(v, 'firstDay');
      const n = numOf(v, 'purchases');
      const steps = [];
      if (ld !== null && fd !== null && n !== null && n !== 1) {
        steps.push({ type: 'fraction', num: fmtNum(ld - fd, 4), den: fmtNum(n - 1, 4) });
      }
      return {
        formulaSpec: { type: 'fraction', num: 'Last Purchase Day − First Purchase Day', den: 'n − 1' },
        substitutionSpec: {
          type: 'fraction',
          num: `${valOrSym(v, 'lastDay', 'Last Day')} − ${valOrSym(v, 'firstDay', 'First Day')}`,
          den: `${valOrSym(v, 'purchases', 'n')} − 1`
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, 'days') : null
      };
    }
  },

  aipt: {
    id: 'aipt',
    title: 'Average Inter-purchase Time (AIPT)',
    lhs: 'AIPT',
    unit: 'months',
    inputs: [
      { id: 'customers', symbol: 'C', label: 'Number of Customers', placeholder: 'e.g. 1' },
      { id: 'purchases', symbol: 'P', label: 'Total Purchases', placeholder: 'e.g. 4' },
      { id: 'duration', symbol: 'T', label: 'Observation Duration (Months)', placeholder: 'e.g. 12' }
    ],
    expression: '(customers / purchases) * duration',
    calc: (v) => evaluateFormula('(customers / purchases) * duration', v),
    buildWorking: (v, result, dp = 2) => {
      const c = numOf(v, 'customers');
      const p = numOf(v, 'purchases');
      const d = numOf(v, 'duration');
      const steps = [];
      if (c !== null && p !== null && p !== 0 && d !== null) {
        steps.push(`${fmtNum(c / p, 4)} × ${fmtNum(d, 4)}`);
      }
      return {
        formulaSpec: { type: 'fraction', num: 'Customers', den: 'Total Purchases', suffix: '× Duration' },
        substitutionSpec: {
          type: 'fraction',
          num: valOrSym(v, 'customers', 'Customers'),
          den: valOrSym(v, 'purchases', 'Purchases'),
          suffix: `× ${valOrSym(v, 'duration', 'Duration')}`
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, 'months') : null
      };
    }
  },

  retainedCustomers: {
    id: 'retainedCustomers',
    title: 'Retained Original Customers',
    lhs: 'Retained Customers',
    unit: 'customers',
    inputs: [
      { id: 'endCust', symbol: 'CE', label: 'Ending Customers (CE)', placeholder: 'e.g. 37750' },
      { id: 'newCust', symbol: 'NC', label: 'New Customers Acquired (NC)', placeholder: 'e.g. 8000' }
    ],
    expression: 'endCust - newCust',
    calc: (v) => evaluateFormula('endCust - newCust', v),
    buildWorking: (v, result, dp = 0) => ({
      formulaSpec: 'Ending Customers (CE) − New Customers (NC)',
      substitutionSpec: `${valOrSym(v, 'endCust', 'CE')} − ${valOrSym(v, 'newCust', 'NC')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'customers') : null
    })
  },

  lostCustomers: {
    id: 'lostCustomers',
    title: 'Starting Customers Lost / Defected',
    lhs: 'Customers Lost',
    unit: 'customers',
    inputs: [
      { id: 'startCust', symbol: 'CS', label: 'Starting Customers (CS)', placeholder: 'e.g. 35000' },
      { id: 'retained', symbol: 'Ret', label: 'Retained Original Customers (CE − NC)', placeholder: 'e.g. 29750' }
    ],
    expression: 'startCust - retained',
    calc: (v) => evaluateFormula('startCust - retained', v),
    buildWorking: (v, result, dp = 0) => ({
      formulaSpec: 'Starting Customers (CS) − Retained Customers',
      substitutionSpec: `${valOrSym(v, 'startCust', 'CS')} − ${valOrSym(v, 'retained', 'Retained')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'customers') : null
    })
  },

  retentionRate: {
    id: 'retentionRate',
    title: 'Customer Retention Rate (CRR)',
    lhs: 'CRR',
    unit: '%',
    inputs: [
      { id: 'endCust', symbol: 'CE', label: 'Ending Customers (CE)', placeholder: 'e.g. 37750' },
      { id: 'newCust', symbol: 'NC', label: 'New Customers Acquired (NC)', placeholder: 'e.g. 8000' },
      { id: 'startCust', symbol: 'CS', label: 'Starting Customers (CS)', placeholder: 'e.g. 35000' }
    ],
    expression: '((endCust - newCust) / startCust) * 100',
    calc: (v) => evaluateFormula('((endCust - newCust) / startCust) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const ce = numOf(v, 'endCust');
      const nc = numOf(v, 'newCust');
      const cs = numOf(v, 'startCust');
      const steps = [];
      if (ce !== null && nc !== null && cs !== null && cs !== 0) {
        const ret = ce - nc;
        steps.push({ type: 'fraction', num: fmtNum(ret, 4), den: fmtNum(cs, 4), suffix: '× 100%' });
        steps.push(`${fmtNum(ret / cs, 4)} × 100%`);
      }
      return {
        formulaSpec: { type: 'fraction', num: 'CE − NC', den: 'CS', suffix: '× 100%' },
        substitutionSpec: {
          type: 'fraction',
          num: `${valOrSym(v, 'endCust', 'CE')} − ${valOrSym(v, 'newCust', 'NC')}`,
          den: valOrSym(v, 'startCust', 'CS'),
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  defectionRate: {
    id: 'defectionRate',
    title: 'Customer Defection (Churn) Rate',
    lhs: 'Churn Rate',
    unit: '%',
    inputs: [
      { id: 'retentionPct', symbol: 'CRR', label: 'Customer Retention Rate (%)', placeholder: 'e.g. 85' }
    ],
    expression: '100 - retentionPct',
    calc: (v) => evaluateFormula('100 - retentionPct', v),
    buildWorking: (v, result, dp = 2) => ({
      formulaSpec: '100% − Customer Retention Rate (CRR %)',
      substitutionSpec: `100% − ${valOrSym(v, 'retentionPct', 'CRR')}%`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
    })
  },

  netGrowthRate: {
    id: 'netGrowthRate',
    title: 'Net Customer Growth Rate',
    lhs: 'Net Growth',
    unit: '%',
    inputs: [
      { id: 'endCust', symbol: 'CE', label: 'Ending Customers (CE)', placeholder: 'e.g. 37750' },
      { id: 'startCust', symbol: 'CS', label: 'Starting Customers (CS)', placeholder: 'e.g. 35000' }
    ],
    expression: '((endCust - startCust) / startCust) * 100',
    calc: (v) => evaluateFormula('((endCust - startCust) / startCust) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const ce = numOf(v, 'endCust');
      const cs = numOf(v, 'startCust');
      const steps = [];
      if (ce !== null && cs !== null && cs !== 0) {
        const diff = ce - cs;
        steps.push({ type: 'fraction', num: fmtNum(diff, 4), den: fmtNum(cs, 4), suffix: '× 100%' });
        steps.push(`${fmtNum(diff / cs, 4)} × 100%`);
      }
      return {
        formulaSpec: { type: 'fraction', num: 'CE − CS', den: 'CS', suffix: '× 100%' },
        substitutionSpec: {
          type: 'fraction',
          num: `${valOrSym(v, 'endCust', 'CE')} − ${valOrSym(v, 'startCust', 'CS')}`,
          den: valOrSym(v, 'startCust', 'CS'),
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  survivalRateCumulative: {
    id: 'survivalRateCumulative',
    title: 'Cumulative Survival Rate (SRₜ)',
    lhs: 'SRₜ',
    unit: '',
    inputs: [
      { id: 'prevSr', symbol: 'SRₜ₋₁', label: 'Prior Cumulative Survival Rate (SRₜ₋₁)', placeholder: 'e.g. 0.85' },
      { id: 'currRr', symbol: 'RRₜ', label: 'Current Period Retention Rate (RRₜ)', placeholder: 'e.g. 0.85' }
    ],
    expression: 'prevSr * currRr',
    calc: (v) => evaluateFormula('prevSr * currRr', v),
    buildWorking: (v, result, dp = 4) => ({
      formulaSpec: 'SRₜ₋₁ × RRₜ',
      substitutionSpec: `${valOrSym(v, 'prevSr', 'SRₜ₋₁')} × ${valOrSym(v, 'currRr', 'RRₜ')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, '') : null
    })
  },

  survivingCustomers: {
    id: 'survivingCustomers',
    title: 'Surviving Customers in Period t',
    lhs: 'Survivorsₜ',
    unit: 'customers',
    inputs: [
      { id: 'initialCohort', symbol: 'N₀', label: 'Initial Cohort Size (N₀)', placeholder: 'e.g. 35000' },
      { id: 'survivalRate', symbol: 'SRₜ', label: 'Cumulative Survival Rate (SRₜ)', placeholder: 'e.g. 0.7225' }
    ],
    expression: 'initialCohort * survivalRate',
    calc: (v) => evaluateFormula('initialCohort * survivalRate', v),
    buildWorking: (v, result, dp = 0) => ({
      formulaSpec: 'N₀ × SRₜ',
      substitutionSpec: `${valOrSym(v, 'initialCohort', 'N₀')} × ${valOrSym(v, 'survivalRate', 'SRₜ')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'customers') : null
    })
  },

  survivalRateP2: {
    id: 'survivalRateP2',
    title: 'Survival Rate (Period 2)',
    lhs: 'SR₂',
    unit: '%',
    inputs: [
      { id: 'rrPct', symbol: 'RR', label: 'Single-Period Retention Rate (%)', placeholder: 'e.g. 83.33' },
      { id: 'periods', symbol: 't', label: 'Number of Periods (t)', placeholder: 'e.g. 2' }
    ],
    expression: '((rrPct / 100) ^ periods) * 100',
    calc: (v) => evaluateFormula('((rrPct / 100) ^ periods) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const rr = numOf(v, 'rrPct');
      const t = numOf(v, 'periods');
      const steps = [];
      if (rr !== null && t !== null) {
        const dec = rr / 100;
        steps.push({ type: 'power', base: fmtNum(dec, 4), exp: fmtNum(t, 2), suffix: '× 100%' });
        steps.push(`${fmtNum(Math.pow(dec, t), 4)} × 100%`);
      }
      return {
        formulaSpec: { type: 'power', base: '(RR ÷ 100)', exp: 't', suffix: '× 100%' },
        substitutionSpec: {
          type: 'power',
          base: `(${valOrSym(v, 'rrPct', 'RR')} ÷ 100)`,
          exp: valOrSym(v, 'periods', 't'),
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  lifetimeDuration: {
    id: 'lifetimeDuration',
    title: 'Expected Customer Lifetime Duration',
    lhs: 'T',
    unit: 'years',
    inputs: [
      { id: 'defectionRate', symbol: 'DR', label: 'Defection Rate (DR as decimal, e.g. 0.20)', placeholder: 'e.g. 0.20' }
    ],
    expression: '1 / defectionRate',
    calc: (v) => evaluateFormula('1 / defectionRate', v),
    buildWorking: (v, result, dp = 2) => ({
      formulaSpec: { type: 'fraction', num: '1', den: 'Defection Rate (DR)' },
      substitutionSpec: { type: 'fraction', num: '1', den: valOrSym(v, 'defectionRate', 'DR') },
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'years') : null
    })
  },

  clv: {
    id: 'clv',
    title: 'Customer Lifetime Value (CLV)',
    lhs: 'CLV',
    unit: 'GHS',
    inputs: [
      { id: 'margin', symbol: 'M', label: 'Annual Gross Margin per Customer (GHS)', placeholder: 'e.g. 600' },
      { id: 'r', symbol: 'r', label: 'Retention Rate (decimal, e.g. 0.80)', placeholder: 'e.g. 0.80' },
      { id: 'd', symbol: 'd', label: 'Discount Rate (decimal, e.g. 0.10)', placeholder: 'e.g. 0.10' },
      { id: 'cac', symbol: 'CAC', label: 'Customer Acquisition Cost (GHS)', placeholder: 'e.g. 150' }
    ],
    expression: '((margin * r) / (1 + d - r)) - cac',
    calc: (v) => evaluateFormula('((margin * r) / (1 + d - r)) - cac', v),
    buildWorking: (v, result, dp = 2) => {
      const m = numOf(v, 'margin');
      const r = numOf(v, 'r');
      const d = numOf(v, 'd');
      const cac = numOf(v, 'cac');
      const steps = [];
      if (m !== null && r !== null && d !== null && cac !== null) {
        const num = m * r;
        const den = 1 + d - r;
        if (den !== 0) {
          steps.push({ type: 'fraction', num: fmtNum(num, 4), den: fmtNum(den, 4), suffix: `− ${fmtNum(cac, 2)}` });
          steps.push(`${fmtNum(num / den, 4)} − ${fmtNum(cac, 2)}`);
        }
      }
      return {
        formulaSpec: { type: 'fraction', num: 'M × r', den: '1 + d − r', suffix: '− CAC' },
        substitutionSpec: {
          type: 'fraction',
          num: `${valOrSym(v, 'margin', 'M')} × ${valOrSym(v, 'r', 'r')}`,
          den: `1 + ${valOrSym(v, 'd', 'd')} − ${valOrSym(v, 'r', 'r')}`,
          suffix: `− ${valOrSym(v, 'cac', 'CAC')}`
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, 'GHS') : null
      };
    }
  },

  pActivePower: {
    id: 'pActivePower',
    title: 'Customer Activity Propensity — P(Active)',
    lhs: 'P(Active)',
    unit: '',
    inputs: [
      { id: 't', symbol: 'T', label: 'Time of Most Recent Purchase (T)', placeholder: 'e.g. 8' },
      { id: 'nObs', symbol: 'N', label: 'Total Observation Period (N)', placeholder: 'e.g. 12' },
      { id: 'purchases', symbol: 'n', label: 'Total Number of Purchases (n)', placeholder: 'e.g. 3' }
    ],
    expression: '(t / nObs) ^ purchases',
    calc: (v) => evaluateFormula('(t / nObs) ^ purchases', v),
    buildWorking: (v, result, dp = 4) => {
      const t = numOf(v, 't');
      const nObs = numOf(v, 'nObs');
      const p = numOf(v, 'purchases');
      const steps = [];
      if (t !== null && nObs !== null && nObs !== 0 && p !== null) {
        steps.push({ type: 'power', base: `(${fmtNum(t / nObs, 4)})`, exp: fmtNum(p, 2) });
      }
      return {
        formulaSpec: {
          type: 'power',
          base: { type: 'fraction', num: 'T', den: 'N' },
          exp: 'n'
        },
        substitutionSpec: {
          type: 'power',
          base: { type: 'fraction', num: valOrSym(v, 't', 'T'), den: valOrSym(v, 'nObs', 'N') },
          exp: valOrSym(v, 'purchases', 'n')
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '') : null
      };
    }
  },

  pActivePercent: {
    id: 'pActivePercent',
    title: 'Customer Activity Probability — P(Active %)',
    lhs: 'P(Active)',
    unit: '%',
    inputs: [
      { id: 't', symbol: 'T', label: 'Time of Most Recent Purchase (T)', placeholder: 'e.g. 8' },
      { id: 'nObs', symbol: 'N', label: 'Total Observation Period (N)', placeholder: 'e.g. 12' },
      { id: 'purchases', symbol: 'n', label: 'Total Number of Purchases (n)', placeholder: 'e.g. 3' }
    ],
    expression: '((t / nObs) ^ purchases) * 100',
    calc: (v) => evaluateFormula('((t / nObs) ^ purchases) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const t = numOf(v, 't');
      const nObs = numOf(v, 'nObs');
      const p = numOf(v, 'purchases');
      const steps = [];
      if (t !== null && nObs !== null && nObs !== 0 && p !== null) {
        const ratio = t / nObs;
        steps.push({ type: 'power', base: `(${fmtNum(ratio, 4)})`, exp: fmtNum(p, 2), suffix: '× 100%' });
        steps.push(`${fmtNum(Math.pow(ratio, p), 4)} × 100%`);
      }
      return {
        formulaSpec: {
          type: 'power',
          base: { type: 'fraction', num: 'T', den: 'N' },
          exp: 'n',
          suffix: '× 100%'
        },
        substitutionSpec: {
          type: 'power',
          base: { type: 'fraction', num: valOrSym(v, 't', 'T'), den: valOrSym(v, 'nObs', 'N') },
          exp: valOrSym(v, 'purchases', 'n'),
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  pActive: {
    id: 'pActive',
    title: 'P(Active) / Activity Ratio',
    lhs: 'Activity Ratio',
    unit: 'months',
    inputs: [
      { id: 'customers', symbol: 'C', label: 'Number of Customers', placeholder: 'e.g. 1' },
      { id: 'purchases', symbol: 'P', label: 'Total Purchases', placeholder: 'e.g. 4' },
      { id: 'duration', symbol: 'T', label: 'Observation Duration (Months)', placeholder: 'e.g. 12' }
    ],
    expression: '(customers / purchases) * duration',
    calc: (v) => evaluateFormula('(customers / purchases) * duration', v),
    buildWorking: (v, result, dp = 2) => {
      const c = numOf(v, 'customers');
      const p = numOf(v, 'purchases');
      const d = numOf(v, 'duration');
      const steps = [];
      if (c !== null && p !== null && p !== 0 && d !== null) {
        steps.push(`${fmtNum(c / p, 4)} × ${fmtNum(d, 4)}`);
      }
      return {
        formulaSpec: { type: 'fraction', num: 'Customers', den: 'Total Purchases', suffix: '× Duration' },
        substitutionSpec: {
          type: 'fraction',
          num: valOrSym(v, 'customers', 'Customers'),
          den: valOrSym(v, 'purchases', 'Purchases'),
          suffix: `× ${valOrSym(v, 'duration', 'Duration')}`
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, 'months') : null
      };
    }
  },

  shareOfCategory: makeRatioPercentTemplate({
    id: 'shareOfCategory',
    title: 'Share of Category (SOC)',
    lhs: 'SOC',
    numId: 'brandPurchases',
    numLabel: 'Brand Purchase Transactions',
    numSym: 'B',
    numPlaceholder: 'e.g. 4',
    denId: 'totalPurchases',
    denLabel: 'Total Category Purchase Transactions',
    denSym: 'C',
    denPlaceholder: 'e.g. 10',
    unit: '%'
  }),

  sizeOfWallet: {
    id: 'sizeOfWallet',
    title: 'Size of Wallet (Category Potential)',
    lhs: 'Size of Wallet',
    unit: 'GHS',
    inputs: [
      { id: 'spend', symbol: 'S', label: 'Customer Total Annual Category Spend (GHS)', placeholder: 'e.g. 2400' }
    ],
    expression: 'spend',
    calc: (v) => evaluateFormula('spend', v),
    buildWorking: (v, result, dp = 2) => ({
      formulaSpec: 'Total Annual Category Spend',
      substitutionSpec: `${valOrSym(v, 'spend', 'Category Spend')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'GHS') : null
    })
  },

  shareOfWallet: makeRatioPercentTemplate({
    id: 'shareOfWallet',
    title: 'Share of Wallet (SOW)',
    lhs: 'SOW',
    numId: 'brandSpend',
    numLabel: 'Customer Spend on Focal Brand (GHS)',
    numSym: 'S_b',
    numPlaceholder: 'e.g. 960',
    denId: 'walletSize',
    denLabel: 'Customer Total Category Spend (Size of Wallet)',
    denSym: 'S_c',
    denPlaceholder: 'e.g. 2400',
    unit: '%'
  }),

  expectedShareOfWallet: {
    id: 'expectedShareOfWallet',
    title: 'Expected Share of Wallet',
    lhs: 'Expected SOW',
    unit: '%',
    inputs: [
      { id: 'sow', symbol: 'SOW', label: 'Current Share of Wallet (%)', placeholder: 'e.g. 40' },
      { id: 'sat', symbol: 'Sat', label: 'Customer Satisfaction Index (0–100)', placeholder: 'e.g. 85' }
    ],
    expression: 'sow * (0.6 + 0.5 * (sat / 100))',
    calc: (v) => evaluateFormula('sow * (0.6 + 0.5 * (sat / 100))', v),
    buildWorking: (v, result, dp = 2) => {
      const sow = numOf(v, 'sow');
      const sat = numOf(v, 'sat');
      const steps = [];
      if (sow !== null && sat !== null) {
        const factor = 0.6 + 0.5 * (sat / 100);
        steps.push(`${fmtNum(sow, 2)} × [ 0.6 + 0.5 × ${fmtNum(sat / 100, 4)} ]`);
        steps.push(`${fmtNum(sow, 2)} × ${fmtNum(factor, 4)}`);
      }
      return {
        formulaSpec: 'SOW × [ 0.6 + 0.5 × (Satisfaction ÷ 100) ]',
        substitutionSpec: `${valOrSym(v, 'sow', 'SOW')} × [ 0.6 + 0.5 × (${valOrSym(v, 'sat', 'Sat')} ÷ 100) ]`,
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  reach: {
    id: 'reach',
    title: 'Total Audience Reach',
    lhs: 'Total Reach',
    unit: 'users',
    inputs: [
      { id: 'organic', symbol: 'R_org', label: 'Organic Audience Reach', placeholder: 'e.g. 200000' },
      { id: 'paid', symbol: 'R_paid', label: 'Paid Audience Reach', placeholder: 'e.g. 150000' }
    ],
    expression: 'organic + paid',
    calc: (v) => evaluateFormula('organic + paid', v),
    buildWorking: (v, result, dp = 0) => ({
      formulaSpec: 'Organic Reach + Paid Reach',
      substitutionSpec: `${valOrSym(v, 'organic', 'Organic')} + ${valOrSym(v, 'paid', 'Paid')}`,
      intermediateSteps: [],
      finalText: result !== null ? formatResultWithUnit(result, dp, 'users') : null
    })
  },

  engagementRate: makeRatioPercentTemplate({
    id: 'engagementRate',
    title: 'Engagement Rate',
    lhs: 'Engagement Rate',
    numId: 'interactions',
    numLabel: 'Total User Interactions',
    numSym: 'Int',
    numPlaceholder: 'e.g. 35000',
    denId: 'reach',
    denLabel: 'Total Audience Reach',
    denSym: 'Reach',
    denPlaceholder: 'e.g. 350000',
    unit: '%'
  }),

  socialRoi: {
    id: 'socialRoi',
    title: 'Social Media Campaign ROI',
    lhs: 'ROI',
    unit: '%',
    inputs: [
      { id: 'grossReturn', symbol: 'Rev', label: 'Campaign Return / Margin (GHS)', placeholder: 'e.g. 50000' },
      { id: 'cost', symbol: 'Cost', label: 'Total Campaign Cost (GHS)', placeholder: 'e.g. 20000' }
    ],
    expression: '((grossReturn - cost) / cost) * 100',
    calc: (v) => evaluateFormula('((grossReturn - cost) / cost) * 100', v),
    buildWorking: (v, result, dp = 2) => {
      const r = numOf(v, 'grossReturn');
      const c = numOf(v, 'cost');
      const steps = [];
      if (r !== null && c !== null && c !== 0) {
        const net = r - c;
        steps.push({ type: 'fraction', num: fmtNum(net, 4), den: fmtNum(c, 4), suffix: '× 100%' });
        steps.push(`${fmtNum(net / c, 4)} × 100%`);
      }
      return {
        formulaSpec: { type: 'fraction', num: 'Campaign Return − Campaign Cost', den: 'Campaign Cost', suffix: '× 100%' },
        substitutionSpec: {
          type: 'fraction',
          num: `${valOrSym(v, 'grossReturn', 'Return')} − ${valOrSym(v, 'cost', 'Cost')}`,
          den: valOrSym(v, 'cost', 'Cost'),
          suffix: '× 100%'
        },
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '%') : null
      };
    }
  },

  loyaltyScore: {
    id: 'loyaltyScore',
    title: 'Retention & Loyalty Advocacy Index',
    lhs: 'Loyalty Index',
    unit: '/100',
    inputs: [
      { id: 'repeatRate', symbol: 'Rep', label: 'Repeat Engagement Rate (%)', placeholder: 'e.g. 60' },
      { id: 'nps', symbol: 'NPS', label: 'Customer Net Promoter Score (NPS)', placeholder: 'e.g. 50' }
    ],
    expression: '0.5 * repeatRate + 0.5 * nps',
    calc: (v) => evaluateFormula('0.5 * repeatRate + 0.5 * nps', v),
    buildWorking: (v, result, dp = 2) => {
      const rep = numOf(v, 'repeatRate');
      const nps = numOf(v, 'nps');
      const steps = [];
      if (rep !== null && nps !== null) {
        steps.push(`${fmtNum(0.5 * rep, 4)} + ${fmtNum(0.5 * nps, 4)}`);
      }
      return {
        formulaSpec: '(0.5 × Repeat Engagement) + (0.5 × NPS)',
        substitutionSpec: `(0.5 × ${valOrSym(v, 'repeatRate', 'Repeat')}) + (0.5 × ${valOrSym(v, 'nps', 'NPS')})`,
        intermediateSteps: steps,
        finalText: result !== null ? formatResultWithUnit(result, dp, '/100') : null
      };
    }
  }
};

// Dynamic fallback builder for custom creator questions using formulaHint (e.g. "Profit = Revenue - Cost")
const buildCustomHintTemplate = (formulaHint, targetLabel = 'Calculation', unit = '') => {
  const hint = (formulaHint || '').trim();
  const rhs = hint.includes('=') ? hint.split('=').slice(1).join('=').trim() : hint;
  const normalized = rhs.replace(/×/g, '*').replace(/÷/g, '/').replace(/−|–/g, '-');

  // If the hint has recognizable arithmetic operators, extract named terms into variables
  if (/[+\-*/^]/.test(normalized) && !/\.\.\./.test(normalized)) {
    const rawTokens = normalized.split(/([+\-*/^()])/).map((t) => t.trim()).filter(Boolean);
    const varMap = new Map();
    const exprParts = [];
    const inputs = [];
    let idx = 1;

    for (const tok of rawTokens) {
      if (/^[+\-*/^()]$/.test(tok) || /^\d+(\.\d+)?$/.test(tok)) {
        exprParts.push(tok);
      } else {
        const cleanLabel = tok.replace(/[%]/g, '').trim();
        if (!cleanLabel) continue;
        let varId = varMap.get(cleanLabel);
        if (!varId) {
          varId = `v${idx++}`;
          varMap.set(cleanLabel, varId);
          inputs.push({
            id: varId,
            symbol: `X${idx - 1}`,
            label: cleanLabel,
            placeholder: `Enter ${cleanLabel}...`
          });
        }
        exprParts.push(varId);
      }
    }

    const expr = exprParts.join(' ');
    if (inputs.length >= 1 && inputs.length <= 6) {
      return {
        id: 'customHint',
        title: targetLabel || 'Guided Calculation',
        lhs: hint.includes('=') ? hint.split('=')[0].trim() : targetLabel || 'Result',
        unit,
        inputs,
        expression: expr,
        calc: (v) => evaluateFormula(expr, v),
        buildWorking: (v, result, dp = 2) => {
          let sub = rhs;
          for (const inp of inputs) {
            const val = valOrSym(v, inp.id, inp.label);
            sub = sub.split(inp.label).join(val);
          }
          return {
            formulaSpec: rhs,
            substitutionSpec: sub,
            intermediateSteps: [],
            finalText: result !== null ? formatResultWithUnit(result, dp, unit) : null
          };
        }
      };
    }
  }

  // Ultimate fallback: clean ratio without operation-sign dropdowns
  return makeRatioPercentTemplate({
    id: 'genericRatio',
    title: targetLabel || 'Guided Calculation',
    lhs: targetLabel || 'Result',
    numId: 'numerator',
    numLabel: 'Numerator Value',
    numSym: 'A',
    numPlaceholder: 'Enter numerator value...',
    denId: 'denominator',
    denLabel: 'Denominator Value',
    denSym: 'B',
    denPlaceholder: 'Enter denominator value...',
    unit: unit || '%'
  });
};

// Resolve the exact formula template from question metadata, target label, and formula hint
export const getTemplate = (topicKey, label = 'Calculation', decimalPlaces = 2, opts = {}) => {
  const target = (opts.targetLabel || label || '').toLowerCase();
  const unit = opts.unit || '';
  const hint = opts.formulaHint || '';
  const key = opts.workbenchType || topicKey || '';

  // 1. Direct Audit Lab / exact workbench keys
  if (key && FORMULA_TEMPLATES[key]) {
    return FORMULA_TEMPLATES[key];
  }

  // 2. Topic-key + target-label disambiguation for all case study questions
  if (key === 'MARKET_SHARE') {
    if (target.includes('volume') || target.includes('volumetric') || target.includes('unit') || target.includes('handset')) {
      return FORMULA_TEMPLATES.marketShareUnits;
    }
    return FORMULA_TEMPLATES.marketShareRev;
  }

  if (key === 'SALES_GROWTH') {
    return FORMULA_TEMPLATES.salesGrowth;
  }

  if (key === 'ACQUISITION_RATE' || key === 'CUSTOMER_ACQUISITION') {
    if (target.includes('cost') || target.includes('cac') || unit === 'GHS') {
      return FORMULA_TEMPLATES.cac;
    }
    return FORMULA_TEMPLATES.acquisitionRate;
  }

  if (key === 'ACQUISITION_COST') {
    if (target.includes('cost per lead') || target.includes('cpl')) return FORMULA_TEMPLATES.cpl;
    if (target.includes('clv') || target.includes('ratio') || unit === ': 1') return FORMULA_TEMPLATES.clvCacRatio;
    return FORMULA_TEMPLATES.cac;
  }

  if (key === 'AIPT') {
    if (target.includes('span')) return FORMULA_TEMPLATES.aiptPurchaseSpan;
    if (target.includes('gap')) return FORMULA_TEMPLATES.aiptPurchaseGap;
    return FORMULA_TEMPLATES.aiptObservation;
  }

  if (key === 'RETENTION_DEFECTION') {
    if (target.includes('retained')) return FORMULA_TEMPLATES.retainedCustomers;
    if (target.includes('lost') || target.includes('defected')) return FORMULA_TEMPLATES.lostCustomers;
    if (target.includes('churn') || target.includes('defection')) return FORMULA_TEMPLATES.defectionRate;
    if (target.includes('net') && target.includes('growth')) return FORMULA_TEMPLATES.netGrowthRate;
    return FORMULA_TEMPLATES.retentionRate;
  }

  if (key === 'SURVIVAL_RATE') {
    if (target.includes('survivor') || unit === 'customers') return FORMULA_TEMPLATES.survivingCustomers;
    return FORMULA_TEMPLATES.survivalRateCumulative;
  }

  if (key === 'LIFETIME_DURATION') {
    return FORMULA_TEMPLATES.lifetimeDuration;
  }

  if (key === 'P_ACTIVE') {
    if (unit === '%' || target.includes('probability')) return FORMULA_TEMPLATES.pActivePercent;
    return FORMULA_TEMPLATES.pActivePower;
  }

  // 3. Custom creator questions with a formulaHint
  return buildCustomHintTemplate(hint, label, unit);
};
