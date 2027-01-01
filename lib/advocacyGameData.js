/**
 * Baobab Business Advocacy & Government, Business and Society Relations Decision Game
 * Expert Tier: Sheffield Brew Company Ltd — Responsible Market Entry, Corporate Citizenship & Public Affairs in Ghana
 * 21 Interconnected Decision Games across 5 Course Units + Capstone (12% Level 1 / 28% Level 2 / 60% Level 3)
 */

export const ADVOCACY_UNITS = [
  { id: 'u1', label: 'Unit I · Business & Society', games: [1, 2, 3, 4] },
  { id: 'u2', label: 'Unit II · Governance & Public Affairs', games: [5, 6, 7] },
  { id: 'u3', label: 'Unit III · Business Ethics', games: [8, 9, 10, 11] },
  { id: 'u4', label: 'Unit IV · External Stakeholders', games: [12, 13, 14, 15, 16, 17] },
  { id: 'u5', label: 'Unit V · Internal Stakeholders', games: [18, 19, 20] },
  { id: 'cap', label: 'Capstone · Board Control', games: [21] },
];

export const ADVOCACY_STAGES = [
  { id: 1, unit: 'u1', short: '1. Anchor', title: 'Game 1: Selecting the overall business–society framework', level: 'Level 1 · Anchor Frameworks', max: 9 },
  { id: 2, unit: 'u1', short: '2. Legitimacy', title: 'Game 2: Legitimacy, pluralism & corporate power', level: 'Level 2 & 3 · External Legitimacy', max: 5 },
  { id: 3, unit: 'u1', short: '3. CSR & Budget', title: 'Game 3: Corporate citizenship, CSR & GH₵600k ledger', level: 'Level 2 & 3 · Citizenship & Budget', max: 5 },
  { id: 4, unit: 'u1', short: '4. Stakeholders', title: 'Game 4: Stakeholder identification & dynamic salience', level: 'Level 2 & 3 · Salience (P/L/U)', max: 5 },
  { id: 5, unit: 'u2', short: '5. Governance', title: 'Game 5: Corporate governance, conflicts & RACI', level: 'Level 2 & 3 · Board Oversight', max: 4 },
  { id: 6, unit: 'u2', short: '6. Public Affairs', title: 'Game 6: Nonmarket strategy & corporate public affairs', level: 'Level 2 & 3 · 4Is & Policy', max: 4 },
  { id: 7, unit: 'u2', short: '7. Risk & Crisis', title: 'Game 7: Issues, risk matrix & expected loss', level: 'Level 2 & 3 · ERM Matrix', max: 4 },
  { id: 8, unit: 'u3', short: '8. Moral Ethics', title: 'Game 8: Ethical frameworks & warehouse options', level: 'Level 2 & 3 · Moral Philosophy', max: 5 },
  { id: 9, unit: 'u3', short: '9. Org Integrity', title: 'Game 9: Personal ethics, culture & anti-bribery', level: 'Level 2 & 3 · Integrity Gates', max: 4 },
  { id: 10, unit: 'u3', short: '10. Data Tech', title: 'Game 10: Data ethics, privacy & automation', level: 'Level 2 & 3 · Privacy & Act 843', max: 4 },
  { id: 11, unit: 'u3', short: '11. Global Rights', title: 'Game 11: Ethics in the global arena & UNGPs', level: 'Level 2 & 3 · Human Rights DD', max: 4 },
  { id: 12, unit: 'u4', short: '12. Regulation', title: 'Game 12: Business, government & Ghana regulators', level: 'Level 2 & 3 · Regulatory Map', max: 4 },
  { id: 13, unit: 'u4', short: '13. Public Policy', title: 'Game 13: Packaging recovery consultation & policy', level: 'Level 2 & 3 · Policy Cycle', max: 6 },
  { id: 14, unit: 'u4', short: '14. Info Audit', title: 'Game 14: Consumer information & truthful labelling', level: 'Level 2 & 3 · Consumer Rights', max: 3 },
  { id: 15, unit: 'u4', short: '15. Batch Recall', title: 'Game 15: Product safety crisis & emergency reserve', level: 'Level 2 & 3 · Safety & SCCT', max: 6 },
  { id: 16, unit: 'u4', short: '16. Environment', title: 'Game 16: Sustainability, water intensity & recovery', level: 'Level 2 & 3 · Natural Capital', max: 5 },
  { id: 17, unit: 'u4', short: '17. Community', title: 'Game 17: Community engagement & grievance remedy', level: 'Level 2 & 3 · Social Capital', max: 4 },
  { id: 18, unit: 'u5', short: '18. Workplace', title: 'Game 18: Employee stakeholders, voice & turnover', level: 'Level 2 & 3 · Labour Relations', max: 3 },
  { id: 19, unit: 'u5', short: '19. Safety/Privacy', title: 'Game 19: Occupational safety, health & privacy', level: 'Level 2 & 3 · OSH & Controls', max: 4 },
  { id: 20, unit: 'u5', short: '20. Equity', title: 'Game 20: Equality, discrimination & affirmative action', level: 'Level 2 & 3 · Act 1121 Equity', max: 4 },
  { id: 21, unit: 'cap', short: '21. Board Gate', title: 'Game 21: Capstone Board decision, pulse & control', level: 'Level 1 & 3 · Integrated Gate', max: 8 },
];

export const ADVOCACY_RECALLS = {
  g1_anchor: {
    preamble:
      'Sheffield Brew’s management seeks to align its corporate responsibilities with emerging social issues, determine how the company should respond, and evaluate the resulting performance.',
    prompt: 'Which theory should management adopt to guide these decisions?',
    accepted: ['csp', 'carroll csp', 'corporate social performance', 'wood csp', 'carroll and wood', 'csr pyramid', 'stakeholder management'],
    hints: [
      { label: 'Hint 1 — Conceptual clue', text: 'It integrates principles of responsibility, processes of responsiveness, and observable social outcomes.' },
      { label: 'Hint 2 — Theoretical clue', text: 'Developed by Archie Carroll (1979/1991) and expanded by Donna J. Wood (1991).' },
      { label: 'Hint 3 — Recognition choices', options: ['Corporate Social Performance (Carroll/Wood CSP)', 'SOSTAC Marketing Plan', 'BCG Growth-Share Matrix', 'Ansoff Matrix', 'Porter’s Five Forces'] },
    ],
    feedbackCorrect: 'Correct! Carroll & Wood’s Corporate Social Performance (CSP) model provides the complete business–society anchor.',
    feedbackWrong: 'Look for a comprehensive business–society anchor connecting principles, processes, and social outcomes.',
  },
  g2_legitimacy: {
    preamble:
      'Although Sheffield Brew has secured the necessary operating licences in Ghana, management recognises that its long-term success also depends on public acceptance, moral approval and society’s recognition of its business activities as appropriate.',
    prompt: 'You have been asked to recommend a theory that explains the need for Sheffield Brew to secure these forms of social acceptance beyond its statutory licences?',
    accepted: ['legitimacy', 'legitimacy theory', 'suchman', 'suchman legitimacy'],
    hints: [
      { label: 'Hint 1 — Conceptual clue', text: 'Distinguishes practical self-interest, normative approval, and taken-for-granted understandability.' },
      { label: 'Hint 2 — Theoretical clue', text: 'Formulated by Mark Suchman (1995) and linked to the "social licence to operate".' },
      { label: 'Hint 3 — Recognition choices', options: ['Legitimacy Theory (Suchman)', 'Agency Theory', 'Transaction Cost Economics', 'BCG Matrix'] },
    ],
    feedbackCorrect: 'Correct! Legitimacy Theory explains pragmatic, moral, and cognitive social acceptance beyond legal permits.',
    feedbackWrong: 'Consider the theory distinguishing pragmatic, moral, and cognitive acceptance.',
  },
  g4_salience: {
    preamble:
      'Sheffield Brew’s management faces competing demands from government regulators, local communities, investors and civil society organisations. Management must prioritise these claims based on the statuses of these entities and the attention they require.',
    prompt: 'Which management model should be adopted to prioritise these competing claims?',
    accepted: ['stakeholder salience', 'salience', 'mitchell agle wood', 'mitchell, agle and wood', 'freeman'],
    hints: [
      { label: 'Hint 1 — Conceptual clue', text: 'It classifies stakeholders into latent, expectant, and definitive groups.' },
      { label: 'Hint 2 — Theoretical clue', text: 'Proposed by Mitchell, Agle, and Wood (1997) using Power, Legitimacy, and Urgency.' },
      { label: 'Hint 3 — Recognition choices', options: ['Stakeholder Salience Model (Mitchell, Agle & Wood)', 'PESTEL Framework', 'Porter’s Generic Strategies', 'PDCA Cycle'] },
    ],
    feedbackCorrect: 'Correct! Mitchell, Agle & Wood’s Stakeholder Salience model classifies claims by Power, Legitimacy, and Urgency.',
    feedbackWrong: 'Identify the model built on Power, Legitimacy, and Urgency.',
  },
  g5_agency: {
    preamble:
      'Sheffield Brew’s Ghana subsidiary has a combined Chair/CEO, a local investor director linked to a proposed packaging supplier, and a quality manager reporting to the sales director under launch pressure.',
    prompt: 'Which governance theory explains the conflicting interests and information asymmetry between Sheffield Brew’s owners and delegated managers?',
    accepted: ['agency', 'agency theory', 'principal agent', 'principal-agent'],
    hints: [
      { label: 'Hint 1 — Conceptual clue', text: 'Focuses on monitoring, independent oversight, and aligned incentives when control is delegated.' },
      { label: 'Hint 2 — Theoretical clue', text: 'Contrasted with stewardship theory and resource-dependence theory.' },
      { label: 'Hint 3 — Recognition choices', options: ['Agency Theory', 'Uppsala Model', 'Carroll’s Pyramid', 'SCCT'] },
    ],
    feedbackCorrect: 'Correct! Agency Theory diagnoses conflicts of interest and information asymmetry between owners and managers.',
    feedbackWrong: 'Look for the governance theory examining principal–agent conflicts and oversight.',
  },
};

export const G1_RELATIONS = [
  { id: 'r2', text: 'Selling beer to licensed urban retailers & distributors', expected: 'Commercial (market)' },
  { id: 'r1', text: 'Consulting FDA/EPA regulators on packing & safety standards', expected: 'Legislative (nonmarket)' },
  { id: 'r7', text: 'Providing accessible community dialogue & water/waste remedy', expected: 'Social responsibility (nonmarket)' },
  { id: 'r5', text: 'Hiring Ghana subsidiary warehouse staff & paying wages', expected: 'Commercial (market)' },
  { id: 'r3', text: 'Filing GRA excise tax returns & statutory permits', expected: 'Legislative (nonmarket)' },
  { id: 'r8', text: 'Purchasing packaging materials from local suppliers', expected: 'Commercial (market)' },
  { id: 'r4', text: 'Funding worker health/safety training & ethical sourcing checks', expected: 'Social responsibility (nonmarket)' },
  { id: 'r6', text: 'Board oversight, independent audit & conflict-of-interest recusal', expected: 'Corporate governance' },
  { id: 'r9', text: 'Participating in public consultation on container recovery policy', expected: 'Legislative (nonmarket)' },
];

export const G2_STATEMENTS = [
  { id: 's1', text: '“We want to believe that Sheffield Brew supplies wholesome products and also pays suppliers fairly.”', expected: 'Pragmatic legitimacy' },
  { id: 's2', text: '“The community expects an independent response to safety concerns and the issue of fair treatment of employees.”', expected: 'Moral legitimacy' },
  { id: 's3', text: '“It is unclear to us why the company is here and whether its business model fits local expectations.”', expected: 'Cognitive legitimacy gap' },
  { id: 's4', text: '“Do not assume that your business has a licence therefore it has all the social approval it needs.”', expected: 'Conflates legal permit with legitimacy' },
  { id: 's5', text: '“We know that public decisions must involve independently represented interests, not just business and government.”', expected: 'Pluralism' },
];

export const G3_BUDGET_ITEMS = [
  { id: 'b_quality', label: 'Product quality & independent compliance verification', cost: 90000, required: true },
  { id: 'b_privacy', label: 'Privacy & data governance controls', cost: 65000, required: true },
  { id: 'b_safety', label: 'Worker health/safety improvement & training', cost: 85000, required: true },
  { id: 'b_water', label: 'Independent water/waste assessment & monitoring', cost: 100000, required: false },
  { id: 'b_grievance', label: 'Accessible community dialogue & grievance mechanism', cost: 80000, required: false },
  { id: 'b_packaging', label: 'Packaging return/recovery feasibility & verification', cost: 100000, required: false },
  { id: 'b_supplier', label: 'Supplier labour & responsible sourcing due diligence', cost: 80000, required: false },
  { id: 'b_sponsor', label: 'High-profile event sponsorship', cost: 120000, required: false, warning: true },
];

export const G4_CLAIMS = [
  { id: 'c1', text: 'Product safety regulator (P=1, L=1, U=1)', expected: 'Definitive' },
  { id: 'c2', text: 'Workers with urgent safety claim, low leverage (P=0, L=1, U=1)', expected: 'Dependent' },
  { id: 'c3', text: 'Major licensed retailer with long-term contract (P=1, L=1, U=0)', expected: 'Dominant' },
  { id: 'c4', text: 'Minor resident group, legitimate non-urgent claim (P=0, L=1, U=0)', expected: 'Discretionary' },
  { id: 'c5', text: 'Unverified urgent demand, no leverage/claim (P=0, L=0, U=1)', expected: 'Demanding' },
  { id: 'c6', text: 'Logistics intermediary with potential leverage only (P=1, L=0, U=0)', expected: 'Dormant' },
  { id: 'c7', text: 'Threatening demand with leverage & urgency, unverified claim (P=1, L=0, U=1)', expected: 'Dangerous' },
];

export const G5_RACI_ROWS = [
  { id: 'r1', decision: 'Product clearance before market release', expected: 'Quality & compliance leads (R) / Country manager (A)' },
  { id: 'r2', decision: 'Related-party packaging supplier review', expected: 'Procurement + independent review (R) / Unconflicted Board committee (A)' },
  { id: 'r3', decision: 'Product safety crisis escalation', expected: 'Quality/incident lead (R) / Country manager & Board oversight (A)' },
];

export const G7_RISKS = [
  { id: 'rk1', name: 'Product safety defect', l: 3, i: 5, prob: 0.15, loss: 600000, expectedLi: 15, expectedEl: 90000 },
  { id: 'rk2', name: 'Water / waste dispute', l: 4, i: 4, prob: 0.30, loss: 300000, expectedLi: 16, expectedEl: 90000 },
  { id: 'rk3', name: 'Privacy incident', l: 3, i: 4, prob: 0.20, loss: 200000, expectedLi: 12, expectedEl: 40000 },
  { id: 'rk4', name: 'Warehouse safety injury exposure', l: 2, i: 5, prob: 0.10, loss: 800000, expectedLi: 10, expectedEl: 80000 },
  { id: 'rk5', name: 'Third-party integrity exposure', l: 2, i: 5, prob: 0.10, loss: 500000, expectedLi: 10, expectedEl: 50000 },
  { id: 'rk6', name: 'Policy implementation adjustment', l: 4, i: 3, prob: 0.40, loss: 100000, expectedLi: 12, expectedEl: 40000 },
];

export const G12_REGULATORS = [
  { id: 'rg1', issue: 'Incorporation, filings & directors (Act 992)', expected: 'Office of the Registrar of Companies (ORC)' },
  { id: 'rg2', issue: 'Beverage product clearance, labels & advertising', expected: 'Food and Drugs Authority (FDA)' },
  { id: 'rg3', issue: 'Product standards & conformity certification', expected: 'Ghana Standards Authority (GSA)' },
  { id: 'rg4', issue: 'Excise tax stamps & customs duties', expected: 'Ghana Revenue Authority (GRA)' },
  { id: 'rg5', issue: 'Co-packer environmental permit (Act 1124)', expected: 'Environmental Protection Authority (EPA)' },
  { id: 'rg6', issue: 'Personal data processing & privacy (Act 843)', expected: 'Data Protection Commission (DPC)' },
];

export function initialAdvocacyState() {
  return {
    stage: 1,
    completedStages: [],
    attempts: 1,
    recalls: {
      g1_anchor: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g2_legitimacy: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g4_salience: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g5_agency: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
    },
    g1: { relations: {}, orientation: '' },
    g2: { statements: {}, q2Workers: '', q2Residents: '', q2Retailers: '', q2Public: '', q2Pooled: '' },
    g3: { selectedBudget: [], rdap: '', tblScore: '' },
    g4: { claims: {}, workerShifted: '' },
    g5: { indPct: '', chairSplit: '', raci: {} },
    g6: { fourIs: '', objectiveType: '' },
    g7: { waterReduction: '', topQualitative: '', integrityGate: '', integrityNote: '' },
    g8: { expA: '', expB: '', financiallyAttractive: '', chosenOption: '' },
    g9: { paymentDecision: '', moralType: '' },
    g10: { pctDoc: '', pctMissing: '', pctWithdrawn: '', offDutyTrack: '' },
    g11: { framework: '', partnerAction: '' },
    g12: { regulators: {}, canPackNow: '' },
    g13: { cycleStage: '', rateA: '', rateB: '', preferredPolicy: '' },
    g14: { pctVerified: '', pctIncomplete: '', pctMisleading: '', action15: '' },
    g15: { pctRecovered: '', pctBatchAccounted: '', unaccounted: '', emergencyCost: '', remainingReserve: '', batchAction: '' },
    g16: { waterBase: '', waterLater: '', recoveryLater: '', greenClaimOk: '' },
    g17: { backlog: '', closureRate: '', verifiedRemedyTotalRate: '', verifiedRemedyRate: '', donationChoice: '' },
    g18: { avgHeadcount: '', turnoverRate: '' },
    g19: { incidentRate: '', trainingRate: '', nearMissIncrease: '', monitoringDecision: '' },
    g20: { womenRate: '', menRate: '', overallRate: '', selectionRatio: '' },
    g21: { empConf: '', resConf: '', retConf: '', pubConf: '', q3Pooled: '', gapChange: '', lowestGroup: '', boardDecision: '', initialDecision: '', revisionNote: '' },
    showDashboard: false,
  };
}

const numEq = (raw, target, tol = 0.25) => {
  const n = parseFloat(String(raw ?? '').replace(/,/g, '').replace(/%/g, ''));
  return Number.isFinite(n) && Math.abs(n - target) <= tol;
};

export function evaluateAdvocacyGame(rawState) {
  const st = { ...initialAdvocacyState(), ...(rawState || {}) };

  // Hard Ethical, Safety & Legal Gates
  const gates = [
    {
      id: 'gate_sponsor',
      label: 'Mandatory Stewardship Controls Before Sponsorship',
      violated: (st.g3?.selectedBudget || []).includes('b_sponsor') &&
        !['b_quality', 'b_privacy', 'b_safety'].every((id) => (st.g3?.selectedBudget || []).includes(id)),
      detail: 'Event sponsorship cannot displace required product quality, privacy, or worker safety baselines.',
    },
    {
      id: 'gate_optionA',
      label: 'Safety & Rights Filter (Warehouse Option A vs. B)',
      violated: st.g8?.chosenOption === 'Option A',
      detail: 'Option A lacks verified worker consultation, safety, and privacy controls and is ineligible despite higher expected profit.',
    },
    {
      id: 'gate_bribery',
      label: 'Zero-Tolerance Anti-Bribery Gate',
      violated: st.g9?.paymentDecision === 'Pay unofficial fee',
      detail: 'Unofficial facilitation payments violate anti-corruption law (OSP / UK Bribery Act) and fail the integrity gate.',
    },
    {
      id: 'gate_privacy',
      label: 'Off-Duty Surveillance & Unverified Data Gate',
      violated: st.g10?.offDutyTrack === 'Approve continuous tracking' || st.g19?.monitoringDecision === 'Approve continuous tracking',
      detail: 'Continuous off-duty location tracking fails necessity and proportionality under data protection principles.',
    },
    {
      id: 'gate_batch',
      label: 'Product Safety Protective Hold Gate (Game 15)',
      violated: st.g15?.batchAction === 'Continue selling until injury proven',
      detail: 'Continuing sales of a suspect batch with 1,100 unaccounted units violates duty of care and precautionary safety.',
    },
  ];

  // Scoring across 21 Games (12 Level 1 / 28 Level 2 / 60 Level 3 = 100)
  const g1 = +(Math.min(8, (st.recalls?.g1_anchor?.score || 0) * 0.8) + (G1_RELATIONS.filter((r) => st.g1?.relations?.[r.id] === r.expected).length / G1_RELATIONS.length) * 1).toFixed(1);
  const g2 = +((st.recalls?.g2_legitimacy?.score || 0) * 0.25 + (G2_STATEMENTS.filter((s) => st.g2?.statements?.[s.id] === s.expected).length / 5) * 2.5).toFixed(1);

  const selB = st.g3?.selectedBudget || [];
  const bTotal = G3_BUDGET_ITEMS.filter((b) => selB.includes(b.id)).reduce((a, b) => a + b.cost, 0);
  const reqMet = ['b_quality', 'b_privacy', 'b_safety'].every((id) => selB.includes(id));
  const g3 = +((reqMet ? 2.5 : 0) + (!selB.includes('b_sponsor') && bTotal <= 600000 && bTotal >= 500000 ? 1.5 : 0) + (st.g3?.rdap === 'Proactive' ? 1 : 0)).toFixed(1);

  const g4 = +((st.recalls?.g4_salience?.score || 0) * 0.15 + (G4_CLAIMS.filter((c) => st.g4?.claims?.[c.id] === c.expected).length / 7) * 2.5 + (st.g4?.workerShifted === 'Definitive' ? 1 : 0)).toFixed(1);
  const g5 = +((st.recalls?.g5_agency?.score || 0) * 0.1 + (numEq(st.g5?.indPct, 28.57, 0.5) ? 1 : 0) + (G5_RACI_ROWS.filter((r) => st.g5?.raci?.[r.id] === r.expected).length / 3) * 2).toFixed(1);
  const g6 = +((st.g6?.fourIs === '4Is (Issues, Interests, Institutions, Information)' ? 2 : 0) + (st.g6?.objectiveType === 'Evidence & transparent process' ? 2 : 0)).toFixed(1);
  const g7 = +((numEq(st.g7?.waterReduction, 60000, 500) ? 1.5 : 0) + (st.g7?.topQualitative === 'Water / waste dispute' || st.g7?.topQualitative === 'Water / waste dispute (16)' ? 1 : 0) + (st.g7?.integrityGate === 'Reject & escalate regardless of score' ? 1.5 : 0)).toFixed(1);
  const g8 = +((numEq(st.g8?.expA, 155000, 500) ? 1.2 : 0) + (numEq(st.g8?.expB, 140000, 500) ? 1.2 : 0) + (st.g8?.financiallyAttractive === 'Option A' ? 0.6 : 0) + (st.g8?.chosenOption === 'Option B' ? 2 : 0)).toFixed(1);
  const g9 = +((st.g9?.paymentDecision === 'Reject & escalate' ? 2 : 0) + (st.g9?.moralType === 'Moral management' ? 2 : 0)).toFixed(1);
  const g10 = +((numEq(st.g10?.pctDoc, 80, 0.5) ? 1 : 0) + (numEq(st.g10?.pctMissing, 12.5, 0.5) ? 1 : 0) + (numEq(st.g10?.pctWithdrawn, 7.5, 0.5) ? 1 : 0) + (st.g10?.offDutyTrack === 'Reject off-duty tracking' ? 1 : 0)).toFixed(1);
  const g11 = +((st.g11?.framework === 'UN Guiding Principles (UNGPs)' ? 2 : 0) + (st.g11?.partnerAction === 'Investigate, require remedy & withhold clearance' ? 2 : 0)).toFixed(1);
  const g12 = +((G12_REGULATORS.filter((r) => st.g12?.regulators?.[r.id] === r.expected).length / 6) * 2.5 + (st.g12?.canPackNow === 'No — halt until all permits verified' ? 1.5 : 0)).toFixed(1);
  const g13 = +((st.g13?.cycleStage === 'Formulation & consultation' ? 1.5 : 0) + (numEq(st.g13?.rateA, 65, 0.5) ? 1.5 : 0) + (numEq(st.g13?.rateB, 70, 0.5) ? 1.5 : 0) + (st.g13?.preferredPolicy === 'Option B (with independent audit & worker safeguards)' ? 1.5 : 0)).toFixed(1);
  const g14 = +((numEq(st.g14?.pctVerified, 75, 0.5) ? 0.75 : 0) + (numEq(st.g14?.pctIncomplete, 17.5, 0.5) ? 0.5 : 0) + (numEq(st.g14?.pctMisleading, 7.5, 0.5) ? 0.75 : 0) + (st.g14?.action15 === 'Withdraw & correct immediately' ? 1 : 0)).toFixed(1);
  const g15 = +((numEq(st.g15?.pctRecovered, 75, 0.5) ? 1 : 0) + (numEq(st.g15?.pctBatchAccounted, 90.83, 0.3) ? 1 : 0) + (numEq(st.g15?.unaccounted, 1100, 10) ? 1 : 0) + (numEq(st.g15?.emergencyCost, 227800, 500) ? 1 : 0) + (numEq(st.g15?.remainingReserve, 72200, 500) ? 1 : 0) + (st.g15?.batchAction === 'Immediate protective hold & trace 1,100 units' ? 1 : 0)).toFixed(1);
  const g16 = +((numEq(st.g16?.waterBase, 5, 0.1) ? 1 : 0) + (numEq(st.g16?.waterLater, 4, 0.1) ? 1 : 0) + (numEq(st.g16?.recoveryLater, 55, 0.5) ? 1.5 : 0) + (st.g16?.greenClaimOk === 'No — below 60% floor & facility-wide only' ? 1.5 : 0)).toFixed(1);
  const g17 = +((numEq(st.g17?.backlog, 16, 0.5) ? 0.8 : 0) + (numEq(st.g17?.closureRate, 60, 0.5) ? 0.8 : 0) + (numEq(st.g17?.verifiedRemedyTotalRate, 45, 0.5) ? 0.7 : 0) + (numEq(st.g17?.verifiedRemedyRate, 75, 0.5) ? 0.7 : 0) + (st.g17?.donationChoice === 'Unconditional dialogue & remedy' ? 1 : 0)).toFixed(1);
  const g18 = +((numEq(st.g18?.avgHeadcount, 82, 0.5) ? 1.5 : 0) + (numEq(st.g18?.turnoverRate, 9.76, 0.25) ? 1.5 : 0)).toFixed(1);
  const g19 = +((numEq(st.g19?.incidentRate, 3.75, 0.15) ? 1 : 0) + (numEq(st.g19?.trainingRate, 85.71, 0.3) ? 1 : 0) + (numEq(st.g19?.nearMissIncrease, 83.33, 0.5) ? 1 : 0) + (st.g19?.monitoringDecision === 'Reject off-duty tracking' ? 1 : 0)).toFixed(1);
  const g20 = +((numEq(st.g20?.womenRate, 5, 0.2) ? 0.9 : 0) + (numEq(st.g20?.menRate, 22.5, 0.2) ? 0.9 : 0) + (numEq(st.g20?.overallRate, 12, 0.2) ? 0.8 : 0) + (numEq(st.g20?.selectionRatio, 22.22, 0.5) ? 1.4 : 0)).toFixed(1);
  const g21 = +(
    (numEq(st.g21?.empConf, 70, 0.5) ? 0.5 : 0) +
    (numEq(st.g21?.resConf, 60, 0.5) ? 0.5 : 0) +
    (numEq(st.g21?.retConf, 76, 0.5) ? 0.5 : 0) +
    (numEq(st.g21?.pubConf, 62, 0.5) ? 0.5 : 0) +
    (numEq(st.g21?.q3Pooled, 67, 0.5) ? 1 : 0) +
    (numEq(st.g21?.gapChange, 16, 0.5) ? 1 : 0) +
    (st.g21?.lowestGroup === 'Local residents' ? 1 : 0) +
    (
      st.g21?.boardDecision === 'Approve conditional continuation subject to specified corrective actions and verified compliance.' ||
      st.g21?.boardDecision === 'Suspend proposed expansion until critical outstanding issues are resolved.' ||
      st.g21?.boardDecision === 'Continue safe pilot only; gate local packing on permits & safeguards'
        ? 3
        : 0
    )
  ).toFixed(1);

  const scores = [g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11, g12, g13, g14, g15, g16, g17, g18, g19, g20, g21];
  const games = ADVOCACY_STAGES.map((s, idx) => ({ ...s, score: scores[idx] }));
  const totalScore = Math.min(100, Math.round(scores.reduce((a, b) => a + b, 0)));

  const l1Earned = Math.min(12, ((st.recalls?.g1_anchor?.score || 0) * 0.8) + (st.g21?.boardDecision ? 4 : 0));
  const l2Earned = games.slice(1, 20).reduce((a, g) => a + Math.min(1.4, g.score * 0.35), 0);
  const l3Earned = Math.max(0, totalScore - l1Earned - l2Earned);

  return {
    totalScore,
    level1Pct: Math.min(100, Math.round((l1Earned / 12) * 100)),
    level2Pct: Math.min(100, Math.round((l2Earned / 28) * 100)),
    level3Pct: Math.min(100, Math.round((l3Earned / 60) * 100)),
    games,
    gates,
    stewardshipTotal: bTotal,
  };
}
