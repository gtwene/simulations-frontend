// Generates a clean print-ready Solutions & Executive Report PDF window
// Shows student's actual solved answers, handwritten/typed working sheets, Graded Test score, and official solutions.
import {
  extractRoundMoves,
  buildRevenueChartSvg,
  buildNetProfitChartSvg,
  buildFinancialChartSvg,
  buildMarketShareChartSvg,
  buildRetentionRateChartSvg,
  buildCustomersChartSvg,
  buildCacChartSvg,
  buildClvChartSvg,
  buildAllocationDonutSvg,
} from './decisionCharts';
import { buildAiDecisionSummary, buildAiSimulationSummary } from './aiSummary';
import {
  evaluateSheffieldGame,
  calcCurrencyShock,
  G1_ELEMENTS,
  G1_QUESTIONS,
  G2_INDICATORS,
  G3_FORCES_BANK,
  G3_INDICATORS,
  G3_BENCHMARKS,
  G4_SWOT_CARDS,
  G4_TOWS_OPTIONS,
  G5_BCG_BRANDS,
  G6_ENTRY_MODES,
  G6_SEGMENT_VARS,
  G7_4PS_DECISIONS,
  G7_4CS_PAIRS,
  G7_DEFAULT_BUDGET,
  G8_GANTT_ACTIVITIES,
  G8_RACI,
  G9_ANALYTICS_QUESTIONS,
} from './sheffieldGameData';
import { evaluateAdvocacyGame, G3_BUDGET_ITEMS } from './advocacyGameData';
import { api } from './api';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function renderAiIntroHtml(summary) {
  if (!summary) return '';
  const paragraph =
    summary.narrative ||
    [summary.rationaleSummary, summary.decisionsSummary, summary.outcomesSummary].filter(Boolean).join(' ');
  if (!paragraph) return '';
  return `
    <div style="border:1px solid #cbd5e1;border-left:4px solid #1e1b4b;background:#f8fafc;border-radius:10px;padding:12px 15px;margin:12px 0 16px;break-inside:avoid;">
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#475569;margin-bottom:4px;">Executive Summary</div>
      ${summary.headline ? `<div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:6px;">${esc(summary.headline)}</div>` : ''}
      <p style="margin:0;font-size:12px;line-height:1.65;color:#1e293b;">${esc(paragraph)}</p>
    </div>
  `;
}

function buildSheffieldExecutiveSummary(shef, studentName) {
  const evalRes = evaluateSheffieldGame(shef);
  const name = studentName || 'The candidate';
  const entryMap = {
    indirect: 'Indirect Exporting',
    direct: 'Direct Exporting via Local Distributor',
    licensing: 'Licensing',
    contract: 'Contract Brewing (Phased)',
    jv: 'Joint Venture',
    wholly_owned: 'Wholly Owned Brewery',
  };
  const entryLabel = entryMap[shef?.g6?.entryMode] || 'an unspecified market entry mode';
  const compLabel = shef?.g6?.compStrategy || 'an unspecified competitive posture';
  const growthLabel = shef?.g5?.growthDirection || 'growth direction';
  const budget = shef?.g7?.budget || G7_DEFAULT_BUDGET;
  const budgetSum = Object.values(budget).reduce((acc, v) => acc + Number(v || 0), 0);
  const distPct = Number(budget.distribution || 0);
  const fxPct = Number(shef?.g9?.fxIncreasePct ?? 15);
  const sellPrice = Number(shef?.g9?.sellingPrice ?? 15);
  const shock = calcCurrencyShock(fxPct, sellPrice);

  const parts = [];
  parts.push(
    `${name} achieved an overall strategic readiness score of ${evalRes.totalScore}% across the 9-stage Ghana market-entry simulation (Level 1 Anchor: ${evalRes.level1Pct}%, Level 2 Domains: ${evalRes.level2Pct}%, Level 3 Diagnostics: ${evalRes.level3Pct}%).`
  );

  if (shef?.g6?.entryMode === 'wholly_owned') {
    parts.push(
      `Recommending a Wholly Owned Brewery under ${compLabel} carries high capital risk because Sheffield Brew lacks local distribution and scale in Ghana compared to Guinness Ghana (50%+ share) and Accra Brewery (30–40%).`
    );
  } else if (shef?.g6?.entryMode) {
    parts.push(
      `Selecting ${entryLabel} paired with ${compLabel} and ${growthLabel} is commercially realistic: it limits upfront capital exposure while leveraging Sheffield Brew's UK craft heritage rather than fighting incumbents on price.`
    );
  } else {
    parts.push(
      `A formal market entry mode and competitive posture have not yet been locked in, which leaves Sheffield Brew's commercial positioning in Ghana incomplete.`
    );
  }

  if (budgetSum > 100) {
    parts.push(
      `However, the GH₵5,000,000 marketing budget is over-allocated at ${budgetSum}% (GH₵${((5000000 * budgetSum) / 100).toLocaleString()}), which would cause an immediate cash-flow shortfall unless trimmed back to 100%.`
    );
  } else if (budgetSum < 100) {
    parts.push(
      `The marketing budget currently allocates ${budgetSum}%, leaving ${100 - budgetSum}% uninvested—putting ${distPct}% into distribution & trade development.`
    );
  } else {
    parts.push(
      `The GH₵5,000,000 budget is balanced at 100%, with ${distPct}% directed to distribution & trade development to close the local route-to-market gap.`
    );
  }

  if (shock.contribution < 4.0) {
    parts.push(
      `Under a +${fxPct}% FX depreciation shock at a GH₵${sellPrice.toFixed(2)} selling price, unit contribution drops to GH₵${shock.contribution.toFixed(2)} (${shock.marginPct}% margin vs. GH₵5.00 baseline)—meaning Sheffield Brew will struggle to sustain profitability without selective price increases or local contract brewing.`
    );
  } else {
    parts.push(
      `Under a +${fxPct}% FX shock at GH₵${sellPrice.toFixed(2)}, unit contribution holds at GH₵${shock.contribution.toFixed(2)} (${shock.marginPct}% margin), giving the business a viable buffer to protect margins in Ghana.`
    );
  }

  return {
    headline: `Strategic Viability Assessment — Sheffield Brew Co. Ltd (Ghana Market Entry)`,
    narrative: parts.join(' '),
  };
}

function renderSheffieldChartsHtml(shef, evalRes) {
  const games = evalRes?.games || [];
  const budget = shef?.g7?.budget || G7_DEFAULT_BUDGET;
  const ratings = shef?.g3?.ratings || {};
  const sellingPrice = Number(shef?.g9?.sellingPrice ?? 15);
  const currentFx = Number(shef?.g9?.fxIncreasePct ?? 15);

  const w = 420;
  const h = 175;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const linePts = games.map((g, i) => {
    const pct = g.max > 0 ? Math.round((g.score / g.max) * 100) : 0;
    const x = padL + (games.length > 1 ? (i / (games.length - 1)) * innerW : innerW / 2);
    const y = padT + innerH - (pct / 100) * innerH;
    return { x, y, pct, label: `G${g.id}` };
  });
  const polylinePoints = linePts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPoints = linePts.length
    ? `${linePts[0].x.toFixed(1)},${padT + innerH} ${polylinePoints} ${linePts[linePts.length - 1].x.toFixed(1)},${padT + innerH}`
    : '';

  const budgetSeries = [
    { key: 'product', label: 'Product & Compliance', color: '#7c3aed' },
    { key: 'pricing', label: 'Pricing Research', color: '#2563eb' },
    { key: 'distribution', label: 'Distribution & Trade', color: '#10b981' },
    { key: 'comms', label: 'Marketing Comms', color: '#f59e0b' },
    { key: 'reserve', label: 'Compliance Reserve', color: '#64748b' },
  ];
  const totalB = budgetSeries.reduce((acc, s) => acc + Number(budget[s.key] || 0), 0) || 100;
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  let offsetAcc = 0;
  const pieSlices = budgetSeries.map((s) => {
    const val = Number(budget[s.key] || 0);
    const dash = (val / totalB) * circ;
    const slice = { ...s, val, dash, offset: -offsetAcc };
    offsetAcc += dash;
    return slice;
  });

  const fxSteps = [0, 10, 20, 30, 40, 50];
  const shockPts = fxSteps.map((fx, i) => {
    const res = calcCurrencyShock(fx, sellingPrice);
    const x = padL + (i / (fxSteps.length - 1)) * innerW;
    const clamped = Math.max(-2, Math.min(12, res.contribution));
    const y = padT + innerH - ((clamped + 2) / 14) * innerH;
    return { x, y, fx, contrib: res.contribution };
  });
  const shockPolyline = shockPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const baselineY = padT + innerH - ((5 + 2) / 14) * innerH;

  return `
    <div class="chart-grid" style="margin-top:12px;">
      <div class="chart-card">
        <h4>Line Graph: 9-Stage Mastery Trajectory (%)</h4>
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
          ${[0, 50, 100].map((v) => {
            const y = padT + innerH - (v / 100) * innerH;
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" /><text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="9.5" fill="#64748b">${v}%</text>`;
          }).join('')}
          ${areaPoints ? `<polygon points="${areaPoints}" fill="rgba(124,58,237,0.14)" />` : ''}
          ${polylinePoints ? `<polyline fill="none" stroke="#7c3aed" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" points="${polylinePoints}" />` : ''}
          ${linePts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#10b981" stroke="#fff" stroke-width="1.5" /><text x="${p.x}" y="${p.y - 7}" text-anchor="middle" font-size="9" font-weight="700" fill="#0f172a">${p.pct}%</text><text x="${p.x}" y="${h - 7}" text-anchor="middle" font-size="9.5" fill="#64748b">${p.label}</text>`).join('')}
        </svg>
      </div>

      <div class="chart-card">
        <h4>Pie Chart: GH₵5M Budget Mix (${totalB}% Allocated)</h4>
        <div style="display:flex;align-items:center;gap:10px;">
          <svg viewBox="0 0 140 140" style="width:128px;height:128px;flex:0 0 auto;">
            <g transform="translate(70,70) rotate(-90)">
              ${pieSlices.map((s) => `<circle r="${radius}" cx="0" cy="0" fill="transparent" stroke="${s.color}" stroke-width="20" stroke-dasharray="${s.dash} ${circ}" stroke-dashoffset="${s.offset}" />`).join('')}
            </g>
            <text x="70" y="67" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f172a">GH₵5.0M</text>
            <text x="70" y="81" text-anchor="middle" font-size="9" fill="#64748b">${totalB}% Alloc</text>
          </svg>
          <div style="flex:1;font-size:10.5px;line-height:1.55;">
            ${pieSlices.map((s) => `<div style="display:flex;justify-content:space-between;"><span><b style="color:${s.color};">●</b> ${esc(s.label)}</span><b>${s.val}%</b></div>`).join('')}
          </div>
        </div>
      </div>

      <div class="chart-card">
        <h4>Bar Chart: Five Forces Rating vs. Benchmark</h4>
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
          ${[1, 2, 3, 4, 5].map((v) => {
            const y = padT + innerH - (v / 5) * innerH;
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" /><text x="${padL - 7}" y="${y + 4}" text-anchor="end" font-size="9.5" fill="#64748b">${v}</text>`;
          }).join('')}
          ${G3_BENCHMARKS.map((b, i) => {
            const slotW = innerW / G3_BENCHMARKS.length;
            const cx = padL + i * slotW + slotW / 2;
            const userVal = Number(ratings[b.key] ?? 0);
            const uH = (userVal / 5) * innerH;
            const bH = (b.benchmark / 5) * innerH;
            const shortName = ['Entrants', 'Suppliers', 'Buyers', 'Substitutes', 'Rivalry'][i];
            return `<rect x="${cx - 16}" y="${padT + innerH - uH}" width="14" height="${uH}" rx="3" fill="#7c3aed" /><rect x="${cx + 2}" y="${padT + innerH - bH}" width="14" height="${bH}" rx="3" fill="#10b981" /><text x="${cx}" y="${h - 7}" text-anchor="middle" font-size="9.5" fill="#64748b">${shortName}</text>`;
          }).join('')}
        </svg>
        <div style="font-size:10px;color:#475569;margin-top:2px;"><b style="color:#7c3aed;">■</b> Student Rating &nbsp;&nbsp; <b style="color:#10b981;">■</b> Case Benchmark</div>
      </div>

      <div class="chart-card">
        <h4>Line Graph: FX Shock Unit Margin (Price GH₵${sellingPrice.toFixed(2)})</h4>
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
          <line x1="${padL}" y1="${baselineY}" x2="${w - padR}" y2="${baselineY}" stroke="#10b981" stroke-dasharray="4 3" />
          <text x="${w - padR}" y="${baselineY - 5}" text-anchor="end" font-size="9" fill="#10b981">GH₵5.00 Base</text>
          <polyline fill="none" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" points="${shockPolyline}" />
          ${shockPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.fx === currentFx ? 5.5 : 3.8}" fill="${p.contrib >= 5 ? '#10b981' : '#ef4444'}" stroke="#fff" stroke-width="1.5" /><text x="${p.x}" y="${p.y - 7}" text-anchor="middle" font-size="9" font-weight="700" fill="#0f172a">₵${p.contrib.toFixed(1)}</text><text x="${p.x}" y="${h - 7}" text-anchor="middle" font-size="9.5" fill="#64748b">+${p.fx}%</text>`).join('')}
        </svg>
      </div>
    </div>`;
}

const DEFAULT_PDF_CHART_ORDER = [
  'allocation',
  'marketShare',
  'cac',
  'retention',
  'customers',
  'clv',
  'revenue',
  'profit',
];

function renderDecisionChartsGrid({ rounds, latestMoves, chartOrder }) {
  const simulatedRounds = (rounds || []).filter((r) => r.round > 0);
  const order = Array.isArray(chartOrder) && chartOrder.length
    ? [...chartOrder.filter((k) => DEFAULT_PDF_CHART_ORDER.includes(k)), ...DEFAULT_PDF_CHART_ORDER.filter((k) => !chartOrder.includes(k))]
    : DEFAULT_PDF_CHART_ORDER;
  const cards = {
    allocation: {
      title: simulatedRounds.length
        ? `Quarter ${simulatedRounds[simulatedRounds.length - 1].round} (Q${simulatedRounds[simulatedRounds.length - 1].round}) Budget Allocation`
        : 'Budget Allocation Breakdown',
      body: buildAllocationDonutSvg(latestMoves),
    },
    marketShare: { title: 'Market Share (%)', body: buildMarketShareChartSvg(rounds) },
    cac: { title: 'Customer Acquisition Cost (CAC)', body: buildCacChartSvg(rounds) },
    retention: { title: 'Retention Rate (%)', body: buildRetentionRateChartSvg(rounds) },
    customers: { title: 'Active Customers per Quarter', body: buildCustomersChartSvg(rounds) },
    clv: { title: 'Customer Lifetime Value (CLV)', body: buildClvChartSvg(rounds) },
    revenue: { title: 'Total Revenue (GH₵M)', body: buildRevenueChartSvg(rounds) },
    profit: { title: 'Net Profit (GH₵M)', body: buildNetProfitChartSvg(rounds) },
  };
  return `<div class="chart-grid">${order
    .map((k) => `<div class="chart-card"><h4>${cards[k].title}</h4>${cards[k].body}</div>`)
    .join('')}</div>`;
}

const renderWorkingSvg = (pages) => {
  if (!Array.isArray(pages) || pages.length === 0) return '';
  const nonEmpty = pages.filter((pg) => {
    if (Array.isArray(pg)) return pg.length > 0;
    if (pg && typeof pg === 'object') {
      return (Array.isArray(pg.strokes) && pg.strokes.length > 0) || Boolean(pg.text?.trim());
    }
    return false;
  });
  if (nonEmpty.length === 0) return '';

  return nonEmpty
    .map((pg, pIdx) => {
      const strokes = Array.isArray(pg) ? pg : pg.strokes || [];
      const legacyText = !Array.isArray(pg) && pg.text ? pg.text : '';
      const els = [];

      for (const s of strokes) {
        if (!s || s.tool === 'eraser') continue;
        if (s.tool === 'line') {
          els.push(
            `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${esc(s.color || '#111827')}" stroke-width="${s.width || 2.2}" stroke-linecap="round" />`
          );
        } else if (s.tool === 'glyph') {
          const anchor = s.align === 'left' ? 'start' : 'middle';
          els.push(
            `<text x="${s.x}" y="${s.y}" fill="${esc(s.color || '#111827')}" font-size="${s.fontSize || 18}" font-family="ui-monospace, Menlo, monospace" font-weight="600" text-anchor="${anchor}" dominant-baseline="middle">${esc(s.text || '')}</text>`
          );
        } else if (Array.isArray(s.points) && s.points.length > 0) {
          const d = s.points
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
            .join(' ');
          els.push(
            `<path d="${d}" fill="none" stroke="${esc(s.color || '#111827')}" stroke-width="${s.width || 2.2}" stroke-linecap="round" stroke-linejoin="round" />`
          );
        }
      }

      return `
        <div class="work-sheet">
          <div class="work-sheet-head">Student Working Sheet${nonEmpty.length > 1 ? ` (Page ${pIdx + 1})` : ''}</div>
          ${legacyText ? `<pre class="work-legacy">${esc(legacyText)}</pre>` : ''}
          ${
            els.length > 0
              ? `<svg viewBox="0 0 800 440" class="work-svg" xmlns="http://www.w3.org/2000/svg">${els.join('')}</svg>`
              : ''
          }
        </div>`;
    })
    .join('');
};

export function openSolutionsPdf({ sim, run, answers, verified, workings, gameState, memo, aiIntro, existingWin }) {
  const c = sim?.content || {};
  const win = existingWin || window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view/download the PDF.');
    return;
  }

  const resolvedAnswers = answers && Object.keys(answers).length > 0 ? answers : run?.answers || {};
  const resolvedVerified = verified && Object.keys(verified).length > 0 ? verified : run?.verified || {};
  const resolvedWorkings = workings && Object.keys(workings).length > 0 ? workings : run?.state?.workings || {};
  const resolvedGame = gameState || run?.state?.game || null;
  const resolvedMemo = memo || run?.state?.memo || '';

  const isStudentSubmission = Boolean(run && (run.status === 'SUBMITTED' || run.status === 'GRADED'));
  const hasWorkingPages = (k) =>
    Array.isArray(resolvedWorkings?.[k]) &&
    resolvedWorkings[k].some((pg) =>
      Array.isArray(pg) ? pg.length > 0 : (pg?.strokes?.length > 0 || Boolean(pg?.text?.trim()))
    );

  const isAdvocacySim =
    sim?.content?.decisionGame?.gameType === 'sheffield_advocacy' ||
    Boolean(resolvedGame?.advocacy);

  const isSheffieldSim =
    !isAdvocacySim &&
    (sim?.content?.decisionGame?.gameType === 'sheffield_baobab' ||
      sim?.title?.toLowerCase().includes('sheffield brew') ||
      Boolean(resolvedGame?.sheffield));

  const buildAdvocacyExecutiveSummary = (adv, studentName) => {
    const evalRes = evaluateAdvocacyGame(adv);
    const name = studentName || 'The candidate';
    const violated = evalRes.gates.filter((g) => g.violated);
    const parts = [
      `${name} achieved an overall Business Advocacy & Corporate Citizenship readiness score of ${evalRes.totalScore}% across the 21-game simulation (Level 1 Anchor Frameworks: ${evalRes.level1Pct}%, Level 2 Analytical Domains: ${evalRes.level2Pct}%, Level 3 Diagnostic and Execution Tools: ${evalRes.level3Pct}%).`,
      `The GH₵600,000 stewardship ledger currently allocates GH₵${evalRes.stewardshipTotal.toLocaleString()} toward governance, compliance, and preventive stakeholder programmes.`,
    ];
    if (violated.length > 0) {
      parts.push(
        `CRITICAL GATE ALERT: ${violated.map((v) => v.label).join('; ')}. Under Baobab's rights and safety rules, these selections block commercial expansion until remediated.`
      );
    } else {
      parts.push(
        `All five hard safety, anti-bribery, privacy, and mandatory stewardship gates were respected, providing a defensible foundation for conditional pilot operations while local packing remains gated on verified permits.`
      );
    }
    return {
      headline: 'Strategic & Governance Viability Assessment — Sheffield Brew Business Advocacy',
      narrative: parts.join(' '),
    };
  };

  const aiIntroHtml = renderAiIntroHtml(
    isAdvocacySim
      ? buildAdvocacyExecutiveSummary(resolvedGame?.advocacy, run?.studentName)
      : isSheffieldSim
      ? buildSheffieldExecutiveSummary(resolvedGame?.sheffield, run?.studentName)
      : aiIntro ||
          buildAiSimulationSummary({
            sim,
            run,
            answers: resolvedAnswers,
            verified: resolvedVerified,
            workings: resolvedWorkings,
            gameState: resolvedGame,
            memo: resolvedMemo,
          })
  );

  const renderQuestionSection = (title, questions = []) => {
    if (!questions.length) return '';
    const renderedQuestions = questions
      .map((q, qi) => {
        const renderedSubs = (q.subQuestions || [])
          .map((s) => {
            if (s.type === 'CALCULATION') {
              const renderedTargets = (s.targets || [])
                .map((t) => {
                  const k = `${q.id}::${s.id}::${t.id}`;
                  const ans = resolvedAnswers?.[k];
                  const v = resolvedVerified?.[k];
                  const hasAns = ans !== undefined && ans !== null && String(ans).trim() !== '';
                  const hasWork = hasWorkingPages(k);
                  if (isStudentSubmission && !hasAns && !hasWork) return '';
                  const badge = v
                    ? v.isCorrect
                      ? '<span class="ok-badge">✓ Correct</span>'
                      : '<span class="err-badge">✗ Incorrect</span>'
                    : '';
                  const workHtml = renderWorkingSvg(resolvedWorkings?.[k]);
                  const officialStr =
                    t.expectedValue !== undefined
                      ? `Official = <strong>${esc(t.expectedValue)}${t.unit === '%' ? '%' : t.unit ? ' ' + esc(t.unit) : ''}</strong>`
                      : '';
                  const studentStr = hasAns
                    ? `Your Answer = <strong>${esc(ans)}${t.unit === '%' ? '%' : t.unit ? ' ' + esc(t.unit) : ''}</strong> ${badge}`
                    : `<span class="muted">Not answered</span>`;
                  return `
                    <div class="target">
                      • ${esc(t.label)}: ${studentStr}${officialStr ? ` &nbsp;|&nbsp; ${officialStr}` : ''}
                      ${workHtml}
                    </div>`;
                })
                .filter(Boolean)
                .join('');
              if (!renderedTargets) return '';
              return `
                <div class="sub-box">
                  <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                  ${s.officialWorking ? `<div class="mono green">Official Working: ${esc(s.officialWorking)}</div>` : ''}
                  ${renderedTargets}
                </div>`;
            }
            const essay = resolvedAnswers?.[`essay::${q.id}::${s.id}`] || '';
            if (isStudentSubmission && !String(essay).trim()) return '';
            return `
              <div class="sub-box">
                <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                ${essay ? `<div class="response"><strong>Your Response:</strong> ${esc(essay)}</div>` : '<div class="muted">No response entered.</div>'}
                ${s.rubricGuide ? `<div class="guide"><em>Marking Guide:</em> ${esc(s.rubricGuide)}</div>` : ''}
              </div>`;
          })
          .filter(Boolean)
          .join('');
        if (!renderedSubs) return '';
        return `
          <div class="q-box">
            <div class="q-title">${qi + 1}. ${esc(q.title)}</div>
            ${q.scenario ? `<p class="q-scen">${esc(q.scenario)}</p>` : ''}
            ${renderedSubs}
          </div>`;
      })
      .filter(Boolean)
      .join('');

    if (!renderedQuestions) return '';
    return `
      <div class="section">
        <div class="section-header"><h3>${esc(title)}</h3></div>
        <div class="section-body">
          ${renderedQuestions}
        </div>
      </div>`;
  };

  const renderGameSection = (sectionTitle, gameObj) => {
    const rds = gameObj?.roundsHistory || [];
    if (!rds.length) return '';
    const cDepts = gameObj?.roundDecisions?.customDepartments || [];
    const simRds = rds.filter((r) => r.round > 0);
    const lMoves = simRds.length
      ? extractRoundMoves(simRds[simRds.length - 1], cDepts)
      : extractRoundMoves(
          {
            departmentBudgets:
              gameObj?.roundDecisions?.departmentBudgets ||
              gameObj?.roundDecisions?.activityBudgets ||
              {},
            activeInitiatives:
              gameObj?.roundDecisions?.selectedInitiatives ||
              gameObj?.roundDecisions?.selectedChannels ||
              [],
            customDepartments: cDepts,
          },
          cDepts
        );

    const movesHtml = (r) => {
      if (r.round === 0) return '<span class="muted">Starting baseline</span>';
      const m = extractRoundMoves(r, cDepts);
      const deptStr = m.departments.length
        ? m.departments.map((d) => `${esc(d.title)}: GH₵${d.amount.toLocaleString()}`).join(' · ')
        : 'No marketing activity allocation';
      const progStr = m.programmes.length
        ? `<div style="margin-top:3px;color:#1d4ed8;"><strong>Programmes / Channels:</strong> ${m.programmes.map((p) => `${esc(p.name)} (GH₵${Number(p.cost || 0).toLocaleString()})`).join(', ')}</div>`
        : '';
      const ratStr = r.rationale
        ? `<div style="margin-top:4px;color:#334155;"><strong>Rationale:</strong> ${esc(r.rationale)}</div>`
        : '';
      return `<div style="font-size:10.5px;line-height:1.4;"><div>${deptStr}</div>${progStr}${ratStr}</div>`;
    };

    return `
      <div class="section">
        <div class="section-header"><h3>${esc(sectionTitle)}</h3></div>
        <div class="section-body">
          ${renderDecisionChartsGrid({ rounds: rds, latestMoves: lMoves })}
          <table>
            <thead>
              <tr><th>Quarter</th><th>Decisions Taken (Moves)</th><th>Revenue</th><th>Market Share</th><th>Retention</th><th>Active Customers</th><th>Net Profit</th></tr>
            </thead>
            <tbody>
              ${rds
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.round === 0 ? 'Baseline' : `Quarter ${r.round} (Q${r.round})`}</strong></td>
                  <td>${movesHtml(r)}</td>
                  <td>GH₵${Number(r.revenue || 0).toLocaleString()}</td>
                  <td>${esc(r.marketShare)}%</td>
                  <td>${esc(r.retentionRate)}%</td>
                  <td>${Number(r.activeCustomers || 0).toLocaleString()}</td>
                  <td><strong>GH₵${Number(r.netProfit || 0).toLocaleString()}</strong></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  };

  const renderSheffieldGameSection = (shef) => {
    const evalRes = evaluateSheffieldGame(shef);
    const completed = shef?.completedStages?.length || 0;
    const budget = shef?.g7?.budget || G7_DEFAULT_BUDGET;
    const fxPct = Number(shef?.g9?.fxIncreasePct ?? 15);
    const sellPrice = Number(shef?.g9?.sellingPrice ?? 15);
    const shock = calcCurrencyShock(fxPct, sellPrice);
    const budgetRows = [
      ['Product development & compliance', budget.product],
      ['Pricing research & management', budget.pricing],
      ['Distribution & trade development', budget.distribution],
      ['Marketing communications', budget.comms],
      ['Compliance & contingency reserve', budget.reserve],
    ];
    return `
      <div class="section">
        <div class="section-header"><h3>Decision Gaming (Expert · Sheffield Brew 9-Stage Baobab Simulation)</h3></div>
        <div class="section-body">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">OVERALL SCORE</small><strong>${evalRes.totalScore}% (${completed}/9 stages)</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 1 · ANCHOR FRAMEWORKS (15%)</small><strong>${evalRes.level1Pct}%</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 2 · ANALYTICAL DOMAINS (30%)</small><strong>${evalRes.level2Pct}%</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 3 · DIAGNOSTIC AND EXECUTION TOOLS (55%)</small><strong>${evalRes.level3Pct}%</strong></div>
          </div>

          <h4 style="margin:10px 0 6px;">Visual Performance Analytics</h4>
          ${renderSheffieldChartsHtml(shef, evalRes)}

          <h4 style="margin:10px 0 6px;">9-Stage Mastery Breakdown</h4>
          <table class="game-table" style="margin-bottom:12px;">
            <thead>
              <tr><th>Decision Game</th><th>Score</th><th>Max</th><th>Mastery</th></tr>
            </thead>
            <tbody>
              ${evalRes.games
                .map((g) => {
                  const pct = g.max > 0 ? Math.round((g.score / g.max) * 100) : 0;
                  return `<tr><td><b>${esc(g.name)}</b></td><td>${g.score}</td><td>${g.max}</td><td>${pct}%</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 1 · Anchor Framework (SOSTAC)</h4>
          <p style="margin:0 0 6px;">
            <b>Recall Answer:</b> ${esc(shef?.recalls?.g1_anchor?.input || '—')} (${shef?.recalls?.g1_anchor?.score || 0}/10 pts, ${shef?.recalls?.g1_anchor?.hintsUsed || 0} hints) &nbsp;|&nbsp;
            <b>Selected Sequence:</b> ${esc((shef?.g1?.selectedOrder || []).map((id) => G1_ELEMENTS.find((e) => e.id === id)?.label || id).join(' → ') || '—')}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Managerial Question</th><th>Student Selection</th><th>Expected Stage</th></tr></thead>
            <tbody>
              ${G1_QUESTIONS.map((q) => `<tr><td>${esc(q.q)}</td><td>${esc(shef?.g1?.matches?.[q.q] || '—')}</td><td>${esc(q.answer)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 2 · Macro-Environment (PESTEL)</h4>
          <p style="margin:0 0 6px;">
            <b>Analytical Domain:</b> ${esc(shef?.g2?.domain || '—')} &nbsp;|&nbsp;
            <b>Recall:</b> ${esc(shef?.recalls?.g2_framework?.input || '—')} (${shef?.recalls?.g2_framework?.score || 0}/10 pts) &nbsp;|&nbsp;
            <b>Missing Gap:</b> ${esc(shef?.g2?.missingGap || '—')}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Ghana Case Indicator</th><th>Student Classification</th><th>Expected</th></tr></thead>
            <tbody>
              ${G2_INDICATORS.map((ind) => `<tr><td>${esc(ind.text)}</td><td>${esc(shef?.g2?.classifications?.[ind.id] || '—')}</td><td>${esc(ind.expected.join(' / '))}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 3 · Industry Structure (Porter’s Five Forces)</h4>
          <p style="margin:0 0 6px;">
            <b>Recall:</b> ${esc(shef?.recalls?.g3_framework?.input || '—')} (${shef?.recalls?.g3_framework?.score || 0}/10 pts) &nbsp;|&nbsp;
            <b>Selected Forces:</b> ${esc((shef?.g3?.selectedForces || []).map((id) => G3_FORCES_BANK.find((f) => f.id === id)?.label || id).join(', ') || '—')} &nbsp;|&nbsp;
            <b>Board Decision:</b> ${esc(shef?.g3?.boardDecision || '—')}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Industry Indicator</th><th>Student Classification</th><th>Expected Force</th></tr></thead>
            <tbody>
              ${G3_INDICATORS.map((ind) => `<tr><td>${esc(ind.text)}</td><td>${esc(shef?.g3?.classifications?.[ind.id] || '—')}</td><td>${esc(ind.expected)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 4 · Organisational Capability &amp; Strategic Synthesis (SWOT / TOWS)</h4>
          <p style="margin:0 0 6px;"><b>Selected Frameworks:</b> ${esc((shef?.g4?.frameworks || []).join(', ') || '—')}</p>
          <table class="game-table" style="margin-bottom:8px;">
            <thead><tr><th>SWOT Card</th><th>Student Quadrant</th><th>Expected</th></tr></thead>
            <tbody>
              ${G4_SWOT_CARDS.map((c) => `<tr><td>${esc(c.text)}</td><td>${esc(shef?.g4?.swot?.[c.id] || '—')}</td><td>${esc(c.expected)}</td></tr>`).join('')}
            </tbody>
          </table>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>TOWS Pair</th><th>Student Strategic Option</th><th>Expected</th></tr></thead>
            <tbody>
              ${G4_TOWS_OPTIONS.map((o) => `<tr><td>${esc(o.pair)}</td><td>${esc(shef?.g4?.tows?.[o.id] || '—')}</td><td>${esc(o.expected)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 5 · Growth Direction, BCG Portfolio &amp; SMART Objectives</h4>
          <p style="margin:0 0 6px;">
            <b>Ansoff Recall:</b> ${esc(shef?.recalls?.g5_ansoff?.input || '—')} (${shef?.recalls?.g5_ansoff?.score || 0}/10 pts) &nbsp;|&nbsp;
            <b>Growth Direction:</b> ${esc(shef?.g5?.growthDirection || '—')} &nbsp;|&nbsp;
            <b>Objectives Framework:</b> ${esc(shef?.g5?.smartFramework || '—')}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>UK Brand</th><th>Annual Sales / Growth / Share</th><th>Student BCG</th><th>Expected</th></tr></thead>
            <tbody>
              ${G5_BCG_BRANDS.map((b) => `<tr><td>${esc(b.name)}</td><td>£${b.sales}m · ${b.growth}% · ${b.share}x</td><td>${esc(shef?.g5?.bcg?.[b.id] || '—')}</td><td>${esc(b.expected)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 6 · Market Entry, Competitive &amp; Customer Strategy (STP)</h4>
          <p style="margin:0 0 6px;">
            <b>Entry Mode:</b> ${esc(G6_ENTRY_MODES.find((m) => m.id === shef?.g6?.entryMode)?.label || shef?.g6?.entryMode || '—')} &nbsp;|&nbsp;
            <b>Competitive Strategy:</b> ${esc(shef?.g6?.compStrategy || '—')} &nbsp;|&nbsp;
            <b>Underage Compliance Excluded:</b> ${shef?.g6?.underageExcluded ? 'Yes' : 'No'}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Segmentation Variable</th><th>Student Category</th><th>Expected</th></tr></thead>
            <tbody>
              ${G6_SEGMENT_VARS.map((s) => `<tr><td>${esc(s.text)}</td><td>${esc(shef?.g6?.segments?.[s.id] || '—')}</td><td>${esc(s.expected)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 7 · Marketing Mix (4Ps → 4Cs) &amp; GH₵5,000,000 Budget Allocation</h4>
          <table class="game-table" style="margin-bottom:8px;">
            <thead><tr><th>Tactical Decision</th><th>Student 4P</th><th>Expected</th></tr></thead>
            <tbody>
              ${G7_4PS_DECISIONS.map((d) => `<tr><td>${esc(d.text)}</td><td>${esc(shef?.g7?.decisions?.[d.id] || '—')}</td><td>${esc(d.expected)}</td></tr>`).join('')}
            </tbody>
          </table>
          <table class="game-table" style="margin-bottom:8px;">
            <thead><tr><th>4P Element</th><th>Student 4C Equivalent</th><th>Expected</th></tr></thead>
            <tbody>
              ${G7_4CS_PAIRS.map((p) => `<tr><td>${esc(p.p)}</td><td>${esc(shef?.g7?.fourCs?.[p.p] || '—')}</td><td>${esc(p.expected)}</td></tr>`).join('')}
            </tbody>
          </table>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Budget Category</th><th>Allocation (%)</th><th>Amount (GH₵)</th></tr></thead>
            <tbody>
              ${budgetRows
                .map(([label, pct]) => `<tr><td>${esc(label)}</td><td>${Number(pct || 0)}%</td><td>GH₵${((5000000 * Number(pct || 0)) / 100).toLocaleString()}</td></tr>`)
                .join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 8 · 12-Month Implementation Gantt &amp; RACI</h4>
          <table class="game-table" style="margin-bottom:8px;">
            <thead><tr><th>Implementation Activity</th><th>Student Shaded Months</th></tr></thead>
            <tbody>
              ${G8_GANTT_ACTIVITIES.map((a) => {
                const row = shef?.g8?.gantt?.[a.id] || {};
                const ms = Object.keys(row).filter((m) => row[m]).map((m) => `M${m}`).join(', ');
                return `<tr><td>${esc(a.name)}</td><td>${esc(ms || 'None shaded')}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>RACI Activity</th><th>Student Owner</th><th>Expected Owner</th></tr></thead>
            <tbody>
              ${G8_RACI.map((r) => `<tr><td>${esc(r.activity)}</td><td>${esc(shef?.g8?.raci?.[r.id] || '—')}</td><td>${esc(r.expected)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 9 · Currency Shock &amp; Marketing Analytics</h4>
          <p style="margin:0 0 8px;">
            <b>FX Shock:</b> +${fxPct}% &nbsp;|&nbsp;
            <b>Selling Price:</b> GH₵${sellPrice.toFixed(2)} &nbsp;|&nbsp;
            <b>Revised Landed Cost:</b> GH₵${shock.revisedLandedCost.toFixed(2)} &nbsp;|&nbsp;
            <b>Unit Contribution:</b> GH₵${shock.contribution.toFixed(2)} (${shock.marginPct}%) &nbsp;|&nbsp;
            <b>Response:</b> ${esc(shef?.g9?.shockDecision || 'Not selected')}
          </p>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Metric</th><th>Student Answer</th><th>Expected Benchmark</th></tr></thead>
            <tbody>
              ${G9_ANALYTICS_QUESTIONS.map((q) => {
                const ans = shef?.g9?.analytics?.[q.id] ?? '—';
                const exp = q.unit === 'GH₵' ? `GH₵${q.expected.toFixed(2)}` : `${q.expected.toFixed(2)}%`;
                return `<tr><td>${esc(q.label)}</td><td>${esc(ans)}</td><td>${esc(exp)}</td></tr>`;
              }).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Strategic Consistency Audit</h4>
          <table class="game-table">
            <thead><tr><th>Relationship</th><th>Status</th><th>Assessment</th></tr></thead>
            <tbody>
              ${evalRes.consistencyChecks
                .map((c) => `<tr><td><b>${esc(c.label)}</b></td><td>${c.ok === true ? 'Coherent' : c.ok === false ? 'Inconsistency' : 'Pending'}</td><td>${esc(c.detail)}</td></tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  };

  const renderAdvocacyGameSection = (adv) => {
    const evalRes = evaluateAdvocacyGame(adv);
    const completed = adv?.completedStages?.length || 0;
    const selB = adv?.g3?.selectedBudget || [];
    const violated = evalRes.gates.filter((g) => g.violated);
    return `
      <div class="section">
        <div class="section-header"><h3>Decision Gaming (Expert · Business Advocacy &amp; GBS 21-Game Simulation)</h3></div>
        <div class="section-body">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">OVERALL SCORE</small><strong>${evalRes.totalScore}% (${evalRes.rawTotal || 0}/210 · ${completed}/21 games)</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 1 · ANCHOR FRAMEWORKS (12%)</small><strong>${evalRes.level1Pct}%</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 2 · ANALYTICAL DOMAINS (28%)</small><strong>${evalRes.level2Pct}%</strong></div>
            <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;"><small style="color:#64748b;display:block;font-size:10px;">LEVEL 3 · DIAGNOSTIC AND EXECUTION TOOLS (60%)</small><strong>${evalRes.level3Pct}%</strong></div>
          </div>

          <h4 style="margin:10px 0 6px;">21-Game Mastery Breakdown</h4>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Decision Game</th><th>Score</th><th>Max</th><th>Mastery</th></tr></thead>
            <tbody>
              ${evalRes.games
                .map((g) => {
                  const pct = g.max > 0 ? Math.round((g.score / g.max) * 100) : 0;
                  return `<tr><td><b>${esc(g.title)}</b></td><td>${g.score}</td><td>${g.max}</td><td>${pct}%</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 3 · GH₵600,000 Governance &amp; Responsibility Programme</h4>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Programme Item</th><th>Cost (GH₵)</th><th>Selected</th></tr></thead>
            <tbody>
              ${G3_BUDGET_ITEMS.map((b) => `<tr><td>${esc(b.label)}</td><td>GH₵${b.cost.toLocaleString()}</td><td>${selB.includes(b.id) ? 'Yes' : 'No'}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Decision Approval Status (DAS) Register</h4>
          <table class="game-table" style="margin-bottom:12px;">
            <thead><tr><th>Gate</th><th>Status</th><th>Details</th></tr></thead>
            <tbody>
              ${evalRes.gates.map((g) => `<tr><td><b>${esc(g.label)}</b></td><td>${g.violated ? '<span class="err-badge">NOT APPROVED</span>' : g.status === 'Approved' ? '<span class="ok-badge">APPROVED</span>' : '<span>PENDING APPROVAL</span>'}</td><td>${esc(g.detail)}</td></tr>`).join('')}
            </tbody>
          </table>

          <h4 style="margin:10px 0 6px;">Game 21 · Capstone Board Decision Record</h4>
          <p style="margin:0;">
            <b>Initial Decision:</b> ${esc(adv?.g21?.initialDecision || '—')} &nbsp;|&nbsp;
            <b>Final Decision:</b> ${esc(adv?.g21?.boardDecision || '—')}<br/>
            ${adv?.g21?.resolutionText ? `<b>Board Resolution:</b> ${esc(adv.g21.resolutionText)}<br/>` : ''}
            ${adv?.g21?.dissentNote ? `<b>Dissent / Uncertainty:</b> ${esc(adv.g21.dissentNote)}` : ''}
            ${adv?.g21?.revisionNote ? `<b>Revision Reflection:</b> ${esc(adv.g21.revisionNote)}` : ''}
            ${violated.length ? `<br/><span class="err-badge">Action Blocked: ${violated.length} hard gate(s) violated.</span>` : ''}
          </p>
        </div>
      </div>`;
  };

  const isAdvocacyGame =
    sim?.content?.decisionGame?.gameType === 'sheffield_advocacy' ||
    Boolean(resolvedGame?.advocacy);

  const isSheffieldGame =
    !isAdvocacyGame &&
    (sim?.content?.decisionGame?.gameType === 'sheffield_baobab' ||
      sim?.title?.toLowerCase().includes('sheffield brew') ||
      Boolean(resolvedGame?.sheffield));
  const level1Rounds = resolvedGame?.roundsHistory || [];
  const level2Rounds = resolvedGame?.acpl?.roundsHistory || [];
  const level2Played = level2Rounds.some((r) => r.round > 0);
  const gameHtml = isAdvocacyGame
    ? renderAdvocacyGameSection(resolvedGame?.advocacy)
    : isSheffieldGame
    ? renderSheffieldGameSection(resolvedGame?.sheffield)
    : [
        level1Rounds.length ? renderGameSection('Decision Gaming (Basic · Level 1) — Moves & Outcomes', resolvedGame) : '',
        level2Played ? renderGameSection('Decision Gaming (Basic · Level 2: ACPL) — Moves & Outcomes', resolvedGame.acpl) : '',
      ]
        .filter(Boolean)
        .join('');

  const memoHtml = resolvedMemo
    ? `
      <div class="section">
        <div class="section-header"><h3>Executive Strategy Memo to the Board</h3></div>
        <div class="section-body"><p style="white-space:pre-line">${esc(resolvedMemo)}</p></div>
      </div>`
    : '';

  const testScoreMeta = run?.state?.testResult?.scoreText
    ? ` &nbsp;|&nbsp; Graded Test: ${esc(run.state.testResult.scoreText)} (${run.state.testResult.percentage}%)`
    : run?.score !== null && run?.score !== undefined
    ? ` &nbsp;|&nbsp; Score: ${run.score}/100`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(sim?.title || 'Simulation')} — Student Submission & Solutions Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { background: #0f172a; color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0 0 6px; font-size: 19px; color: #ffffff; }
    .meta { font-size: 11px; color: #cbd5e1; }
    .section { border: 1px solid #cbd5e1; border-radius: 10px; margin-bottom: 18px; overflow: hidden; }
    .section-header { background: #f8fafc; padding: 10px 14px; border-bottom: 1px solid #e2e8f0; }
    .section-header h3 { margin: 0; font-size: 14px; color: #0f172a; }
    .section-body { padding: 12px 14px; }
    .q-box { margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    .q-box:last-child { border-bottom: none; margin-bottom: 0; }
    .q-title { font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
    .q-scen { margin: 4px 0 8px; color: #334155; font-size: 11.5px; white-space: pre-line; }
    .sub-box { margin-top: 8px; padding: 9px 11px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 11.5px; }
    .mono { font-family: ui-monospace, Menlo, monospace; margin-top: 4px; color: #334155; }
    .green { color: #15803d; }
    .muted { color: #64748b; }
    .ok-badge { color: #15803d; font-weight: 700; }
    .err-badge { color: #dc2626; font-weight: 700; }
    .target { margin-top: 6px; }
    .work-sheet { margin-top: 8px; border: 1px solid #d6d0c4; border-radius: 8px; background: #fffdf8; overflow: hidden; }
    .work-sheet-head { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #57534e; padding: 4px 10px; background: #f5f1e6; border-bottom: 1px solid #e7e2d8; }
    .work-svg { width: 100%; max-height: 220px; display: block; background-image: repeating-linear-gradient(to bottom, transparent, transparent 27px, #ebe6dc 27px, #ebe6dc 28px); }
    .work-legacy { margin: 0; padding: 8px 10px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; white-space: pre-wrap; }
    .guide { margin-top: 4px; color: #475569; }
    .response { margin-top: 6px; padding: 6px 8px; background: #fff; border-left: 3px solid #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f8fafc; text-transform: uppercase; font-size: 10px; color: #475569; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 24px; }
    .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
    .chart-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #fff; break-inside: avoid; }
    .chart-card h4 { margin: 0 0 6px; font-size: 12px; color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; }
    .pdf-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .pdf-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { body { margin: 14px; } .work-sheet, .chart-card { break-inside: avoid; } .pdf-bar { display: none; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <button class="pdf-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
  <div class="header">
    <h1>${esc(sim?.title || 'Simulation')} — Student Submission &amp; Solutions Report</h1>
    <div class="meta">
      Subject: ${esc(sim?.subject?.name || 'General')}
      ${run?.studentName ? ` &nbsp;|&nbsp; Student: ${esc(run.studentName)}` : ''}
      ${run?.studentId ? ` &nbsp;|&nbsp; Student ID: ${esc(run.studentId)}` : ''}
      ${run?.attemptNumber ? ` &nbsp;|&nbsp; Attempt #${run.attemptNumber}` : ''}
      ${testScoreMeta}
      &nbsp;|&nbsp; Generated: ${new Date().toLocaleDateString()}
    </div>
  </div>
  ${aiIntroHtml}
  ${renderQuestionSection('Curriculum Case Questions — Student Answers', c.questions || [])}
  ${renderQuestionSection('19-Metric Marketing Audit Lab — Student Answers', c.auditLab?.questions || [])}
  ${gameHtml}
  ${memoHtml}
  <div class="footer">© ${new Date().getFullYear()} Baobab Simulations • Intellectually Curious! • Simulation Submission Report</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}


// Focused PDF for ONLY the Graded Test the student just took (shows their score, answers & rendered working sheets)
export function openGradedTestPdf({ sim, run, testResult, answers, workings, aiIntro, existingWin }) {
  const c = sim?.content || {};
  const testQuestions = c.gradedTest?.questions || [];
  const win = existingWin || window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view/download the Test PDF.');
    return;
  }

  const resolvedAnswers = answers && Object.keys(answers).length > 0 ? answers : run?.answers || {};
  const resolvedWorkings = workings && Object.keys(workings).length > 0 ? workings : run?.state?.workings || {};
  const breakdownMap = new Map((testResult?.breakdown || []).map((b) => [b.key, b]));
  const totalTargets = testQuestions.reduce(
    (sum, q) => sum + (q.subQuestions || []).reduce((s2, s) => s2 + (s.targets || []).length, 0),
    0
  );
  const verifiedCorrect = Object.values(run?.verified || {}).filter((v) => v?.isCorrect).length;
  const scoreText =
    testResult?.scoreText ||
    run?.state?.testResult?.scoreText ||
    (totalTargets > 0 ? `${verifiedCorrect}/${totalTargets}` : '');
  const pct =
    testResult?.percentage ??
    run?.state?.testResult?.percentage ??
    run?.score ??
    (totalTargets > 0 ? Math.round((verifiedCorrect / totalTargets) * 100) : null);

  const aiTestIntroHtml = renderAiIntroHtml(
    aiIntro ||
      buildAiSimulationSummary({
        sim,
        run,
        answers: resolvedAnswers,
        verified: run?.verified || {},
        workings: resolvedWorkings,
        testResult: { scoreText, percentage: pct },
      })
  );

  const questionsHtml = testQuestions
    .map((q, qi) => {
      const subsHtml = (q.subQuestions || [])
        .map((s) =>
          (s.targets || [])
            .map((t) => {
              const k = `${q.id}::${s.id}::${t.id}`;
              const b = breakdownMap.get(k);
              const ans = b?.submittedValue ?? resolvedAnswers?.[k];
              const hasAns = ans !== undefined && ans !== null && String(ans).trim() !== '' && ans !== '—';
              const verifiedItem = run?.verified?.[k];
              const isCorrect = b ? b.isCorrect : verifiedItem?.isCorrect;
              const badge =
                isCorrect === true
                  ? '<span class="ok-badge">✓ Correct</span>'
                  : isCorrect === false
                  ? '<span class="err-badge">✗ Incorrect</span>'
                  : '';
              const workHtml = renderWorkingSvg(resolvedWorkings?.[k]);
              return `
                <div class="sub-box">
                  <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong></div>
                  <div class="target">
                    • ${esc(t.label)}: <strong>${hasAns ? esc(ans) : 'Not answered'}</strong>${hasAns && t.unit ? ` ${esc(t.unit)}` : ''} ${badge}
                  </div>
                  ${workHtml}
                </div>`;
            })
            .join('')
        )
        .join('');

      return `
        <div class="q-box">
          <div class="q-title">Question ${q.questionNumber || qi + 1}: ${esc(q.title)}</div>
          ${q.scenario ? `<p class="q-scen">${esc(q.scenario)}</p>` : ''}
          ${subsHtml}
        </div>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(c.gradedTest?.title || sim?.title || 'Graded Test')} — Test Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { background: #0f172a; color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .header-info { min-width: 0; }
    .header h1 { margin: 0 0 6px; font-size: 19px; color: #ffffff; }
    .meta { font-size: 11px; color: #cbd5e1; }
    .score-stamp {
      flex-shrink: 0;
      width: 78px;
      height: 78px;
      border-radius: 50%;
      border: 4px solid #ef4444;
      background: #fff5f5;
      color: #dc2626;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-weight: 900;
      line-height: 1.05;
      transform: rotate(-8deg);
      box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.25);
    }
    .score-stamp .score-main { font-size: 20px; letter-spacing: -0.02em; }
    .score-stamp .score-pct { font-size: 10px; font-weight: 700; color: #b91c1c; margin-top: 2px; }
    .q-box { margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    .q-title { font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
    .q-scen { margin: 4px 0 8px; color: #334155; font-size: 11.5px; white-space: pre-line; }
    .sub-box { margin-top: 8px; padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 11.5px; }
    .ok-badge { color: #15803d; font-weight: 700; margin-left: 6px; }
    .err-badge { color: #dc2626; font-weight: 700; margin-left: 6px; }
    .target { margin-top: 6px; }
    .work-sheet { margin-top: 8px; border: 1px solid #d6d0c4; border-radius: 8px; background: #fffdf8; overflow: hidden; }
    .work-sheet-head { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #57534e; padding: 4px 10px; background: #f5f1e6; border-bottom: 1px solid #e7e2d8; }
    .work-svg { width: 100%; max-height: 240px; display: block; background-image: repeating-linear-gradient(to bottom, transparent, transparent 27px, #ebe6dc 27px, #ebe6dc 28px); }
    .work-legacy { margin: 0; padding: 8px 10px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; white-space: pre-wrap; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 24px; }
    .pdf-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .pdf-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { body { margin: 14px; } .q-box, .work-sheet { break-inside: avoid; } .pdf-bar { display: none; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <button class="pdf-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
  <div class="header">
    <div class="header-info">
      <h1>${esc(c.gradedTest?.title || `${sim?.title} — Graded Test`)}</h1>
      <div class="meta">
        ${run?.studentName ? `Student: ${esc(run.studentName)}` : ''}
        ${run?.studentId ? ` &nbsp;|&nbsp; Student ID: ${esc(run.studentId)}` : ''}
        ${scoreText ? ` &nbsp;|&nbsp; Score: ${esc(scoreText)}${pct !== undefined && pct !== null ? ` (${pct}%)` : ''}` : ''}
        &nbsp;|&nbsp; Submitted: ${run?.submittedAt ? new Date(run.submittedAt).toLocaleString() : new Date().toLocaleString()}
      </div>
    </div>
    ${
      scoreText
        ? `<div class="score-stamp" aria-label="Test Score">
             <span class="score-main">${esc(scoreText)}</span>
             ${pct !== undefined && pct !== null ? `<span class="score-pct">${pct}%</span>` : ''}
           </div>`
        : ''
    }
  </div>
  ${aiTestIntroHtml}
  ${questionsHtml}
  <div class="footer">© ${new Date().getFullYear()} Baobab Simulations • Intellectually Curious! • Graded Test Submission Report</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}

// Opens a popup synchronously inside the click handler (preventing browser popup blockers)
// then fetches the submitted run and renders the student's PDF report (Graded Test or Full Submission).
export async function openRunPdf(fetchRunFn) {
  const win = window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view the submission PDF.');
    return;
  }
  win.document.open();
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Loading Submission PDF…</title>
     <style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;display:flex;align-items:center;justify-content:center;min-height:90vh;color:#334155;background:#f8fafc;margin:0;}</style>
     </head><body><div>Loading student submission PDF…</div></body></html>`
  );
  win.document.close();

  try {
    const d = await fetchRunFn();
    if (!d?.run) throw new Error('Submission not found.');
    let aiIntro = null;
    try {
      const g = d.run?.state?.game?.acpl?.roundsHistory?.some((r) => r.round > 0)
        ? d.run.state.game.acpl
        : d.run?.state?.game;
      const aiRes = await Promise.race([
        api('/simulations/ai-intro', {
          method: 'POST',
          body: {
            simTitle: d.simulation?.title,
            studentName: d.run?.studentName,
            gameState: g,
            memo: d.run?.state?.memo,
            testResult: d.run?.state?.testResult,
          },
        }),
        new Promise((resolve) => setTimeout(() => resolve(null), 4000)),
      ]);
      if (aiRes?.ok && aiRes.summary) aiIntro = aiRes.summary;
    } catch {}

    const isGradedTest =
      d.run?.state?.mode === 'GRADED_TEST' ||
      Boolean(d.run?.state?.testResult) ||
      String(d.run?.feedback || '').startsWith('Graded Test:');
    if (isGradedTest) {
      openGradedTestPdf({
        sim: d.simulation,
        run: d.run,
        testResult: d.run?.state?.testResult,
        answers: d.run.answers,
        workings: d.run.state?.workings,
        aiIntro,
        existingWin: win
      });
    } else {
      openSolutionsPdf({
        sim: d.simulation,
        run: d.run,
        answers: d.run.answers,
        verified: d.run.verified,
        workings: d.run.state?.workings,
        gameState: d.run.state?.game,
        memo: d.run.state?.memo,
        aiIntro,
        existingWin: win
      });
    }
  } catch (e) {
    win.document.open();
    win.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Error</title>
       <style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px;color:#b91c1c;}</style>
       </head><body><h3>Could not load submission PDF</h3><p>${esc(e?.message || 'Unknown error')}</p></body></html>`
    );
    win.document.close();
  }
}

// Standalone Decision Game Visualisation & Moves Report PDF (British English throughout)
export function openDecisionGamePdf({ simTitle, gameState, studentName, studentId, chartOrder, aiIntro, existingWin }) {
  const win = existingWin || window.open('', '_blank', 'width=1020,height=840');
  if (!win) {
    alert('Please allow pop-ups in your browser to view/download the Decision Game PDF.');
    return;
  }

  const rounds = gameState?.roundsHistory || [];
  const customDepts = gameState?.roundDecisions?.customDepartments || [];
  const latest = rounds[rounds.length - 1] || {};
  const simulatedRounds = rounds.filter((r) => r.round > 0);
  const cumulativeProfit = simulatedRounds.reduce((acc, r) => acc + (Number(r.netProfit) || 0), 0);
  const totalCapital = simulatedRounds.reduce((acc, r) => acc + extractRoundMoves(r, customDepts).totalSpend, 0);
  const latestMoves = simulatedRounds.length
    ? extractRoundMoves(simulatedRounds[simulatedRounds.length - 1], customDepts)
    : extractRoundMoves(
        {
          departmentBudgets: gameState?.roundDecisions?.departmentBudgets || {},
          activeInitiatives: gameState?.roundDecisions?.selectedInitiatives || [],
          customDepartments: customDepts,
        },
        customDepts
      );

  const aiDecisionIntroHtml = renderAiIntroHtml(
    aiIntro || buildAiDecisionSummary({ simTitle, gameState, studentName })
  );

  const roundsHtml = rounds
    .map((r) => {
      const m = extractRoundMoves(r, customDepts);
      const movesHtml =
        r.round === 0
          ? '<span class="muted">Starting baseline (no decisions taken)</span>'
          : `
            <div class="moves-list">
              ${
                m.departments.length
                  ? m.departments
                      .map(
                        (d) =>
                          `<span class="chip">${esc(d.title)}: <strong>GH₵${d.amount.toLocaleString()}</strong></span>`
                      )
                      .join('')
                  : '<span class="muted">No marketing activity capital allocated</span>'
              }
              ${
                m.programmes.length
                  ? m.programmes
                      .map(
                        (p) =>
                          `<span class="chip prog">Programme — ${esc(p.name)}: <strong>GH₵${Number(p.cost || 0).toLocaleString()}</strong></span>`
                      )
                      .join('')
                  : ''
              }
            </div>
            <div class="muted" style="margin-top:4px;font-size:10.5px;">Total Capital Deployed: <strong>GH₵${m.totalSpend.toLocaleString()}</strong></div>
            ${r.rationale ? `<div style="margin-top:5px;padding:5px 7px;background:#f8fafc;border-left:2px solid #2563eb;font-size:10.5px;color:#334155;"><strong>Rationale:</strong> ${esc(r.rationale)}</div>` : ''}`;

      return `
        <tr>
          <td><strong>${r.round === 0 ? 'Baseline' : `Quarter ${r.round} (Q${r.round})`}</strong></td>
          <td>${movesHtml}</td>
          <td>GH₵${Number(r.revenue || 0).toLocaleString()}</td>
          <td><strong>${esc(r.marketShare)}%</strong></td>
          <td><strong>${esc(r.retentionRate)}%</strong></td>
          <td>GH₵${esc(r.cac)}</td>
          <td>GH₵${Number(r.clv || 0).toLocaleString()}</td>
          <td>${Number(r.activeCustomers || 0).toLocaleString()}</td>
          <td><strong>GH₵${Number(r.netProfit || 0).toLocaleString()}</strong></td>
        </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8" />
  <title>${esc(simTitle || 'Decision Game')} — Performance &amp; Moves Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 26px; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .pdf-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .pdf-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .header { background: #0f172a; color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 16px; }
    .header h1 { margin: 0 0 6px; font-size: 19px; color: #fff; }
    .meta { font-size: 11px; color: #cbd5e1; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .kpi small { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 700; }
    .kpi strong { font-size: 16px; color: #0f172a; }
    .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
    .card, .chart-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; background: #fff; break-inside: avoid; }
    .card h3, .chart-card h4 { margin: 0 0 8px; font-size: 13px; color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; }
    .moves-list { display: flex; flex-wrap: wrap; gap: 4px; }
    .chip { display: inline-block; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 2px 6px; font-size: 10px; color: #0f172a; }
    .chip.prog { background: #eff6ff; border-color: #bfdbfe; color: #1e40af; }
    .muted { color: #64748b; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; text-transform: uppercase; font-size: 9.5px; color: #475569; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 20px; }
    @media print { body { margin: 12px; } .pdf-bar { display: none; } .chart-grid { grid-template-columns: 1fr 1fr; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <button class="pdf-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
  <div class="header">
    <h1>${esc(simTitle || 'Strategic Decision Game')} — Visualisation &amp; Moves Report</h1>
    <div class="meta">
      ${studentName ? `Participant: ${esc(studentName)} &nbsp;|&nbsp; ` : ''}
      ${studentId ? `Index Number: ${esc(studentId)} &nbsp;|&nbsp; ` : ''}
      Quarters Simulated: ${simulatedRounds.length} &nbsp;|&nbsp;
      Generated: ${new Date().toLocaleDateString('en-GB')}
    </div>
  </div>

  ${aiDecisionIntroHtml}

  <div class="kpi-grid">
    <div class="kpi"><small>Final Market Share</small><strong>${latest.marketShare ?? '—'}%</strong></div>
    <div class="kpi"><small>Final Retention Rate</small><strong>${latest.retentionRate ?? '—'}%</strong></div>
    <div class="kpi"><small>Active Customers</small><strong>${Number(latest.activeCustomers || 0).toLocaleString()}</strong></div>
    <div class="kpi"><small>Cumulative Net Profit</small><strong>GH₵${cumulativeProfit.toLocaleString()}</strong></div>
  </div>

  ${renderDecisionChartsGrid({ rounds, latestMoves, chartOrder })}

  <div class="card">
    <h3>Quarter-by-Quarter Decisions Taken (Moves) &amp; Resulting Outcomes (Total Capital Utilised: GH₵${totalCapital.toLocaleString()})</h3>
    <table>
      <thead>
        <tr>
          <th>Quarter</th>
          <th>Decisions Taken (Moves)</th>
          <th>Revenue</th>
          <th>Market Share</th>
          <th>Retention</th>
          <th>CAC</th>
          <th>CLV</th>
          <th>Active Customers</th>
          <th>Net Profit</th>
        </tr>
      </thead>
      <tbody>${roundsHtml}</tbody>
    </table>
  </div>

  <div class="footer">© ${new Date().getFullYear()} Baobab Simulations • Intellectually Curious! • Strategic Decision Game Report</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}
