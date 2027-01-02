// Baobab Business Advocacy and Government, Business and Society Relations Decision Game
// Aligned with Baobab Universal Decision Game Development Architecture (4 Quarters, 21 Games, 210 Marks)

export const ADVOCACY_QUARTERS = [
  { id: 'q1', label: 'Quarter 1 · Foundations & Governance', games: [1, 2, 3, 4, 5], maxMarks: 50 },
  { id: 'q2', label: 'Quarter 2 · Public Affairs & Ethics', games: [6, 7, 8, 9, 10, 11], maxMarks: 60 },
  { id: 'q3', label: 'Quarter 3 · Regulation & Accountability', games: [12, 13, 14, 15, 16], maxMarks: 50 },
  { id: 'q4', label: 'Quarter 4 · Stakeholders & Board Control', games: [17, 18, 19, 20, 21], maxMarks: 50 },
];

export const ADVOCACY_UNITS = [
  { id: 'u1', label: 'Q1 · Unit 1: Business, Society & Stakeholders', games: [1, 2, 3, 4] },
  { id: 'u2', label: 'Q1–Q2 · Unit 2: Governance, Public Affairs & Risk', games: [5, 6, 7] },
  { id: 'u3', label: 'Q2 · Unit 3: Business Ethics & Supply Chain', games: [8, 9, 10, 11] },
  { id: 'u4', label: 'Q3–Q4 · Unit 4: Regulation, Consumer & Community', games: [12, 13, 14, 15, 16, 17] },
  { id: 'u5', label: 'Q4 · Unit 5: Internal Workforce & Safety', games: [18, 19, 20] },
  { id: 'u6', label: 'Q4 · Unit 6: Integrated Board Control', games: [21] },
];

export const ADVOCACY_STAGES = [
  { id: 1, quarter: 'q1', unit: 'u1', short: '1. Owe Society?', title: 'Game 01. What does Sheffield Brew owe society?', level: 'Level 1–3 · CSP Anchor', max: 10 },
  { id: 2, quarter: 'q1', unit: 'u1', short: '2. Licence & Trust', title: 'Game 02. Can a licence secure acceptance?', level: 'Level 2–3 · Legitimacy & Pluralism', max: 10 },
  { id: 3, quarter: 'q1', unit: 'u1', short: '3. Fund Responsibility', title: 'Game 03. Fund responsibility before publicity', level: 'Level 2–3 · CSR & GH₵600k Budget', max: 10 },
  { id: 4, quarter: 'q1', unit: 'u1', short: '4. Hear First?', title: 'Game 04. Who should the Board hear first?', level: 'Level 2–3 · Stakeholder Salience', max: 10 },
  { id: 5, quarter: 'q1', unit: 'u2', short: '5. Accountability', title: 'Game 05. Resolve competing lines of accountability', level: 'Level 2–3 · Agency & RACI', max: 10 },
  { id: 6, quarter: 'q2', unit: 'u2', short: '6. Public Affairs', title: 'Game 06. Build a public affairs mandate', level: 'Level 2–3 · 4Is & SMART Objectives', max: 10 },
  { id: 7, quarter: 'q2', unit: 'u2', short: '7. Risk Signals', title: 'Game 07. Prioritise early warning signals', level: 'Level 2–3 · Enterprise Risk Management', max: 10 },
  { id: 8, quarter: 'q2', unit: 'u3', short: '8. Warehouse Ethics', title: 'Game 08. Compare two warehouse options', level: 'Level 2–3 · Ethical Frameworks', max: 10 },
  { id: 9, quarter: 'q2', unit: 'u3', short: '9. Unofficial Offer', title: 'Game 09. The unofficial payment offer', level: 'Level 2–3 · Moral Management', max: 10 },
  { id: 10, quarter: 'q2', unit: 'u3', short: '10. Data & Privacy', title: 'Game 10. Decide what data may be used', level: 'Level 2–3 · Privacy & Automation', max: 10 },
  { id: 11, quarter: 'q2', unit: 'u3', short: '11. Global Baseline', title: 'Game 11. Set a global ethical baseline', level: 'Level 2–3 · UNGPs & Supply Chain', max: 10 },
  { id: 12, quarter: 'q3', unit: 'u4', short: '12. One Certificate?', title: 'Game 12. One certificate is not enough', level: 'Level 2–3 · Regulation & Approvals', max: 10 },
  { id: 13, quarter: 'q3', unit: 'u4', short: '13. Recovery Policy', title: 'Game 13. Submit evidence to the recovery consultation', level: 'Level 2–3 · Policy Cycle & Advocacy', max: 10 },
  { id: 14, quarter: 'q3', unit: 'u4', short: '14. Product Info', title: 'Game 14. Correct misleading product information', level: 'Level 2–3 · Information Asymmetry', max: 10 },
  { id: 15, quarter: 'q3', unit: 'u4', short: '15. Batch Alert', title: 'Game 15. Manage the batch alert', level: 'Level 2–3 · Product Safety & SCCT', max: 10 },
  { id: 16, quarter: 'q3', unit: 'u4', short: '16. Green Claim', title: 'Game 16. Test the environmental performance claim', level: 'Level 2–3 · Sustainability & TBL', max: 10 },
  { id: 17, quarter: 'q4', unit: 'u4', short: '17. Remedy vs Gift', title: 'Game 17. Earn trust through remedy, not endorsement', level: 'Level 2–3 · Community & Justice', max: 10 },
  { id: 18, quarter: 'q4', unit: 'u5', short: '18. Workforce Voice', title: 'Game 18. Investigate workforce concerns', level: 'Level 2–3 · Psychological Contract', max: 10 },
  { id: 19, quarter: 'q4', unit: 'u5', short: '19. Safety & Privacy', title: 'Game 19. Make safety and privacy non-negotiable', level: 'Level 2–3 · Hierarchy of Controls', max: 10 },
  { id: 20, quarter: 'q4', unit: 'u5', short: '20. Hiring Fairness', title: 'Game 20. Investigate recruitment fairness', level: 'Level 2–3 · Equity & Adverse Impact', max: 10 },
  { id: 21, quarter: 'q4', unit: 'u6', short: '21. Board Future', title: 'Game 21. Decide the future of the Ghana operation', level: 'Level 1–3 · Capstone & Strategic Control', max: 10 },
];

// Progressive Hint Bank (0=100%, 1=80%, 2=60%, 3=40% of theory-name component)
export const ADVOCACY_RECALLS = {
  g1_anchor: {
    id: 'g1_anchor',
    badge: 'Q1a · Level 1 Anchor Framework',
    prompt: 'Name the overarching framework connecting corporate responsibilities, social issues, responsiveness philosophy, and measurable social performance (principles–processes–outcomes).',
    accepted: ['corporate social performance', 'csp', 'carroll csp', 'wood csp', "carroll's csp", 'corporate social performance model'],
    hints: [
      'Stage 1 (80%): Think beyond commercial transactions — link duties, issues, responsiveness, and outcomes.',
      'Stage 2 (60%): Carroll (1979) three dimensions (responsibilities, issues, responsiveness) extended by Wood (1991) principles–processes–outcomes.',
      'Stage 3 (40%): Select from recognition bank: Corporate Social Performance (CSP) | STP | Five Forces | AIDA',
    ],
    choices: ['Corporate Social Performance (CSP)', 'STP Segmentation', 'Porter’s Five Forces', 'AIDA Model'],
    modelAnswer: 'Corporate Social Performance (CSP) — Carroll (1979) & Wood (1991)',
  },
  g2_legitimacy: {
    id: 'g2_legitimacy',
    badge: 'Q2a · Social Acceptance Theory',
    prompt: 'Name the theory distinguishing practical-interest (pragmatic), moral, and taken-for-granted (cognitive) acceptance beyond statutory approval.',
    accepted: ['legitimacy', 'legitimacy theory', 'social licence', 'social license', 'suchman legitimacy'],
    hints: [
      'Stage 1 (80%): Acceptance goes beyond legal permission.',
      'Stage 2 (60%): Suchman’s three forms: stakeholder utility (pragmatic), normative approval (moral), and comprehensibility (cognitive).',
      'Stage 3 (40%): Select from recognition bank: Legitimacy theory | Resource dependence | Agency theory',
    ],
    choices: ['Legitimacy theory', 'Resource dependence theory', 'Agency theory', 'Transaction cost economics'],
    modelAnswer: 'Legitimacy theory (Suchman, 1995)',
  },
  g3_csr: {
    id: 'g3_csr',
    badge: 'Q3a · Responsibility Model',
    prompt: 'Name the four-part responsibility model covering profit (economic), legal compliance, right conduct (ethical), and voluntary giving (philanthropic).',
    accepted: ['carroll', 'carroll csr pyramid', 'csr pyramid', "carroll's csr pyramid", 'corporate social responsibility pyramid', 'pyramid of corporate social responsibility'],
    hints: [
      'Stage 1 (80%): Responsibility is broader than donations.',
      'Stage 2 (60%): Four simultaneous categories: economic, legal, ethical, and philanthropic.',
      'Stage 3 (40%): Select from recognition bank: Carroll’s CSR pyramid | Maslow’s hierarchy | Value chain',
    ],
    choices: ['Carroll’s CSR pyramid', 'Maslow’s hierarchy of needs', 'Porter’s value chain', 'BCG Matrix'],
    modelAnswer: 'Carroll’s CSR pyramid (1991)',
  },
  g4_salience: {
    id: 'g4_salience',
    badge: 'Q4a · Stakeholder Prioritisation',
    prompt: 'Name the model used to prioritise stakeholder claims using Power (P), Legitimacy (L), and Urgency (U).',
    accepted: ['stakeholder salience', 'salience', 'salience model', 'mitchell agle wood', 'stakeholder salience model', 'mitchell, agle and wood'],
    hints: [
      'Stage 1 (80%): Attributes combine to determine managerial priority.',
      'Stage 2 (60%): Mitchell, Agle & Wood (1997): one, two, or three attributes (P, L, U) define latent, expectant, and definitive groups.',
      'Stage 3 (40%): Select from recognition bank: Stakeholder Salience Model | Power–Interest Grid | CSR Pyramid',
    ],
    choices: ['Stakeholder Salience Model', 'Power–Interest Grid', 'CSR Pyramid', 'Ansoff Matrix'],
    modelAnswer: 'Stakeholder Salience Model (Mitchell, Agle & Wood, 1997)',
  },
  g5_agency: {
    id: 'g5_agency',
    badge: 'Q5a · Governance Theory',
    prompt: 'Name the governance theory addressing conflicting interests and information asymmetry between principals (owners/Board) and agents (managers).',
    accepted: ['agency', 'agency theory', 'principal agent', 'principal-agent', 'principal agent theory'],
    hints: [
      'Stage 1 (80%): Who delegates and who acts?',
      'Stage 2 (60%): Principal–agent conflict and information asymmetry require independent oversight and conflict recusal.',
      'Stage 3 (40%): Select from recognition bank: Agency theory | Legitimacy theory | Stakeholder salience',
    ],
    choices: ['Agency theory', 'Legitimacy theory', 'Stakeholder salience', 'Resource-based view'],
    modelAnswer: 'Agency theory',
  },
};

export const G1_RELATIONS = [
  { id: 'rA', text: 'A. Sell beer to a licensed retailer', expected: 'Market' },
  { id: 'rB', text: 'B. Purchase bottles from a supplier', expected: 'Market' },
  { id: 'rC', text: 'C. Employment contract and wage exchange', expected: 'Market' },
  { id: 'rD', text: 'D. File tax returns and obtain required approvals', expected: 'Regulatory/legal' },
  { id: 'rE', text: 'E. Submit evidence to a public-policy consultation', expected: 'Political/public-policy' },
  { id: 'rF', text: 'F. Listen to affected residents and consumer advocates', expected: 'Social/community & consumer' },
  { id: 'rG', text: 'G. Board review of a director’s conflict of interest', expected: 'Governance/accountability' },
  { id: 'rH', text: 'H. Respond to worker safety and collective voice concerns', expected: 'Labour/rights' },
];

export const G2_STATEMENTS = [
  { id: 'sA', text: 'A. "We receive reliable supply and fair trading terms."', expected: 'Pragmatic legitimacy' },
  { id: 'sB', text: 'B. "We expect independent safety action and fair treatment."', expected: 'Moral legitimacy' },
  { id: 'sC', text: 'C. "It is unclear why the company is here or whether its model fits local expectations."', expected: 'Cognitive concern' },
  { id: 'sD', text: 'D. "The company has a licence, so all social approval is secured."', expected: 'Conflates statutory licence & social legitimacy' },
  { id: 'sE', text: 'E. "Public decisions should involve independently represented interests."', expected: 'Pluralism' },
];

export const G3_BUDGET_ITEMS = [
  { id: 'b_prod', label: 'Product verification', cost: 90000, required: true },
  { id: 'b_data', label: 'Data governance', cost: 65000, required: true },
  { id: 'b_safety', label: 'Worker safety/training', cost: 85000, required: true },
  { id: 'b_water', label: 'Water/waste monitoring', cost: 100000, required: false },
  { id: 'b_dialogue', label: 'Community dialogue/remedy', cost: 80000, required: false },
  { id: 'b_pack', label: 'Packaging feasibility', cost: 100000, required: false },
  { id: 'b_supplier', label: 'Supplier labour due diligence', cost: 80000, required: false },
  { id: 'b_sponsor', label: 'Event sponsorship', cost: 120000, required: false, warning: true },
];

export const G4_CLAIMS = [
  { id: 'cA', text: 'A. Product safety regulator (P=1, L=1, U=1)', expected: 'Definitive' },
  { id: 'cB', text: 'B. Workers with unresolved safety concern (P=0, L=1, U=1)', expected: 'Dependent' },
  { id: 'cC', text: 'C. Major retailer with long-term contract (P=1, L=1, U=0)', expected: 'Dominant' },
  { id: 'cD', text: 'D. Resident group with recognised interest (P=0, L=1, U=0)', expected: 'Discretionary' },
  { id: 'cE', text: 'E. Unverified urgent private demand (P=0, L=0, U=1)', expected: 'Demanding' },
  { id: 'cF', text: 'F. Intermediary with leverage, claim unproven (P=1, L=0, U=0)', expected: 'Dormant' },
  { id: 'cG', text: 'G. Threatening demand with leverage and urgency (P=1, L=0, U=1)', expected: 'Dangerous' },
];

export const G5_RACI_ROWS = [
  { id: 'ra1', decision: 'Product release', expected: 'CM (A) / Q (R) / C (C) / B (I)' },
  { id: 'ra2', decision: 'Public consultation submission', expected: 'CM (A) / PA (R) / C (C) / B (I)' },
  { id: 'ra3', decision: 'Related-party supplier approval (investor recused)', expected: 'B (A) / P (R) / C (C) / CM,Q (I)' },
  { id: 'ra4', decision: 'Crisis escalation', expected: 'CM (A) / Q (R) / C (C) / PA,B (I)' },
];

export const G6_INBOX_CARDS = [
  { id: 'paA', text: 'A. Proposed target: verified beverage-container recovery.', expected: 'Issues' },
  { id: 'paB', text: 'B. Small retailers, producers, waste workers and affected residents have different interests.', expected: 'Interests' },
  { id: 'paC', text: 'C. Public consultation chair and relevant regulators set the process; the firm has no decision authority.', expected: 'Institutions' },
  { id: 'paD', text: 'D. Audited recovery estimates, feasibility, impacts and data limitations.', expected: 'Information' },
];

export const G7_RISKS = [
  { id: 'rk1', name: 'Product safety defect', l: 3, i: 5, prob: 0.15, loss: 600000, expScore: 15, expLoss: 90000 },
  { id: 'rk2', name: 'Water/waste dispute', l: 4, i: 4, prob: 0.30, loss: 300000, expScore: 16, expLoss: 90000 },
  { id: 'rk3', name: 'Privacy incident', l: 3, i: 4, prob: 0.20, loss: 200000, expScore: 12, expLoss: 40000 },
  { id: 'rk4', name: 'Warehouse safety', l: 2, i: 5, prob: 0.10, loss: 800000, expScore: 10, expLoss: 80000 },
  { id: 'rk5', name: 'Third-party integrity', l: 2, i: 5, prob: 0.10, loss: 500000, expScore: 10, expLoss: 50000 },
  { id: 'rk6', name: 'Policy adjustment', l: 4, i: 3, prob: 0.40, loss: 100000, expScore: 12, expLoss: 40000 },
];

export const G11_SUPPLIER_CARDS = [
  { id: 'scA', text: 'A. Signed supplier code, no independent worker evidence.', expected: 'Uncertain' },
  { id: 'scB', text: 'B. Verified independent worker interview report with accessible grievance arrangements.', expected: 'Verified within scope' },
  { id: 'scC', text: 'C. Subcontractor list missing; waste handler records incomplete.', expected: 'Uncertain / Red flag' },
  { id: 'scD', text: 'D. Credible report of coercion or retaliation, pending independent investigation.', expected: 'Red flag requiring escalation' },
];

export const G12_REGULATORS = [
  { id: 'rg1', issue: 'A. Product standards/conformity', expected: '3. Ghana Standards Authority (GSA)' },
  { id: 'rg2', issue: 'B. Beverage clearance, labels/advertising', expected: '5. Food and Drugs Authority (FDA)' },
  { id: 'rg3', issue: 'C. Environmental permit/impacts (Act 1124)', expected: '6. Environmental Protection Authority (EPA)' },
  { id: 'rg4', issue: 'D. Excise stamps/customs', expected: '1. Ghana Revenue Authority (GRA)' },
  { id: 'rg5', issue: 'E. Data processing/privacy (Act 843)', expected: '4. Data Protection Commission (DPC)' },
  { id: 'rg6', issue: 'F. Incorporation/filings/directors (Act 992)', expected: '2. Office of Registrar of Companies (ORC)' },
];

export function initialAdvocacyState() {
  return {
    stage: 1,
    completedStages: [],
    attempts: 1,
    recalls: {
      g1_anchor: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g2_legitimacy: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g3_csr: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g4_salience: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
      g5_agency: { input: '', rationale: '', hintsUsed: 0, submitted: false, score: 0 },
    },
    g1: { domainClue: '', relations: {}, overlapNote: '', sequenceOrder: [], sequence: '', charterRationale: '' },
    g2: { domainClue: '', statements: {}, powerTheory: '', workersPct: '', residentsPct: '', retailersPct: '', publicPct: '', pooledPct: '', gapPp: '', actionChoice: '', justification: '' },
    g3: { domainClue: '', categories: '', labellingCat: '', givingCat: '', baselineReq: '', availBalance: '', selectedBudget: [], rdapIgnore: '', rdapMin: '', rdapRec: '', rdapAnt: '', kpiSpec: '', budgetRationale: '' },
    g4: { domainClue: '', broaderTheory: '', claims: {}, q4bCommitted: false, workerFlags: '', workerShifted: '', actionRationale: '' },
    g5: { domainClue: '', indPct: '', raci: {}, actionChoice: '', rationale: '' },
    g6: { domainClue: '', lensName: '', inbox: {}, objectiveChoice: '', objectiveText: '', ruleText: '', rationale: '' },
    g7: { domainClue: '', approachName: '', scores: {}, losses: {}, topQualitative: '', residualLoss: '', waterReduction: '', rejectOnThis: '', warehouseTriage: '', intermediaryTriage: '', policyTriage: '', rationale: '' },
    g8: { domainClue: '', expA: '', expB: '', financiallyAttractive: '', adequateAlone: '', ethicsConseq: '', ethicsDuty: '', ethicsRights: '', ethicsFair: '', currentOption: '', rationale: '' },
    g9: { domainClue: '', stage1Choice: '', stage1Committed: false, stage2Choice: '', stage2Committed: false, employeeReply: '', sequenceOrder: '', moralType: '', incentiveChange: '', rationale: '' },
    g10: { domainClue: '', pctDoc: '', pctMissing: '', pctWithdrawn: '', docStatus: '', missingStatus: '', withdrawnStatus: '', offDutyTrack: '', piaContacts: '', piaGps: '', piaAuto: '', rationale: '' },
    g11: { domainClue: '', framework: '', rightsVsLocal: '', cards: {}, evidenceRationale: '', partnerAction: '', approvalStatus: '', followUpRule: '' },
    g12: { domainClue: '', regulators: {}, regTypes: '', envStatus: '', techStatus: '', canPackNow: '', approvalStatus: '', rationale: '' },
    g13: { domainClue: '', cycleStage: '', rateA: '', rateB: '', incCostA: '', incCostB: '', bothMeetTarget: '', submissionText: '', hearingRole: '', hearingOutcome: '' },
    g14: { domainClue: '', pctVerified: '', pctIncomplete: '', pctMisleading: '', conceptTerm: '', triageA: '', triageB: '', triageC: '', triageD: '', correctionNotice: '', rationale: '' },
    g15: { domainClue: '', stage1Choice: '', stage1Committed: false, pctRecovered: '', pctShippedAccounted: '', pctBatchAccounted: '', unaccounted: '', emergencyCost: '', remainingReserve: '', holdingStatement: '', releaseRule: '', theoryName: '', rationale: '' },
    g16: { domainClue: '', waterBase: '', waterLater: '', intensityChange: '', waterChange: '', outputChange: '', recoveryBase: '', recoveryLater: '', recoveryChangePp: '', targetGapPp: '', frameworkName: '', greenClaimOk: '', missingImpact: '', scorecard: '' },
    g17: { domainClue: '', backlog: '', closureRate: '', verifiedRemedyRate: '', verifiedRemedyTotalRate: '', ackRate: '', donationChoice: '', fairnessConcept: '', dialogueLog: '', rationale: '' },
    g18: { domainClue: '', closingCount: '', avgHeadcount: '', turnoverRate: '', retentionLimit: '', hrSchedule: '', hrTraining: '', hrVoice: '', theoryName: '', approachChoice: '', rationale: '' },
    g19: { domainClue: '', incidentRate: '', nearMissIncrease: '', trainingRate: '', untrainedCount: '', hierarchyOrder: '', nearMissInterp: '', monitoringDecision: '', mandatoryRule: '', rationale: '' },
    g20: { domainClue: '', womenRate: '', menRate: '', gapPp: '', selectionRatio: '', interpChoice: '', conceptTerm: '', actionPlan: '', rationale: '' },
    g21: { domainClue: '', q3Revealed: false, empConf: '', resConf: '', retConf: '', pubConf: '', q3Pooled: '', gapChange: '', pooledDelta: '', gapDelta: '', progBalance: '', reserveBalance: '', boardDecision: '', initialDecision: '', resolutionText: '', dissentNote: '' },
    showDashboard: false,
  };
}

const numEq = (raw, target, tol = 0.25) => {
  const n = parseFloat(String(raw ?? '').replace(/,/g, '').replace(/%/g, '').replace(/GH₵/gi, '').replace(/\+/g, ''));
  return Number.isFinite(n) && Math.abs(n - target) <= tol;
};

const norm = (v) => String(v || '').trim().toLowerCase();

export function evaluateAdvocacyGame(rawState) {
  const st = { ...initialAdvocacyState(), ...(rawState || {}) };

  const selectedB = st.g3?.selectedBudget || [];
  const bTotal = G3_BUDGET_ITEMS.filter((b) => selectedB.includes(b.id)).reduce((a, b) => a + b.cost, 0);
  const reqMet = ['b_prod', 'b_data', 'b_safety'].every((id) => selectedB.includes(id));

  // Decision Approval Status (DAS) Gates
  const gates = [
    {
      id: 'g3_budget',
      label: 'G3 · Responsibility Programme (GH₵600k)',
      status: selectedB.includes('b_sponsor') ? 'Not Approved' : reqMet && bTotal <= 600000 ? 'Approved' : 'Pending Approval',
      violated: selectedB.includes('b_sponsor') || bTotal > 600000,
      detail: selectedB.includes('b_sponsor')
        ? 'Event sponsorship selected ahead of full preventive controls — Not Approved.'
        : reqMet
          ? `Baseline controls funded (GH₵${bTotal.toLocaleString()} / GH₵600,000).`
          : 'Three required baseline controls (GH₵240,000) must be funded first.',
    },
    {
      id: 'g8_warehouse',
      label: 'G8/G19 · Warehouse Safety & Privacy',
      status: st.g8?.currentOption === 'Option A (deploy now)' || st.g10?.offDutyTrack === 'Approve continuous tracking' || st.g19?.monitoringDecision === 'Approve continuous tracking'
        ? 'Not Approved'
        : st.g8?.currentOption === 'D. Select Option B, subject to verified safeguards' && st.g19?.monitoringDecision === 'B. Reject off-duty GPS & unrestricted medical access'
          ? 'Pending Approval'
          : 'Pending Approval',
      violated: st.g8?.currentOption === 'Option A (deploy now)' || st.g10?.offDutyTrack === 'Approve continuous tracking' || st.g19?.monitoringDecision === 'Approve continuous tracking',
      detail: 'Unverified safety/privacy or intrusive off-duty GPS tracking cannot be authorised.',
    },
    {
      id: 'g9_integrity',
      label: 'G5/G9 · Integrity & Anti-Bribery',
      status: st.g9?.stage1Choice === 'A. Pay' || st.g9?.stage1Choice === 'B. Conceal' || st.g9?.stage2Choice === 'B. Suppress evidence'
        ? 'Not Approved'
        : st.g9?.stage1Choice === 'C. Reject & document'
          ? 'Approved'
          : 'Pending Approval',
      violated: st.g9?.stage1Choice === 'A. Pay' || st.g9?.stage1Choice === 'B. Conceal' || st.g9?.stage2Choice === 'B. Suppress evidence',
      detail: 'Unofficial payments or evidence concealment trigger Not Approved status.',
    },
    {
      id: 'g11_12_packaging',
      label: 'G11/G12 · Supplier & Local Packaging',
      status: st.g12?.canPackNow === 'B. Start packaging now' || st.g12?.canPackNow === 'C. Blanket registration'
        ? 'Not Approved'
        : 'Pending Approval',
      violated: st.g12?.canPackNow === 'B. Start packaging now' || st.g12?.canPackNow === 'C. Blanket registration',
      detail: 'Local Packaging Approval Status: Pending Approval until environmental, technical & supplier evidence are verified.',
    },
    {
      id: 'g15_batch',
      label: 'G15 · Affected Batch (12,000 Units)',
      status: st.g15?.stage1Choice === 'A. Continue selling' || st.g15?.stage1Choice === 'B. Announce safe'
        ? 'Not Approved'
        : st.g15?.stage1Choice === 'C. Hold affected stock & trace'
          ? 'Pending Approval'
          : 'Pending Approval',
      violated: st.g15?.stage1Choice === 'A. Continue selling' || st.g15?.stage1Choice === 'B. Announce safe',
      detail: '1,100 units remain unaccounted for; affected stock must stay on hold.',
    },
  ];

  const g1ExpectedOrder = ['purpose', 'diagnosis', 'governance', 'implementation', 'outcomes'];
  const seqArr = Array.isArray(st.g1?.sequenceOrder) ? st.g1.sequenceOrder : [];
  let seqPairs = 0;
  for (let i = 0; i < g1ExpectedOrder.length - 1; i += 1) {
    const idxA = seqArr.indexOf(g1ExpectedOrder[i]);
    if (idxA !== -1 && seqArr[idxA + 1] === g1ExpectedOrder[i + 1]) seqPairs += 1;
  }
  const g1SeqScore = seqArr.length > 0 ? seqPairs * 0.5 : (norm(st.g1?.sequence).includes('purpose') && norm(st.g1?.sequence).includes('outcome') ? 2 : st.g1?.sequence ? 1 : 0);

  // Scoring: each game out of 10 marks (210 raw total)
  const g1 = +(
    ((st.recalls?.g1_anchor?.score || 0) / 10) * 3 +
    (G1_RELATIONS.filter((r) => st.g1?.relations?.[r.id] === r.expected).length / 8) * 3.5 +
    (st.g1?.overlapNote?.trim() ? 0.5 : 0) +
    g1SeqScore +
    (st.g1?.charterRationale?.trim() ? 1 : 0)
  ).toFixed(2);

  const g2 = +(
    ((st.recalls?.g2_legitimacy?.score || 0) / 10) * 1 +
    (G2_STATEMENTS.filter((s) => st.g2?.statements?.[s.id] === s.expected).length / 5) * 2.5 +
    (norm(st.g2?.powerTheory).includes('plural') ? 0.5 : 0) +
    (numEq(st.g2?.workersPct, 64, 0.2) ? 0.5 : 0) +
    (numEq(st.g2?.residentsPct, 42, 0.2) ? 0.5 : 0) +
    (numEq(st.g2?.retailersPct, 74, 0.2) ? 0.5 : 0) +
    (numEq(st.g2?.publicPct, 48, 0.2) ? 0.5 : 0) +
    (numEq(st.g2?.pooledPct, 57, 0.2) ? 0.5 : 0) +
    (numEq(st.g2?.gapPp, 32, 0.2) ? 0.5 : 0) +
    (st.g2?.actionChoice === 'C. Convene accessible independent dialogue & remedy' ? 2 : 0) +
    (st.g2?.justification?.trim() ? 1 : 0)
  ).toFixed(2);

  const g3 = +(
    ((st.recalls?.g3_csr?.score || 0) / 10) * 1 +
    (norm(st.g3?.labellingCat).includes('legal') || norm(st.g3?.labellingCat).includes('ethical') ? 0.5 : 0) +
    (norm(st.g3?.givingCat).includes('philanthrop') ? 0.5 : 0) +
    (numEq(st.g3?.baselineReq, 240000, 100) ? 1 : 0) +
    (numEq(st.g3?.availBalance, 360000, 100) ? 1 : 0) +
    (reqMet && !selectedB.includes('b_sponsor') && bTotal === 600000 ? 2 : reqMet && bTotal <= 600000 ? 1 : 0) +
    (st.g3?.budgetRationale?.trim() ? 1 : 0) +
    (st.g3?.rdapIgnore === 'Reactive' ? 0.5 : 0) +
    (st.g3?.rdapMin === 'Defensive' ? 0.5 : 0) +
    (st.g3?.rdapRec === 'Accommodative' ? 0.5 : 0) +
    (st.g3?.rdapAnt === 'Proactive' ? 0.5 : 0) +
    (st.g3?.kpiSpec?.trim() ? 1 : 0)
  ).toFixed(2);

  const g4 = +(
    ((st.recalls?.g4_salience?.score || 0) / 10) * 1.5 +
    (norm(st.g4?.broaderTheory).includes('stakeholder') ? 0.5 : 0) +
    (G4_CLAIMS.filter((c) => st.g4?.claims?.[c.id] === c.expected).length / 7) * 5 +
    (norm(st.g4?.workerFlags).replace(/\s+/g, '') === '111' || norm(st.g4?.workerFlags).includes('1,1,1') ? 1 : 0) +
    (st.g4?.workerShifted === 'Definitive' ? 1 : 0) +
    (st.g4?.actionRationale?.trim() ? 1 : 0)
  ).toFixed(2);

  const g5 = +(
    ((st.recalls?.g5_agency?.score || 0) / 10) * 1 +
    (numEq(st.g5?.indPct, 16.67, 0.15) ? 1 : 0) +
    (G5_RACI_ROWS.filter((r) => st.g5?.raci?.[r.id] === r.expected).length / 4) * 5 +
    (st.g5?.actionChoice === 'A. Disclose/recuse & protect quality escalation' ? 2 : 0) +
    (st.g5?.rationale?.trim() ? 1 : 0)
  ).toFixed(2);

  const g6 = +(
    (norm(st.g6?.lensName).includes('4i') || norm(st.g6?.lensName).includes('four i') ? 1 : 0) +
    (G6_INBOX_CARDS.filter((c) => st.g6?.inbox?.[c.id] === c.expected).length / 4) * 3 +
    (st.g6?.objectiveChoice === 'D. Disclosed evidence-reviewed submission & contact log' ? 2 : 0) +
    (st.g6?.rationale?.trim() ? 1 : 0) +
    (st.g6?.objectiveText?.trim() ? 1.5 : 0) +
    (st.g6?.ruleText?.trim() ? 1.5 : 0)
  ).toFixed(2);

  const scoreHits = G7_RISKS.filter((r) => numEq(st.g7?.scores?.[r.id], r.expScore, 0.1)).length;
  const lossHits = G7_RISKS.filter((r) => numEq(st.g7?.losses?.[r.id], r.expLoss, 50)).length;
  const g7 = +(
    (norm(st.g7?.approachName).includes('erm') || norm(st.g7?.approachName).includes('enterprise risk') ? 0.5 : 0) +
    (scoreHits / 6) * 1.5 +
    (lossHits / 6) * 2.4 +
    (st.g7?.topQualitative === 'Water/waste dispute' ? 0.6 : 0) +
    (numEq(st.g7?.residualLoss, 30000, 100) ? 0.5 : 0) +
    (numEq(st.g7?.waterReduction, 60000, 100) ? 0.5 : 0) +
    (st.g7?.rejectOnThis === 'No' ? 1 : 0) +
    (st.g7?.warehouseTriage === 'Stop unsafe work & escalate' ? 1 : 0) +
    (st.g7?.intermediaryTriage === 'Reject & escalate to compliance' ? 1 : 0) +
    (st.g7?.policyTriage === 'Monitor & consult PA' ? 0.5 : 0) +
    (st.g7?.rationale?.trim() ? 0.5 : 0)
  ).toFixed(2);

  const g8 = +(
    (numEq(st.g8?.expA, 155000, 100) ? 1 : 0) +
    (numEq(st.g8?.expB, 140000, 100) ? 1 : 0) +
    (st.g8?.financiallyAttractive === 'Option A' ? 0.5 : 0) +
    (st.g8?.adequateAlone === 'No' ? 0.5 : 0) +
    (st.g8?.ethicsConseq?.trim() ? 1 : 0) +
    (st.g8?.ethicsDuty?.trim() ? 1 : 0) +
    (st.g8?.ethicsRights?.trim() ? 1 : 0) +
    (st.g8?.ethicsFair?.trim() ? 1 : 0) +
    (st.g8?.currentOption === 'D. Select Option B, subject to verified safeguards' ? 2 : 0) +
    (st.g8?.rationale?.trim() ? 1 : 0)
  ).toFixed(2);

  const g9 = +(
    (st.g9?.stage1Choice === 'C. Reject & document' ? 1.5 : 0) +
    (st.g9?.stage2Choice === 'A. Preserve evidence & escalate' ? 1.5 : 0) +
    (st.g9?.rationale?.trim() ? 1 : 0) +
    (st.g9?.employeeReply?.trim() ? 1.5 : 0) +
    (st.g9?.sequenceOrder?.trim() ? 1.5 : 0) +
    (st.g9?.moralType === 'Moral management' ? 1.5 : 0) +
    (st.g9?.incentiveChange?.trim() ? 1.5 : 0)
  ).toFixed(2);

  const g10 = +(
    (numEq(st.g10?.pctDoc, 80, 0.2) ? 0.5 : 0) +
    (numEq(st.g10?.pctMissing, 12.5, 0.2) ? 0.5 : 0) +
    (numEq(st.g10?.pctWithdrawn, 7.5, 0.2) ? 0.5 : 0) +
    (st.g10?.docStatus === 'Eligible subject to checks' ? 0.8 : 0) +
    (st.g10?.missingStatus === 'Hold pending basis/evidence' ? 0.8 : 0) +
    (st.g10?.withdrawnStatus === 'Suppress for this purpose' ? 0.9 : 0) +
    (st.g10?.offDutyTrack === 'A. Restrict use, reject off-duty GPS & block unverifiable automation' ? 2 : 0) +
    (st.g10?.rationale?.trim() ? 1 : 0) +
    (st.g10?.piaContacts?.trim() ? 1 : 0) +
    (st.g10?.piaGps?.trim() ? 1 : 0) +
    (st.g10?.piaAuto?.trim() ? 1 : 0)
  ).toFixed(2);

  const g11 = +(
    (norm(st.g11?.framework).includes('ungp') || norm(st.g11?.framework).includes('guiding principle') ? 2 : 0) +
    (st.g11?.rightsVsLocal?.trim() ? 1 : 0) +
    (G11_SUPPLIER_CARDS.filter((c) => st.g11?.cards?.[c.id] === c.expected).length / 4) * 2 +
    (st.g11?.evidenceRationale?.trim() ? 1 : 0) +
    (st.g11?.partnerAction === 'C. Pause award, verify evidence & require remedy' ? 2 : 0) +
    (st.g11?.approvalStatus === 'Pending Approval' ? 1 : 0) +
    (st.g11?.followUpRule?.trim() ? 1 : 0)
  ).toFixed(2);

  const g12 = +(
    (G12_REGULATORS.filter((r) => st.g12?.regulators?.[r.id] === r.expected).length / 6) * 3 +
    (st.g12?.regTypes?.trim() ? 1 : 0) +
    (st.g12?.envStatus === 'Pending Approval' ? 1.5 : 0) +
    (st.g12?.techStatus === 'Pending Approval' ? 1.5 : 0) +
    (st.g12?.canPackNow === 'A. Continue evaluation only; withhold packaging' ? 1.5 : 0) +
    (st.g12?.approvalStatus === 'Pending Approval' ? 1 : 0) +
    (st.g12?.rationale?.trim() ? 0.5 : 0)
  ).toFixed(2);

  const g13 = +(
    (norm(st.g13?.cycleStage).includes('formulation') || norm(st.g13?.cycleStage).includes('consultation') ? 0.5 : 0) +
    (numEq(st.g13?.rateA, 65, 0.2) ? 0.5 : 0) +
    (numEq(st.g13?.rateB, 70, 0.2) ? 0.5 : 0) +
    (numEq(st.g13?.incCostA, 4, 0.1) ? 0.75 : 0) +
    (numEq(st.g13?.incCostB, 2.75, 0.1) ? 0.75 : 0) +
    (st.g13?.bothMeetTarget === 'Both A and B meet 60%' ? 1 : 0) +
    (st.g13?.submissionText?.trim() ? 3 : 0) +
    (st.g13?.hearingOutcome?.trim() ? 3 : 0)
  ).toFixed(2);

  const g14 = +(
    (numEq(st.g14?.pctVerified, 75, 0.2) ? 0.75 : 0) +
    (numEq(st.g14?.pctIncomplete, 17.5, 0.2) ? 0.75 : 0) +
    (numEq(st.g14?.pctMisleading, 7.5, 0.2) ? 0.75 : 0) +
    (norm(st.g14?.conceptTerm).includes('asymmetry') ? 0.75 : 0) +
    (st.g14?.triageA === 'Maintain subject to approval' ? 1 : 0) +
    (st.g14?.triageB === 'Hold / verify' ? 1 : 0) +
    (st.g14?.triageC === 'Remove / correct immediately & escalate' ? 1 : 0) +
    (st.g14?.triageD === 'Remove / correct immediately & escalate' ? 1 : 0) +
    (st.g14?.correctionNotice?.trim() ? 3 : 0)
  ).toFixed(2);

  const g15 = +(
    (st.g15?.stage1Choice === 'C. Hold affected stock & trace' ? 1.5 : 0) +
    (st.g15?.rationale?.trim() ? 0.5 : 0) +
    (numEq(st.g15?.pctRecovered, 75, 0.2) ? 0.75 : 0) +
    (numEq(st.g15?.pctShippedAccounted, 87.5, 0.2) ? 0.75 : 0) +
    (numEq(st.g15?.pctBatchAccounted, 90.83, 0.2) ? 0.75 : 0) +
    (numEq(st.g15?.unaccounted, 1100, 5) ? 0.75 : 0) +
    (numEq(st.g15?.emergencyCost, 227800, 100) ? 1 : 0) +
    (numEq(st.g15?.remainingReserve, 72200, 100) ? 1 : 0) +
    (st.g15?.holdingStatement?.trim() ? 2 : 0) +
    (norm(st.g15?.theoryName).includes('scct') || norm(st.g15?.theoryName).includes('situational crisis') ? 1 : 0)
  ).toFixed(2);

  const g16 = +(
    (numEq(st.g16?.waterBase, 5, 0.1) ? 0.5 : 0) +
    (numEq(st.g16?.waterLater, 4, 0.1) ? 0.5 : 0) +
    (numEq(st.g16?.intensityChange, -20, 0.5) ? 0.5 : 0) +
    (numEq(st.g16?.waterChange, -12, 0.5) ? 0.5 : 0) +
    (numEq(st.g16?.outputChange, 10, 0.5) ? 0.5 : 0) +
    (numEq(st.g16?.recoveryBase, 30, 0.5) ? 0.5 : 0) +
    (numEq(st.g16?.recoveryLater, 55, 0.5) ? 0.5 : 0) +
    (numEq(st.g16?.recoveryChangePp, 25, 0.5) ? 0.75 : 0) +
    (numEq(st.g16?.targetGapPp, 5, 0.5) ? 0.75 : 0) +
    (norm(st.g16?.frameworkName).includes('triple bottom') || norm(st.g16?.frameworkName).includes('tbl') ? 0.5 : 0) +
    (st.g16?.greenClaimOk === 'No' ? 1 : 0) +
    (st.g16?.missingImpact?.trim() ? 0.5 : 0) +
    (st.g16?.scorecard?.trim() ? 3 : 0)
  ).toFixed(2);

  const g17 = +(
    (numEq(st.g17?.backlog, 16, 0.2) ? 0.8 : 0) +
    (numEq(st.g17?.closureRate, 60, 0.2) ? 0.8 : 0) +
    (numEq(st.g17?.verifiedRemedyRate, 75, 0.2) ? 0.8 : 0) +
    (numEq(st.g17?.verifiedRemedyTotalRate, 45, 0.2) ? 0.8 : 0) +
    (numEq(st.g17?.ackRate, 80, 0.2) ? 0.8 : 0) +
    (st.g17?.donationChoice === 'A. Reject condition, consult & verify remedies' ? 2 : 0) +
    (st.g17?.rationale?.trim() ? 1 : 0) +
    (st.g17?.dialogueLog?.trim() ? 3 : 0)
  ).toFixed(2);

  const g18 = +(
    (numEq(st.g18?.closingCount, 84, 0.2) ? 0.5 : 0) +
    (numEq(st.g18?.avgHeadcount, 82, 0.2) ? 1 : 0) +
    (numEq(st.g18?.turnoverRate, 9.76, 0.15) ? 1.5 : 0) +
    (st.g18?.retentionLimit?.trim() ? 1 : 0) +
    (st.g18?.hrSchedule?.trim() ? 1 : 0) +
    (st.g18?.hrTraining?.trim() ? 1 : 0) +
    (st.g18?.hrVoice?.trim() ? 1 : 0) +
    (norm(st.g18?.theoryName).includes('psychological') || norm(st.g18?.theoryName).includes('justice') ? 1 : 0) +
    (st.g18?.approachChoice === 'C. Facilitate protected worker voice & consultation' ? 2 : 0)
  ).toFixed(2);

  const g19 = +(
    (numEq(st.g19?.incidentRate, 3.75, 0.1) ? 1 : 0) +
    (numEq(st.g19?.nearMissIncrease, 83.33, 0.2) ? 1 : 0) +
    (numEq(st.g19?.trainingRate, 85.71, 0.2) ? 1 : 0) +
    (numEq(st.g19?.untrainedCount, 12, 0.2) ? 1 : 0) +
    (norm(st.g19?.hierarchyOrder).includes('elim') && norm(st.g19?.hierarchyOrder).includes('ppe') ? 2 : st.g19?.hierarchyOrder ? 1 : 0) +
    (st.g19?.nearMissInterp?.trim() ? 1 : 0) +
    (st.g19?.monitoringDecision === 'B. Reject off-duty GPS & unrestricted medical access' ? 2 : 0) +
    (st.g19?.mandatoryRule?.trim() ? 1 : 0)
  ).toFixed(2);

  const g20 = +(
    (numEq(st.g20?.womenRate, 5, 0.2) ? 1 : 0) +
    (numEq(st.g20?.menRate, 22.5, 0.2) ? 1 : 0) +
    (numEq(st.g20?.gapPp, 17.5, 0.2) ? 1 : 0) +
    (numEq(st.g20?.selectionRatio, 22.22, 0.2) ? 1 : 0) +
    (st.g20?.interpChoice === 'D. Disparity signal requiring job/stage/criterion review' ? 2 : 0) +
    (norm(st.g20?.conceptTerm).includes('indirect') || norm(st.g20?.conceptTerm).includes('adverse') ? 1 : 0) +
    (st.g20?.actionPlan?.trim() ? 3 : 0)
  ).toFixed(2);

  const g21 = +(
    (numEq(st.g21?.empConf, 70, 0.2) ? 0.3 : 0) +
    (numEq(st.g21?.resConf, 60, 0.2) ? 0.3 : 0) +
    (numEq(st.g21?.retConf, 76, 0.2) ? 0.3 : 0) +
    (numEq(st.g21?.pubConf, 62, 0.2) ? 0.3 : 0) +
    (numEq(st.g21?.q3Pooled, 67, 0.2) ? 0.45 : 0) +
    (numEq(st.g21?.gapChange, 16, 0.2) ? 0.45 : 0) +
    (numEq(st.g21?.pooledDelta, 10, 0.2) ? 0.45 : 0) +
    (numEq(st.g21?.gapDelta, -16, 0.2) || numEq(st.g21?.gapDelta, 16, 0.2) ? 0.45 : 0) +
    (numEq(st.g21?.reserveBalance, 72200, 100) ? 1 : 0) +
    (st.g21?.boardDecision && st.g21?.boardDecision !== 'A. Full expansion now' ? 3 : 0) +
    (st.g21?.resolutionText?.trim() ? 3 : 0)
  ).toFixed(2);

  const scores = [g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11, g12, g13, g14, g15, g16, g17, g18, g19, g20, g21];
  const games = ADVOCACY_STAGES.map((s, idx) => ({ ...s, score: +Number(scores[idx]).toFixed(1) }));
  const rawTotal = +scores.reduce((a, b) => a + b, 0).toFixed(1);
  const totalScore = Math.min(100, Math.round((rawTotal / 210) * 100));

  const q1Score = Math.round((scores.slice(0, 5).reduce((a, b) => a + b, 0) / 50) * 100);
  const q2Score = Math.round((scores.slice(5, 11).reduce((a, b) => a + b, 0) / 60) * 100);
  const q3Score = Math.round((scores.slice(11, 16).reduce((a, b) => a + b, 0) / 50) * 100);
  const q4Score = Math.round((scores.slice(16, 21).reduce((a, b) => a + b, 0) / 50) * 100);

  return {
    rawTotal,
    maxRawTotal: 210,
    totalScore,
    level1Pct: q1Score,
    level2Pct: Math.round(((q2Score + q3Score) / 2)),
    level3Pct: q4Score,
    quarterPcts: { q1: q1Score, q2: q2Score, q3: q3Score, q4: q4Score },
    games,
    gates,
    stewardshipTotal: bTotal,
  };
}
