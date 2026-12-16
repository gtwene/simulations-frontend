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
    const draftPart =
      pendingElements.length || pendingActs.length
        ? `Draft selections currently include ${pendingElements.length ? `elements (${pendingElements.join(', ')})` : ''}${pendingElements.length && pendingActs.length ? ' and ' : ''}${pendingActs.length ? `${pendingActs.length} funded marketing activity(ies)` : ''}. `
        : '';
    const notePart = pendingNotes
      ? `Current draft rationale notes state: "${pendingNotes}". `
      : '';
    return {
      headline: `AI-Assisted Overview — ${simTitle}`,
      narrative: `${notePart}${draftPart}Baseline benchmarks stand at Revenue GH₵${Number(base.revenue || 0).toLocaleString()}, Market Share ${base.marketShare ?? 0}%, and Net Profit GH₵${Number(base.netProfit || 0).toLocaleString()}.`,
    };
  }

  // 1. Rationale Notes
  const rationales = simulated
    .map((r) => (r.rationale ? `in Q${r.round} ("${String(r.rationale).trim()}")` : null))
    .filter(Boolean);
  const memoText = String(memo || '').trim();
  const rationaleSentence = rationales.length
    ? `${studentName || 'The participant'} grounded their strategy across ${simulated.length} simulated period(s) ${rationales.slice(-2).join(' and ')}${memoText ? `, further noting in the executive memo: "${memoText.slice(0, 160)}${memoText.length > 160 ? '…' : ''}"` : ''}.`
    : memoText
    ? `${studentName || 'The participant'} outlined their strategic direction in the executive memo: "${memoText.slice(0, 200)}${memoText.length > 200 ? '…' : ''}".`
    : `${studentName || 'The participant'} completed ${simulated.length} simulated period(s) in ${simTitle}.`;

  // 2. Decisions Taken
  const totalCapital = simulated.reduce((s, r) => s + (Number(r.budget) || 0), 0);
  const latestBudgets = latest.departmentBudgets || {};
  const topActs = Object.entries(latestBudgets)
    .filter(([, amt]) => Number(amt) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 3)
    .map(([k, amt]) => `${k.replace(/^q\d+_/, '').replace(/_/g, ' ')} (GH₵${Number(amt).toLocaleString()})`);
  const elementAudit = latest.elementAudit;
  const elementClause = elementAudit
    ? `, achieving ${elementAudit.elementScore ?? 0}% accuracy in identifying true Marketing Elements${elementAudit.wrongElements?.length ? ` (${elementAudit.wrongElements.length} distractor(s) chosen)` : ''}`
    : '';
  const channelsCount = Array.isArray(latest.activeInitiatives) ? latest.activeInitiatives.length : 0;

  const decisionsSentence = `Across these periods, total marketing capital deployed reached GH₵${totalCapital.toLocaleString()}, with the latest allocation (${latest.label || `Q${latest.round}`}) prioritising ${topActs.length ? topActs.join(', ') : 'core marketing operations'}${channelsCount ? ` alongside ${channelsCount} acquisition channel/programme(s)` : ''}${elementClause}.`;

  // 3. Outcomes
  const cumProfit = simulated.reduce((s, r) => s + (Number(r.netProfit) || 0), 0);
  const revDelta = Number(latest.revenue || 0) - Number(base.revenue || 0);
  const shareDelta = Number((Number(latest.marketShare || 0) - Number(base.marketShare || 0)).toFixed(1));
  const retStr = latest.retentionRate !== undefined ? `, Retention Rate ${latest.retentionRate}%` : '';
  const defStr = latest.defectionRate !== undefined ? `, Defection Rate ${latest.defectionRate}%` : '';
  const aiptStr = latest.aipt !== undefined ? `, AIPT ${latest.aipt} days` : '';
  const clvStr = latest.clv !== undefined ? `, and CLV GH₵${Number(latest.clv || 0).toLocaleString()}` : '';

  const outcomesSentence = `As a result, cumulative Net Profit reached GH₵${cumProfit.toLocaleString()}, with latest Revenue at GH₵${Number(latest.revenue || 0).toLocaleString()} (${revDelta >= 0 ? '+' : ''}GH₵${revDelta.toLocaleString()} vs. baseline), Market Share at ${latest.marketShare ?? 0}% (${shareDelta >= 0 ? '+' : ''}${shareDelta} pts)${retStr}${defStr}${aiptStr}${clvStr}.`;

  return {
    headline: `AI-Assisted Executive Intro — ${simTitle}`,
    narrative: `${rationaleSentence} ${decisionsSentence} ${outcomesSentence}`,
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

  const testSentence = testResult?.scoreText
    ? `${studentName || 'The student'} completed the graded test with a score of ${testResult.scoreText} (${testResult.percentage ?? 0}%), submitting ${ansCount} response(s) supported by ${workingCount} digital working sheet(s).`
    : verList.length > 0
    ? `${studentName || 'The student'} answered ${ansCount} quantitative target(s) supported by ${workingCount} digital working sheet(s), achieving ${correctCount}/${verList.length} (${Math.round((correctCount / verList.length) * 100)}%) server-verified accuracy.`
    : `${studentName || 'The student'} completed ${ansCount} quantitative response(s) supported by ${workingCount} digital working sheet(s)${memo ? ` and noted in the executive memo: "${String(memo).trim().slice(0, 180)}"` : ''}.`;

  return {
    headline: `AI-Assisted Executive Intro — ${title}`,
    narrative: gameSummary ? `${testSentence} ${gameSummary.narrative}` : testSentence,
  };
}
