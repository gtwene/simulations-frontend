// Shared SVG visualisations and decision-move extractors for Decision Gaming & PDF Reports (British English)
import { DEPARTMENT_CATALOG, STRATEGIC_INITIATIVES } from './gameEngine';
import { findAcplActivityTitle, ACPL_ACQUISITION_CHANNELS } from './acplEngine';

export const CHART_PALETTE = [
  '#2563eb', // Royal Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Rose
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#64748b', // Slate
];

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const deptTitleFor = (key, customDepts = []) => {
  const found =
    DEPARTMENT_CATALOG.find((d) => d.key === key) ||
    customDepts.find((d) => d.key === key);
  if (found) return found.title;
  const acplTitle = findAcplActivityTitle(key);
  if (acplTitle && acplTitle !== key) return acplTitle;
  return key.replace(/Budget$/, '').replace(/([A-Z])/g, ' $1').trim();
};

const initiativeFor = (id) =>
  STRATEGIC_INITIATIVES.find((i) => i.id === id) ||
  ACPL_ACQUISITION_CHANNELS.find((c) => c.id === id) ||
  { id, name: id, cost: 0, impact: '' };

// Extracts exact moves (department allocations + strategic programmes) for a round
export function extractRoundMoves(round, fallbackCustomDepts = []) {
  const customDepts = Array.isArray(round?.customDepartments) && round.customDepartments.length > 0
    ? round.customDepartments
    : fallbackCustomDepts;

  const rawMap =
    round?.departmentBudgets && Object.keys(round.departmentBudgets).length > 0
      ? round.departmentBudgets
      : {
          acquisitionBudget: round?.acquisitionBudget || 0,
          retentionBudget: round?.retentionBudget || 0,
          careBudget: round?.careBudget || 0,
          socialBudget: round?.socialBudget || 0,
        };

  const departments = Object.entries(rawMap)
    .map(([key, amount]) => ({
      key,
      title: deptTitleFor(key, customDepts),
      amount: Number(amount) || 0,
    }))
    .filter((d) => d.amount > 0);

  const programmes = (round?.activeInitiatives || []).map((id) => initiativeFor(id));
  const deptTotal = departments.reduce((s, d) => s + d.amount, 0);
  const progTotal = programmes.reduce((s, p) => s + (Number(p.cost) || 0), 0);

  return {
    departments,
    programmes,
    deptTotal,
    progTotal,
    totalSpend: deptTotal + progTotal,
  };
}

// Shared single-series line & area chart builder
function buildSingleMetricChartSvg({
  rounds = [],
  getValue,
  formatAxis,
  formatPoint,
  stroke = '#2563eb',
  textCol = '#1d4ed8',
  gradId = 'metricGrad',
  allowNegative = false,
}) {
  if (!rounds.length) return '';
  const W = 620;
  const H = 240;
  const pad = { top: 28, right: 24, bottom: 38, left: 64 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const vals = rounds.map(getValue);
  const rawMax = Math.max(...vals);
  const rawMin = allowNegative ? Math.min(0, ...vals) : 0;
  const maxVal = rawMax <= 0 ? 1 : rawMax * 1.15;
  const minVal = rawMin < 0 ? rawMin * 1.15 : 0;
  const span = Math.max(0.01, maxVal - minVal);

  const xAt = (i) =>
    rounds.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (rounds.length - 1)) * plotW;
  const yAt = (v) => pad.top + ((maxVal - v) / span) * plotH;

  const gridLines = Array.from({ length: 5 }, (_, idx) => {
    const val = minVal + (span * idx) / 4;
    const y = yAt(val);
    return `
      <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${formatAxis(val)}</text>
    `;
  }).join('');

  const pts = vals.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ');
  const baseLineY = yAt(Math.max(minVal, 0));
  const area = `${xAt(0)},${baseLineY} ${pts} ${xAt(vals.length - 1)},${baseLineY}`;

  const labels = rounds
    .map(
      (r, i) =>
        `<text x="${xAt(i)}" y="${H - 12}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">${
          r.round === 0 ? 'Base' : `Q${r.round}`
        }</text>`
    )
    .join('');

  const dots = vals
    .map((v, i) => {
      const col = allowNegative && v < 0 ? '#dc2626' : stroke;
      const tCol = allowNegative && v < 0 ? '#b91c1c' : textCol;
      return `<circle cx="${xAt(i)}" cy="${yAt(v)}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yAt(v) - 9}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${tCol}">${formatPoint(v)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${stroke}" stop-opacity="0.20" />
        <stop offset="100%" stop-color="${stroke}" stop-opacity="0.01" />
      </linearGradient>
    </defs>
    ${gridLines}
    ${allowNegative && minVal < 0 ? `<line x1="${pad.left}" y1="${yAt(0)}" x2="${W - pad.right}" y2="${yAt(0)}" stroke="#94a3b8" stroke-width="1" />` : ''}
    <polygon points="${area}" fill="url(#${gradId})" />
    <polyline fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" points="${pts}" />
    ${dots}
    ${labels}
  </svg>`;
}

// 1. Total Revenue (GH₵M)
export function buildRevenueChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.revenue || 0) / 1_000_000,
    formatAxis: (v) => `GH₵${v.toFixed(1)}M`,
    formatPoint: (v) => `GH₵${v.toFixed(2)}M`,
    stroke: '#2563eb',
    textCol: '#1d4ed8',
    gradId: 'revSingleGrad',
  });
}

// Net Profit (GH₵M) — placed at the tail end
export function buildNetProfitChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.netProfit || 0) / 1_000_000,
    formatAxis: (v) => `GH₵${v.toFixed(1)}M`,
    formatPoint: (v) => `GH₵${v.toFixed(2)}M`,
    stroke: '#10b981',
    textCol: '#047857',
    gradId: 'profitSingleGrad',
    allowNegative: true,
  });
}

// Customer Acquisition Cost (CAC)
export function buildCacChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.cac || 0),
    formatAxis: (v) => `GH₵${Math.round(v)}`,
    formatPoint: (v) => `GH₵${v}`,
    stroke: '#e11d48',
    textCol: '#be123c',
    gradId: 'cacSingleGrad',
  });
}

// Customer Lifetime Value (CLV)
export function buildClvChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.clv || 0),
    formatAxis: (v) => `GH₵${Math.round(v).toLocaleString()}`,
    formatPoint: (v) => `GH₵${Math.round(v).toLocaleString()}`,
    stroke: '#0284c7',
    textCol: '#0369a1',
    gradId: 'clvSingleGrad',
  });
}

// Market Share (%)
export function buildMarketShareChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.marketShare || 0),
    formatAxis: (v) => `${v.toFixed(0)}%`,
    formatPoint: (v) => `${v}%`,
    stroke: '#8b5cf6',
    textCol: '#6d28d9',
    gradId: 'marketShareSingleGrad',
  });
}

// Retention Rate (%)
export function buildRetentionRateChartSvg(rounds = []) {
  return buildSingleMetricChartSvg({
    rounds,
    getValue: (r) => Number(r.retentionRate || 0),
    formatAxis: (v) => `${v.toFixed(0)}%`,
    formatPoint: (v) => `${v}%`,
    stroke: '#10b981',
    textCol: '#047857',
    gradId: 'retentionSingleGrad',
  });
}

// 1b. Combined Financial Trajectory SVG (used in compact full-simulation PDF)
export function buildFinancialChartSvg(rounds = []) {
  if (!rounds.length) return '';
  const W = 620;
  const H = 250;
  const pad = { top: 32, right: 24, bottom: 40, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const revs = rounds.map((r) => Number(r.revenue || 0) / 1_000_000);
  const profits = rounds.map((r) => Number(r.netProfit || 0) / 1_000_000);
  const maxVal = Math.max(0.5, ...revs, ...profits) * 1.15;
  const minVal = Math.min(0, ...profits) * 1.1;
  const span = Math.max(0.1, maxVal - minVal);

  const xAt = (i) =>
    rounds.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (rounds.length - 1)) * plotW;
  const yAt = (v) => pad.top + ((maxVal - v) / span) * plotH;

  const gridLines = Array.from({ length: 5 }, (_, idx) => {
    const val = minVal + (span * idx) / 4;
    const y = yAt(val);
    return `
      <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">GH₵${val.toFixed(1)}M</text>
    `;
  }).join('');

  const revPts = revs.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ');
  const profitPts = profits.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ');
  const revArea = `${xAt(0)},${yAt(minVal)} ${revPts} ${xAt(revs.length - 1)},${yAt(minVal)}`;

  const labels = rounds
    .map(
      (r, i) =>
        `<text x="${xAt(i)}" y="${H - 14}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">${
          r.round === 0 ? 'Base' : `Q${r.round}`
        }</text>`
    )
    .join('');

  const revDots = revs
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yAt(v)}" r="4.5" fill="#2563eb" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yAt(v) - 9}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1d4ed8">${v.toFixed(2)}M</text>`
    )
    .join('');

  const profitDots = profits
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yAt(v)}" r="4.5" fill="#10b981" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yAt(v) + 15}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#047857">${v.toFixed(2)}M</text>`
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2563eb" stop-opacity="0.20" />
        <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01" />
      </linearGradient>
    </defs>
    ${gridLines}
    <polygon points="${revArea}" fill="url(#revGrad)" />
    <polyline fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linejoin="round" points="${revPts}" />
    <polyline fill="none" stroke="#10b981" stroke-width="2.5" stroke-linejoin="round" points="${profitPts}" />
    ${revDots}
    ${profitDots}
    ${labels}
    <g transform="translate(${pad.left}, 12)">
      <circle cx="0" cy="0" r="4.5" fill="#2563eb" /><text x="10" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Total Revenue (GH₵M)</text>
      <circle cx="155" cy="0" r="4.5" fill="#10b981" /><text x="165" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Net Profit (GH₵M)</text>
    </g>
  </svg>`;
}

// 2. Market Share (%) & Customer Retention (%) Dual-Axis Line Chart
export function buildMarketRetentionChartSvg(rounds = []) {
  if (!rounds.length) return '';
  const W = 620;
  const H = 250;
  const pad = { top: 32, right: 48, bottom: 40, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const shares = rounds.map((r) => Number(r.marketShare || 0));
  const rets = rounds.map((r) => Number(r.retentionRate || 0));
  const maxShare = Math.max(25, Math.ceil(Math.max(...shares) / 5) * 5 + 5);

  const xAt = (i) =>
    rounds.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (rounds.length - 1)) * plotW;
  const yRet = (v) => pad.top + ((100 - Math.min(100, Math.max(50, v))) / 50) * plotH;
  const yShare = (v) => pad.top + ((maxShare - v) / maxShare) * plotH;

  const grid = [50, 62.5, 75, 87.5, 100]
    .map((v) => {
      const y = yRet(v);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#047857">${v.toFixed(0)}%</text>
      `;
    })
    .join('');

  const rightAxis = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = f * maxShare;
      const y = yShare(v);
      return `<text x="${W - pad.right + 8}" y="${y + 4}" text-anchor="start" font-size="10" fill="#7c3aed">${v.toFixed(0)}%</text>`;
    })
    .join('');

  const retPts = rets.map((v, i) => `${xAt(i)},${yRet(v)}`).join(' ');
  const sharePts = shares.map((v, i) => `${xAt(i)},${yShare(v)}`).join(' ');

  const labels = rounds
    .map(
      (r, i) =>
        `<text x="${xAt(i)}" y="${H - 14}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">${
          r.round === 0 ? 'Base' : `Q${r.round}`
        }</text>`
    )
    .join('');

  const retDots = rets
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yRet(v)}" r="4.5" fill="#10b981" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yRet(v) - 8}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#047857">${v}%</text>`
    )
    .join('');

  const shareDots = shares
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yShare(v)}" r="4.5" fill="#8b5cf6" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yShare(v) + 14}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6d28d9">${v}%</text>`
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
    ${grid}
    ${rightAxis}
    <polyline fill="none" stroke="#10b981" stroke-width="2.5" points="${retPts}" />
    <polyline fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-dasharray="6 3" points="${sharePts}" />
    ${retDots}
    ${shareDots}
    ${labels}
    <g transform="translate(${pad.left}, 12)">
      <circle cx="0" cy="0" r="4.5" fill="#10b981" /><text x="10" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Retention Rate (%)</text>
      <circle cx="140" cy="0" r="4.5" fill="#8b5cf6" /><text x="150" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Market Share (%)</text>
    </g>
  </svg>`;
}

// 3. Active Customers Bar Chart
export function buildCustomersChartSvg(rounds = []) {
  if (!rounds.length) return '';
  const W = 620;
  const H = 220;
  const pad = { top: 24, right: 20, bottom: 38, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const vals = rounds.map((r) => Number(r.activeCustomers || 0));
  const maxVal = Math.max(100, ...vals) * 1.18;
  const slotW = plotW / rounds.length;
  const barW = Math.min(46, slotW * 0.56);

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = Math.round(maxVal * f);
      const y = pad.top + (1 - f) * plotH;
      return `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${v.toLocaleString()}</text>
      `;
    })
    .join('');

  const bars = rounds
    .map((r, i) => {
      const v = Number(r.activeCustomers || 0);
      const h = (v / maxVal) * plotH;
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - h;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${i === 0 ? '#94a3b8' : '#2563eb'}" />
        <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">${v.toLocaleString()}</text>
        <text x="${x + barW / 2}" y="${H - 14}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">${r.round === 0 ? 'Base' : `Q${r.round}`}</text>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
    ${grid}
    ${bars}
  </svg>`;
}

// 4. Customer Acquisition Cost (CAC) & Customer Lifetime Value (CLV) Dual-Axis Chart
export function buildCacClvChartSvg(rounds = []) {
  if (!rounds.length) return '';
  const W = 620;
  const H = 250;
  const pad = { top: 32, right: 54, bottom: 40, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const clvs = rounds.map((r) => Number(r.clv || 0));
  const cacs = rounds.map((r) => Number(r.cac || 0));
  const maxClv = Math.max(500, ...clvs) * 1.15;
  const maxCac = Math.max(50, ...cacs) * 1.25;

  const xAt = (i) =>
    rounds.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (rounds.length - 1)) * plotW;
  const yClv = (v) => pad.top + ((maxClv - v) / maxClv) * plotH;
  const yCac = (v) => pad.top + ((maxCac - v) / maxCac) * plotH;

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = Math.round(maxClv * f);
      const y = yClv(v);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#0284c7">GH₵${v.toLocaleString()}</text>
      `;
    })
    .join('');

  const rightAxis = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = Math.round(maxCac * f);
      const y = yCac(v);
      return `<text x="${W - pad.right + 8}" y="${y + 4}" text-anchor="start" font-size="10" fill="#e11d48">GH₵${v}</text>`;
    })
    .join('');

  const clvPts = clvs.map((v, i) => `${xAt(i)},${yClv(v)}`).join(' ');
  const cacPts = cacs.map((v, i) => `${xAt(i)},${yCac(v)}`).join(' ');

  const labels = rounds
    .map(
      (r, i) =>
        `<text x="${xAt(i)}" y="${H - 14}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">${
          r.round === 0 ? 'Base' : `Q${r.round}`
        }</text>`
    )
    .join('');

  const clvDots = clvs
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yClv(v)}" r="4.5" fill="#0284c7" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yClv(v) - 8}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0369a1">GH₵${v.toLocaleString()}</text>`
    )
    .join('');

  const cacDots = cacs
    .map(
      (v, i) =>
        `<circle cx="${xAt(i)}" cy="${yCac(v)}" r="4.5" fill="#e11d48" stroke="#fff" stroke-width="1.5" />
         <text x="${xAt(i)}" y="${yCac(v) + 14}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#be123c">GH₵${v}</text>`
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
    ${grid}
    ${rightAxis}
    <polyline fill="none" stroke="#0284c7" stroke-width="2.5" points="${clvPts}" />
    <polyline fill="none" stroke="#e11d48" stroke-width="2.5" stroke-dasharray="5 3" points="${cacPts}" />
    ${clvDots}
    ${cacDots}
    ${labels}
    <g transform="translate(${pad.left}, 12)">
      <circle cx="0" cy="0" r="4.5" fill="#0284c7" /><text x="10" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Customer Lifetime Value (CLV)</text>
      <circle cx="195" cy="0" r="4.5" fill="#e11d48" /><text x="205" y="3.5" font-size="11" font-weight="600" fill="#0f172a">Customer Acquisition Cost (CAC)</text>
    </g>
  </svg>`;
}

// 5. Capital Allocation Donut Chart (for latest simulated round or active decisions)
export function buildAllocationDonutSvg(moves) {
  const items = [
    ...(moves?.departments || []).map((d) => ({ label: d.title, value: d.amount })),
    ...(moves?.programmes || []).map((p) => ({ label: p.name, value: Number(p.cost) || 0 })),
  ].filter((x) => x.value > 0);

  const total = items.reduce((s, x) => s + x.value, 0);
  if (total <= 0) {
    return `<div style="padding:28px;text-align:center;color:#64748b;font-size:13px;">No capital allocated yet. Select marketing activities or programmes to preview the allocation breakdown.</div>`;
  }

  const R = 64;
  const C = 2 * Math.PI * R;
  let offset = 0;

  const slices = items
    .map((item, idx) => {
      const len = (item.value / total) * C;
      const seg = `<circle cx="95" cy="95" r="${R}" fill="none" stroke="${CHART_PALETTE[idx % CHART_PALETTE.length]}" stroke-width="26" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 95 95)" />`;
      offset += len;
      return seg;
    })
    .join('');

  const legend = items
    .map((item, idx) => {
      const pct = Math.round((item.value / total) * 100);
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;font-size:12px;">
          <span style="display:inline-flex;align-items:center;gap:7px;color:#0f172a;font-weight:600;">
            <span style="width:10px;height:10px;border-radius:3px;background:${CHART_PALETTE[idx % CHART_PALETTE.length]};flex-shrink:0;"></span>
            ${esc(item.label)}
          </span>
          <span style="font-family:monospace;color:#475569;">GH₵${item.value.toLocaleString()} (${pct}%)</span>
        </div>`;
    })
    .join('');

  return `
    <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">
      <svg viewBox="0 0 190 190" width="175" height="175" style="flex-shrink:0;display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" xmlns="http://www.w3.org/2000/svg">
        <circle cx="95" cy="95" r="${R}" fill="none" stroke="#f1f5f9" stroke-width="26" />
        ${slices}
        <text x="95" y="90" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">TOTAL</text>
        <text x="95" y="108" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">GH₵${Math.round(total / 1000)}k</text>
      </svg>
      <div style="flex:1;min-width:220px;">${legend}</div>
    </div>`;
}
