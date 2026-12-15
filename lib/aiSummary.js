// Seeded per-user randomization + AI-Assisted Decision/Simulation Intro synthesis

export function shuffleWithSeed(items = [], seedStr = 'default') {
  const arr = [...items];
  if (arr.length <= 1) return arr;

  // FNV-1a 32-bit hash
  let h = 2166136261;
  const s = String(seedStr || 'default');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0 || 1;
  const nextRand = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildAiDecisionSummary({ simTitle = 'Strategic Decision Game', gameState, memo = '', studentName = '' }) {
  const rounds = Array.isArray(gameState?.roundsHistory) ? gameState.roundsHistory : [];
  const simulated = rounds.filter((r) => r.round > 0);
  const base = rounds.find((r) => r.round === 0) || rounds[0] || {};
  const latest = simulated[simulated.length - 1] || base;
  const currentDecisions = gameState?.roundDecisions || {};

  if (simulated.length === 0) {
    const pendingNotes = String(currentDecisions.rationale || '').trim();
    const pendingElements = currentDecisions.selectedElements || [];
    const pendingActs = currentDecisions.selectedActivities || currentDecisions.selectedDepartments || [];
    return {
      headline: `AI-Assisted Overview — ${simTitle}`,
      rationaleSummary: pendingNotes
        ? `Current draft rationale notes: "${pendingNotes}"`
        : 'No quarter rationale notes have been submitted yet. Add your rationale before simulating to generate a complete strategic narrative.',
      decisionsSummary:
        pendingElements.length || pendingActs.length
          ? `Draft selections include ${pendingElements.length ? `elements (${pendingElements.join(', ')})` : ''}${pendingElements.length && pendingActs.length ? ' and ' : ''}${pendingActs.length ? `${pendingActs.length} funded marketing activity(ies)` : ''}.`
          : 'No marketing elements or activity budgets have been simulated yet.',
      outcomesSummary: `Baseline benchmarks stand at Revenue GH₵${Number(base.revenue || 0).toLocaleString()}, Market Share ${base.marketShare ?? 0}%, and Net Profit GH₵${Number(base.netProfit || 0).toLocaleString()}.`,
    };
  }

  // 1. Rationale Notes Synthesis
  const rationales = simulated
    .map((r) => (r.rationale ? `Q${r.round}: "${String(r.rationale).trim()}"` : null))
    .filter(Boolean);
  const memoText = String(memo || '').trim();
  const rationaleSummary = rationales.length
    ? `${studentName ? `${studentName}'s` : 'The team’s'} strategic rationale evolved across ${simulated.length} simulated quarter(s)/round(s): ${rationales.slice(-2).join(' · ')}${memoText ? ` Executive Memo emphasis: "${memoText.slice(0, 180)}${memoText.length > 180 ? '…' : ''}"` : ''}`
    : memoText
    ? `Executive Memo focus: "${memoText.slice(0, 220)}${memoText.length > 220 ? '…' : ''}"`
    : `Decisions were executed across ${simulated.length} quarter(s)/round(s) without written rationale notes.`;

  // 2. Decisions Taken Synthesis
  const totalCapital = simulated.reduce((s, r) => s + (Number(r.budget) || 0), 0);
  const latestBudgets = latest.departmentBudgets || {};
  const topActs = Object.entries(latestBudgets)
    .filter(([, amt]) => Number(amt) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 3)
    .map(([k, amt]) => `${k.replace(/^q\d+_/, '').replace(/_/g, ' ')} (GH₵${Number(amt).toLocaleString()})`);
  const elementAudit = latest.elementAudit;
  const elementNote = elementAudit
    ? ` Identified ${elementAudit.correctElements?.length || 0} true Marketing Element(s) with ${elementAudit.elementScore ?? 0}% accuracy${elementAudit.wrongElements?.length ? ` (${elementAudit.wrongElements.length} distractor(s) selected)` : ''}.`
    : '';
  const channelsCount = Array.isArray(latest.activeInitiatives) ? latest.activeInitiatives.length : 0;

  const decisionsSummary = `Total capital deployed across ${simulated.length} period(s) reached GH₵${totalCapital.toLocaleString()}. In the latest period (${latest.label || `Q${latest.round}`}), primary allocations targeted ${topActs.length ? topActs.join(', ') : 'core marketing operations'}${channelsCount ? `, supported by ${channelsCount} acquisition channel/programme(s)` : ''}.${elementNote}`;

  // 3. Outcomes Synthesis
  const cumProfit = simulated.reduce((s, r) => s + (Number(r.netProfit) || 0), 0);
  const revDelta = Number(latest.revenue || 0) - Number(base.revenue || 0);
  const shareDelta = Number((Number(latest.marketShare || 0) - Number(base.marketShare || 0)).toFixed(1));
  const retStr = latest.retentionRate !== undefined ? `, Retention ${latest.retentionRate}%` : '';
  const defStr = latest.defectionRate !== undefined ? `, Defection ${latest.defectionRate}%` : '';
  const aiptStr = latest.aipt !== undefined ? `, AIPT ${latest.aipt} days` : '';
  const clvStr = latest.clv !== undefined ? `, CLV GH₵${Number(latest.clv || 0).toLocaleString()}` : '';

  const outcomesSummary = `Cumulative Net Profit stands at GH₵${cumProfit.toLocaleString()}, with latest Revenue at GH₵${Number(latest.revenue || 0).toLocaleString()} (${revDelta >= 0 ? '+' : ''}GH₵${revDelta.toLocaleString()} vs. baseline) and Market Share at ${latest.marketShare ?? 0}% (${shareDelta >= 0 ? '+' : ''}${shareDelta} pts)${retStr}${defStr}${aiptStr}${clvStr}.`;

  return {
    headline: `AI-Assisted Executive Intro — ${simTitle}`,
    rationaleSummary,
    decisionsSummary,
    outcomesSummary,
  };
}

export function buildAiSimulationSummary({
  sim,
  run,
  answers = {},
  verified = {},
  workings = {},
  gameState = null,
  memo = '',
  testResult = null,
}) {
  const title = sim?.title || 'Business Simulation';
  const studentName = run?.studentName || '';
  const ansCount = Object.values(answers || {}).filter((v) => v !== undefined && v !== null && String(v).trim() !== '').length;
  const verList = Object.values(verified || {});
  const correctCount = verList.filter((v) => v?.isCorrect).length;
  const workingCount = Object.values(workings || {}).filter((pages) =>
    Array.isArray(pages) && pages.some((pg) => (Array.isArray(pg) ? pg.length > 0 : pg?.strokes?.length > 0 || Boolean(pg?.text?.trim())))
  ).length;

  const acplHasRounds = gameState?.acpl?.roundsHistory?.some((r) => r.round > 0);
  const l1HasRounds = gameState?.roundsHistory?.some((r) => r.round > 0);
  const activeGame = acplHasRounds ? gameState.acpl : l1HasRounds ? gameState : null;
  const gameSummary = activeGame
    ? buildAiDecisionSummary({ simTitle: title, gameState: activeGame, memo, studentName })
    : null;

  const testLine = testResult?.scoreText
    ? `Graded Test score achieved: ${testResult.scoreText} (${testResult.percentage ?? 0}%).`
    : verList.length > 0
    ? `Server-verified quantitative accuracy: ${correctCount}/${verList.length} (${Math.round((correctCount / verList.length) * 100)}%).`
    : `${ansCount} calculation target(s) answered.`;

  return {
    headline: `AI-Assisted Simulation Intro — ${title}`,
    rationaleSummary: gameSummary
      ? gameSummary.rationaleSummary
      : memo
      ? `Executive / analytical notes: "${String(memo).trim().slice(0, 220)}"`
      : `${studentName || 'The student'} documented quantitative working across ${workingCount} working sheet(s) to support their derivations.`,
    decisionsSummary: gameSummary
      ? gameSummary.decisionsSummary
      : `Completed ${ansCount} quantitative response(s) with ${workingCount} attached digital working sheet(s).`,
    outcomesSummary: gameSummary
      ? `${testLine} ${gameSummary.outcomesSummary}`
      : testLine,
  };
}
