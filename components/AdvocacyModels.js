'use client';

import { useState } from 'react';

const MODELS = [
  { id: 'csp', short: 'CSP Model', title: 'Corporate Social Performance (CSP) Model' },
  { id: 'csr', short: 'CSR Pyramid', title: 'Carroll’s CSR Pyramid' },
  { id: 'tbl', short: 'Triple Bottom-Line', title: 'Stakeholder Bottom-Line / Triple Bottom-Line' },
  { id: 'stakeholder', short: 'Salience (P–L–U)', title: 'Stakeholder Salience Model (P–L–U)' },
  { id: 'attributes', short: 'Attributes (4)', title: 'Stakeholder Attributes Model (L · P · U · Proximity)' },
  { id: 'value', short: 'Value Model', title: 'Stakeholder Value Model' },
  { id: 'clarkson', short: 'Clarkson (8)', title: 'Clarkson Stakeholder Management Principles' },
  { id: 'hierarchy', short: 'Corp. Hierarchy', title: 'Corporation Hierarchy of Authority' },
  { id: 'public_policy', short: 'Public Policy', title: 'Corporate Public Policy Concept & Elements' },
  { id: 'strategy_levels', short: 'Strategy & Enterprise', title: 'Key Strategy Levels & Enterprise-Level Thinking' },
  { id: 'public_affairs', short: 'Public Affairs', title: 'Public Affairs Architecture' },
  { id: 'fouris', short: '4Is Lens', title: '4Is Nonmarket Lens' },
  { id: 'ungp', short: 'UNGP Pillars', title: 'UN Guiding Principles (Protect · Respect · Remedy)' },
];

function CspModelDiagram() {
  const [active, setActive] = useState('principles');
  const nodes = {
    principles: {
      title: '1. Principles of Corporate Social Responsibility',
      sub: 'Institutional · Organisational · Individual',
      body: 'Defines why a firm has responsibilities to society beyond profit: social legitimacy (institutional), public responsibility for operational impacts (organisational), and managerial moral discretion (individual).',
    },
    issues: {
      title: '2. Social Issues Management',
      sub: 'Consumer Safety · Water & Waste · Labour · Privacy',
      body: 'Identifies the concrete societal and regulatory issues affecting the firm’s operations and stakeholders so management does not treat nonmarket pressures as afterthoughts.',
    },
    processes: {
      title: '3. Processes of Social Responsiveness',
      sub: 'Environmental Assessment · Stakeholder Management · Issues Management',
      body: 'The organisational capability and philosophy for scanning the nonmarket environment, consulting affected groups, and responding proactively before harm or enforcement occurs.',
    },
    outcomes: {
      title: '4. Outcomes of Corporate Behaviour',
      sub: 'Social Impacts · Programmes · Policies',
      body: 'Measurable real-world performance: verified grievance remedies, safe product batches, container recovery rates, worker safety, and durable public trust.',
    },
  };
  const info = nodes[active];

  return (
    <div>
      <svg viewBox="0 0 720 215" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <marker id="csp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#699e34" />
          </marker>
        </defs>
        <line x1="175" y1="95" x2="205" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />
        <line x1="365" y1="95" x2="395" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />
        <line x1="555" y1="95" x2="585" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />
        <path d="M 645 145 Q 360 205 95 145" fill="none" stroke="#0d2b45" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#csp-arrow)" />
        <text x="360" y="198" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">Continuous Feedback &amp; Legitimacy Loop</text>
        {[
          { id: 'principles', x: 15, label: 'CSR Principles', sub: 'Legitimacy & Duties' },
          { id: 'issues', x: 205, label: 'Social Issues', sub: 'Water · Safety · Rights' },
          { id: 'processes', x: 395, label: 'Responsiveness', sub: 'Scan · Consult · Act' },
          { id: 'outcomes', x: 585, label: 'CSP Outcomes', sub: 'Verified Impact' },
        ].map((b, i) => {
          const on = active === b.id;
          return (
            <g key={b.id} onClick={() => setActive(b.id)} style={{ cursor: 'pointer' }}>
              <rect x={b.x} y="45" width={i === 3 ? 120 : 160} height="98" rx="14" fill={on ? '#0d2b45' : '#f8fafc'} stroke={on ? '#84cc16' : '#cbd5e1'} strokeWidth={on ? 2.5 : 1.5} />
              <circle cx={b.x + (i === 3 ? 60 : 80)} cy="70" r="13" fill={on ? '#699e34' : '#e2e8f0'} />
              <text x={b.x + (i === 3 ? 60 : 80)} y="74" textAnchor="middle" fontSize="11" fontWeight="800" fill={on ? '#fff' : '#0d2b45'}>{i + 1}</text>
              <text x={b.x + (i === 3 ? 60 : 80)} y="103" textAnchor="middle" fontSize="13" fontWeight="800" fill={on ? '#fff' : '#0f172a'}>{b.label}</text>
              <text x={b.x + (i === 3 ? 60 : 80)} y="122" textAnchor="middle" fontSize="10.5" fill={on ? '#cbd5e1' : '#64748b'}>{b.sub}</text>
            </g>
          );
        })}
      </svg>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34', background: 'rgba(27,77,46,0.06)' }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <b style={{ color: '#0d2b45' }}>{info.title}</b>
          <span className="tag" style={{ fontSize: 11 }}>{info.sub}</span>
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{info.body}</p>
      </div>
    </div>
  );
}

function CsrPyramidDiagram() {
  const [layer, setLayer] = useState('legal');
  const layers = {
    philanthropic: { title: 'Philanthropic Responsibilities (Desired)', desc: 'Voluntary goodwill & community investment. Must NEVER substitute for unresolved safety, environmental, or legal obligations.' },
    ethical: { title: 'Ethical Responsibilities (Expected)', desc: 'Fairness, transparency, rights respect, and avoiding harm even when not codified in statute.' },
    legal: { title: 'Legal Responsibilities (Required)', desc: 'Mandatory compliance with FDA, EPA (Act 1124), GRA, DPC (Act 843), GSA, and Companies Act (Act 992) before operations proceed.' },
    economic: { title: 'Economic Responsibilities (Foundational)', desc: 'Viable, sustainable value creation for investors, workers, and suppliers within ethical and legal boundaries.' },
  };
  const info = layers[layer];

  return (
    <div>
      <div style={{ display: 'grid', gap: 6, maxWidth: 480, margin: '0 auto' }}>
        {[
          { id: 'philanthropic', w: '56%', label: '4. Philanthropic Responsibilities', bg: '#699e34' },
          { id: 'ethical', w: '72%', label: '3. Ethical Responsibilities', bg: '#1b4d2e' },
          { id: 'legal', w: '86%', label: '2. Legal Responsibilities', bg: '#133a5c' },
          { id: 'economic', w: '100%', label: '1. Economic Responsibilities', bg: '#0d2b45' },
        ].map((item) => {
          const on = layer === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setLayer(item.id)}
              style={{
                width: item.w,
                margin: '0 auto',
                padding: '10px 14px',
                borderRadius: 10,
                border: on ? '2px solid #84cc16' : '1px solid rgba(255,255,255,0.2)',
                background: item.bg,
                color: '#fff',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function TripleBottomLineDiagram() {
  const [active, setActive] = useState('economic');
  const dims = {
    economic: { title: 'Economic (Profit & Viability)', desc: 'Sustained financial performance, fair supplier payments, and responsible investment without externalising harm.' },
    social: { title: 'Social (People & Community)', desc: 'Worker safety, fair wages, collective voice, community grievance remedy, and consumer protection.' },
    environmental: { title: 'Environmental (Planet & Stewardship)', desc: 'Absolute water impact, effluent control, verified container recovery, and waste-hierarchy compliance.' },
  };
  const info = dims[active];

  return (
    <div>
      <svg viewBox="0 0 520 235" style={{ width: '100%', maxWidth: 460, height: 'auto', display: 'block', margin: '0 auto' }}>
        <circle cx="205" cy="95" r="74" fill={active === 'economic' ? 'rgba(13,43,69,0.28)' : 'rgba(13,43,69,0.1)'} stroke="#0d2b45" strokeWidth={active === 'economic' ? 3 : 1.5} onClick={() => setActive('economic')} style={{ cursor: 'pointer' }} />
        <circle cx="315" cy="95" r="74" fill={active === 'social' ? 'rgba(27,77,46,0.28)' : 'rgba(27,77,46,0.1)'} stroke="#1b4d2e" strokeWidth={active === 'social' ? 3 : 1.5} onClick={() => setActive('social')} style={{ cursor: 'pointer' }} />
        <circle cx="260" cy="158" r="74" fill={active === 'environmental' ? 'rgba(105,158,52,0.3)' : 'rgba(105,158,52,0.1)'} stroke="#699e34" strokeWidth={active === 'environmental' ? 3 : 1.5} onClick={() => setActive('environmental')} style={{ cursor: 'pointer' }} />
        <text x="165" y="75" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0d2b45">ECONOMIC</text>
        <text x="355" y="75" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#1b4d2e">SOCIAL</text>
        <text x="260" y="205" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#4d7c22">ENVIRONMENTAL</text>
        <text x="260" y="120" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f172a">Sustainable</text>
        <text x="260" y="133" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f172a">Value</text>
      </svg>
      <div className="sub" style={{ marginTop: 8, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function StakeholderSalienceDiagram() {
  const [p, setP] = useState(true);
  const [l, setL] = useState(true);
  const [u, setU] = useState(true);

  const key = `${p ? 1 : 0}${l ? 1 : 0}${u ? 1 : 0}`;
  const map = {
    '111': { name: 'Definitive Stakeholder', tier: 'High Salience (All 3)', desc: 'Possesses Power, Legitimacy, and Urgency. Management has an immediate, clear mandate to prioritise and act.' },
    '110': { name: 'Dominant Stakeholder', tier: 'Expectant (2 Attributes)', desc: 'Powerful and legitimate, with formal standing (e.g. Board/regulators), though without an immediate time-critical crisis.' },
    '011': { name: 'Dependent Stakeholder', tier: 'Expectant (2 Attributes)', desc: 'Has legitimate and urgent claims (e.g. affected residents or workers), but lacks independent power and relies on others or advocacy.' },
    '101': { name: 'Dangerous Stakeholder', tier: 'Expectant (2 Attributes)', desc: 'Coercive power and urgency without legitimacy — can disrupt operations if unaddressed.' },
    '100': { name: 'Dormant Stakeholder', tier: 'Latent (1 Attribute)', desc: 'Holds unused power without current legitimacy or urgency; monitor for activation.' },
    '010': { name: 'Discretionary Stakeholder', tier: 'Latent (1 Attribute)', desc: 'Legitimate claim without power or urgency; typically engaged via voluntary CSR.' },
    '001': { name: 'Demanding Stakeholder', tier: 'Latent (1 Attribute)', desc: 'Urgent noise without power or legitimacy; low immediate priority.' },
    '000': { name: 'Non-Stakeholder', tier: '0 Attributes', desc: 'Toggle at least one attribute (Power, Legitimacy, or Urgency) to classify a stakeholder.' },
  };
  const res = map[key];

  return (
    <div>
      <div className="row" style={{ gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <button type="button" className={`sb-chip ${p ? 'is-active' : ''}`} onClick={() => setP((v) => !v)}>{p ? '✓ ' : ''}Power (P)</button>
        <button type="button" className={`sb-chip ${l ? 'is-active' : ''}`} onClick={() => setL((v) => !v)}>{l ? '✓ ' : ''}Legitimacy (L)</button>
        <button type="button" className={`sb-chip ${u ? 'is-active' : ''}`} onClick={() => setU((v) => !v)}>{u ? '✓ ' : ''}Urgency (U)</button>
      </div>
      <svg viewBox="0 0 520 245" style={{ width: '100%', maxWidth: 480, height: 'auto', display: 'block', margin: '0 auto' }}>
        <circle cx="205" cy="95" r="76" fill={p ? 'rgba(13,43,69,0.22)' : 'rgba(148,163,184,0.08)'} stroke={p ? '#0d2b45' : '#cbd5e1'} strokeWidth="2.5" onClick={() => setP((v) => !v)} style={{ cursor: 'pointer' }} />
        <circle cx="315" cy="95" r="76" fill={l ? 'rgba(27,77,46,0.22)' : 'rgba(148,163,184,0.08)'} stroke={l ? '#1b4d2e' : '#cbd5e1'} strokeWidth="2.5" onClick={() => setL((v) => !v)} style={{ cursor: 'pointer' }} />
        <circle cx="260" cy="162" r="76" fill={u ? 'rgba(105,158,52,0.24)' : 'rgba(148,163,184,0.08)'} stroke={u ? '#699e34' : '#cbd5e1'} strokeWidth="2.5" onClick={() => setU((v) => !v)} style={{ cursor: 'pointer' }} />
        <text x="165" y="65" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0d2b45">POWER</text>
        <text x="355" y="65" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1b4d2e">LEGITIMACY</text>
        <text x="260" y="218" textAnchor="middle" fontSize="12" fontWeight="800" fill="#4d7c22">URGENCY</text>
        <text x="260" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">Dominant</text>
        <text x="220" y="138" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">Dangerous</text>
        <text x="300" y="138" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">Dependent</text>
        <text x="260" y="122" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0d2b45">Definitive</text>
      </svg>
      <div className="sub" style={{ marginTop: 8, borderColor: '#0d2b45', background: 'rgba(13,43,69,0.05)' }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <b style={{ color: '#0d2b45' }}>{res.name}</b>
          <span className="tag gold" style={{ fontSize: 11 }}>{res.tier}</span>
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{res.desc}</p>
      </div>
    </div>
  );
}

function StakeholderAttributesDiagram() {
  const [active, setActive] = useState('legitimacy');
  const attrs = {
    legitimacy: { title: 'Legitimacy', desc: 'Perceived validity or appropriateness of a stakeholder’s claim based on contracts, moral rights, or social expectations.' },
    power: { title: 'Power', desc: 'Ability of a stakeholder to bring about desired outcomes through coercive, utilitarian (material), or normative/symbolic means.' },
    urgency: { title: 'Urgency', desc: 'Degree to which stakeholder claims call for immediate attention due to time sensitivity and criticality.' },
    proximity: { title: 'Proximity', desc: 'Spatial, operational, or relational closeness to the firm (e.g. local host communities, direct facility workers, and nearby residents).' },
  };
  const info = attrs[active];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
        {Object.entries(attrs).map(([k, v], i) => {
          const on = active === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setActive(k)}
              style={{
                padding: '12px 10px',
                borderRadius: 12,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#0d2b45' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, opacity: 0.75 }}>ATTRIBUTE {i + 1}</div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>{v.title}</div>
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function StakeholderValueDiagram() {
  const [active, setActive] = useState('normative');
  const vals = {
    descriptive: { title: 'Descriptive Value', desc: 'Describes and explains how managers and corporations actually behave, perceive stakeholders, and balance competing interests in practice.' },
    instrumental: { title: 'Instrumental Value', desc: 'Examines the link between stakeholder-oriented management and corporate performance outcomes such as trust, stability, and long-term viability.' },
    normative: { title: 'Normative Value', desc: 'Establishes the moral basis for stakeholder consideration: each stakeholder group has intrinsic value and rights regardless of financial leverage.' },
  };
  const info = vals[active];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {Object.entries(vals).map(([k, v], i) => {
          const on = active === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setActive(k)}
              style={{
                padding: '12px 10px',
                borderRadius: 12,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#1b4d2e' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, opacity: 0.8 }}>PERSPECTIVE {i + 1}</div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>{v.title}</div>
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10 }}>
        <b style={{ color: '#0d2b45' }}>{info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function ClarksonPrinciplesDiagram() {
  const [idx, setIdx] = useState(0);
  const principles = [
    { key: 'Acknowledge', text: 'Principle 1 · Acknowledge and actively monitor the concerns of all legitimate stakeholders.' },
    { key: 'Monitor', text: 'Principle 1 · Continuously monitor stakeholder expectations and operational impacts in decision-making.' },
    { key: 'Listen', text: 'Principle 2 · Listen to and openly communicate with stakeholders about their concerns and contributions.' },
    { key: 'Communicate', text: 'Principle 2 · Communicate transparently about risks, trade-offs, and verified outcomes.' },
    { key: 'Adopt', text: 'Principle 3 · Adopt processes and modes of behaviour that are sensitive to the concerns and capabilities of each constituency.' },
    { key: 'Recognise', text: 'Principle 4 · Recognise the interdependence of efforts and rewards among stakeholders, and achieve a fair distribution of benefits and burdens.' },
    { key: 'Work', text: 'Principle 5 · Work cooperatively with other entities, both public and private, to insure that risks and harms are minimised and appropriately compensated.' },
    { key: 'Avoid', text: 'Principle 6–7 · Avoid altogether activities that might jeopardise inalienable human rights or give rise to risks that are patently unacceptable.' },
  ];
  const info = principles[idx];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 7 }}>
        {principles.map((p, i) => {
          const on = idx === i;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setIdx(i)}
              style={{
                padding: '10px 8px',
                borderRadius: 10,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#0d2b45' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                fontWeight: 800,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {i + 1}. {p.key}
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.key}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.text}</p>
      </div>
    </div>
  );
}

function CorporationHierarchyDiagram() {
  const [idx, setIdx] = useState(2);
  const levels = [
    { name: '1. Business Registration / Charter', desc: 'Legal incorporation and constitutional charter defining corporate purpose, lawful scope, and statutory duties.' },
    { name: '2. Shareholders', desc: 'Equity owners who provide risk capital, appoint/remove directors, and exercise ultimate governance rights at general meetings.' },
    { name: '3. Board of Directors', desc: 'Fiduciary governing body responsible for strategic oversight, conflict-of-interest recusal, risk governance, and executive accountability.' },
    { name: '4. Management', desc: 'Executive leadership executing strategy, running operations, and maintaining internal compliance and reporting controls.' },
    { name: '5. Employees', desc: 'Workforce delivering day-to-day operations, entitled to safe conditions, fair treatment, privacy, and protected voice.' },
  ];
  const info = levels[idx];

  return (
    <div>
      <div style={{ display: 'grid', gap: 6, maxWidth: 460, margin: '0 auto' }}>
        {levels.map((lv, i) => {
          const on = idx === i;
          return (
            <button
              key={lv.name}
              type="button"
              onClick={() => setIdx(i)}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#0d2b45' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {lv.name}
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.name}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function CorporatePublicPolicyDiagram() {
  const [el, setEl] = useState(0);
  const elements = [
    { name: 'Employee safety and privacy', desc: 'Mandatory OHS controls, hazard prevention (hierarchy of controls), and proportionate, non-intrusive worker data protection.' },
    { name: 'Product safety', desc: 'Precautionary quality verification, batch traceability, prompt recalls, and truthful hazard/warning disclosures.' },
    { name: 'Sexual harassment', desc: 'Zero-tolerance workplace dignity standards, confidential non-retaliatory reporting, and independent investigation.' },
    { name: 'Environmental Sustainability', desc: 'Absolute water and waste stewardship, verified container recovery, and non-greenwashed reporting.' },
    { name: 'Affirmative Action', desc: 'Fair, structured recruitment criteria, adverse-impact monitoring, and lawful barrier removal to advance equity.' },
  ];
  const info = elements[el];

  return (
    <div>
      <div className="sub" style={{ marginTop: 0, marginBottom: 10, background: 'rgba(13,43,69,0.05)', borderColor: '#0d2b45' }}>
        <b style={{ color: '#0d2b45', fontSize: 12.5 }}>Concept Definition</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>
          Corporate public policy is a firm’s posture, stance, strategy or position regarding the public, social, global, and ethical aspects of stakeholders and corporate functioning.
        </p>
      </div>
      <div className="row" style={{ gap: 7, flexWrap: 'wrap' }}>
        {elements.map((item, i) => (
          <button
            key={item.name}
            type="button"
            className={`sb-chip ${el === i ? 'is-active' : ''}`}
            onClick={() => setEl(i)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="sub" style={{ marginTop: 10, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{info.name}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function StrategyLevelsDiagram() {
  const [lvl, setLvl] = useState(0);
  const [art, setArt] = useState(0);
  const levels = [
    { name: '1. Enterprise-level strategy', desc: 'Defines what the firm stands for in society — its core values, legitimacy, ethical boundaries, and stakeholder purpose.' },
    { name: '2. Corporate-level strategy', desc: 'Determines which businesses, markets, and geographies (e.g. UK vs Ghana pilot) the corporation operates in and how resources are allocated.' },
    { name: '3. Business-level strategy', desc: 'Defines how each business unit competes and creates value in its chosen market (cost, differentiation, partnerships).' },
    { name: '4. Functional-level strategy', desc: 'Aligns operational functions (HR, Compliance, Quality, Public Affairs, Finance, Marketing) to execute safely and responsibly.' },
  ];
  const artefacts = [
    'Codes of ethics',
    'Codes of conduct',
    'Mission statements',
    'Values statements',
    'Corporate creeds',
    'Vision statements',
    'Policy-oriented codes and statements',
  ];

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'grid', gap: 6 }}>
        {levels.map((l, i) => (
          <button
            key={l.name}
            type="button"
            onClick={() => setLvl(i)}
            style={{
              padding: '9px 12px',
              borderRadius: 9,
              border: lvl === i ? '2px solid #84cc16' : '1.5px solid var(--line)',
              background: lvl === i ? '#0d2b45' : 'var(--bg-soft, #f8fafc)',
              color: lvl === i ? '#fff' : 'var(--ink)',
              textAlign: 'left',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {l.name}
          </button>
        ))}
      </div>
      <div className="sub" style={{ marginTop: 0, borderColor: '#699e34' }}>
        <b style={{ color: '#0d2b45' }}>{levels[lvl].name}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{levels[lvl].desc}</p>
      </div>
      <div>
        <small className="muted" style={{ display: 'block', fontWeight: 700, marginBottom: 6 }}>Enterprise-Level Thinking Artefacts:</small>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {artefacts.map((a, i) => (
            <button key={a} type="button" className={`sb-chip ${art === i ? 'is-active' : ''}`} style={{ fontSize: 11.5 }} onClick={() => setArt(i)}>
              {a}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PublicAffairsDiagram() {
  const [idx, setIdx] = useState(0);
  const pillars = [
    { name: 'Corporate public policy', desc: 'Articulates the firm’s principled stance on public, social, environmental, and ethical issues affecting stakeholders.' },
    { name: 'Issues and crisis management', desc: 'Early-warning scanning, risk triage, batch-alert containment, and transparent crisis communication (SCCT).' },
    { name: 'Governmental relations', desc: 'Evidence-based, disclosed, non-corrupt engagement with regulators and public consultations without seeking privileged access.' },
    { name: 'Corporate communications', desc: 'Truthful, non-misleading, two-way symmetrical communication with consumers, communities, workers, and regulators.' },
  ];
  const info = pillars[idx];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        {pillars.map((p, i) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setIdx(i)}
            style={{
              padding: '12px 12px',
              borderRadius: 12,
              border: idx === i ? '2px solid #84cc16' : '1.5px solid var(--line)',
              background: idx === i ? '#1b4d2e' : 'var(--bg-soft, #f8fafc)',
              color: idx === i ? '#fff' : 'var(--ink)',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800, opacity: 0.78 }}>FUNCTION {i + 1}</div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>{p.name}</div>
          </button>
        ))}
      </div>
      <div className="sub" style={{ marginTop: 10 }}>
        <b style={{ color: '#0d2b45' }}>{info.name}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function FourIsDiagram() {
  const [step, setStep] = useState('issues');
  const items = {
    issues: { title: 'Issues', desc: 'What concrete policy, safety, environmental, or social problem is at stake (e.g. packaging recovery, water use)?' },
    interests: { title: 'Interests', desc: 'Which stakeholders, regulators, communities, and competitors hold a stake, and what are their incentives?' },
    institutions: { title: 'Institutions', desc: 'Which formal bodies (EPA, FDA, GRA, Parliament, local assemblies) hold rulemaking and enforcement authority?' },
    information: { title: 'Information', desc: 'What verified evidence, technical audits, and transparent data support an ethical, non-corrupt policy position?' },
  };
  const info = items[step];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        {Object.entries(items).map(([k, v], idx) => {
          const on = step === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setStep(k)}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#0d2b45' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.75 }}>PILLAR {idx + 1}</div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>{v.title}</div>
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10 }}>
        <b>4Is Lens — {info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

function UngpDiagram() {
  const [pillar, setPillar] = useState('respect');
  const pillars = {
    protect: { title: 'Pillar 1: State Duty to Protect', desc: 'Governments and regulators must enact and enforce laws protecting human rights, labour, safety, and the environment.' },
    respect: { title: 'Pillar 2: Corporate Responsibility to Respect', desc: 'Businesses must conduct ongoing human-rights due diligence across operations and supply chains to avoid infringing rights.' },
    remedy: { title: 'Pillar 3: Access to Remedy', desc: 'Both state and operational grievance mechanisms must provide timely, verified, and fair remedies when harms occur.' },
  };
  const info = pillars[pillar];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {Object.entries(pillars).map(([k, v], idx) => {
          const on = pillar === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setPillar(k)}
              style={{
                padding: '12px 10px',
                borderRadius: 12,
                border: on ? '2px solid #84cc16' : '1.5px solid var(--line)',
                background: on ? '#1b4d2e' : 'var(--bg-soft, #f8fafc)',
                color: on ? '#fff' : 'var(--ink)',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.8 }}>PILLAR {idx + 1}</div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>{v.title.replace(/^Pillar \d: /, '')}</div>
            </button>
          );
        })}
      </div>
      <div className="sub" style={{ marginTop: 10 }}>
        <b>{info.title}</b>
        <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{info.desc}</p>
      </div>
    </div>
  );
}

export default function AdvocacyModels({ defaultModel = 'csp', compact = false }) {
  const [selected, setSelected] = useState(defaultModel);
  const meta = MODELS.find((m) => m.id === selected) || MODELS[0];

  return (
    <div className={compact ? 'sub' : 'card'} style={{ marginTop: 0 }}>
      <div style={{ marginBottom: 10 }}>
        <span className="tag" style={{ marginBottom: 4 }}>Interactive Conceptual Models</span>
        <h4 style={{ margin: '2px 0 8px' }}>{meta.title}</h4>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`sb-chip ${selected === m.id ? 'is-active' : ''}`}
              style={{ fontSize: 11, padding: '4px 9px' }}
              onClick={() => setSelected(m.id)}
            >
              {m.short}
            </button>
          ))}
        </div>
      </div>

      {selected === 'csp' && <CspModelDiagram />}
      {selected === 'csr' && <CsrPyramidDiagram />}
      {selected === 'tbl' && <TripleBottomLineDiagram />}
      {selected === 'stakeholder' && <StakeholderSalienceDiagram />}
      {selected === 'attributes' && <StakeholderAttributesDiagram />}
      {selected === 'value' && <StakeholderValueDiagram />}
      {selected === 'clarkson' && <ClarksonPrinciplesDiagram />}
      {selected === 'hierarchy' && <CorporationHierarchyDiagram />}
      {selected === 'public_policy' && <CorporatePublicPolicyDiagram />}
      {selected === 'strategy_levels' && <StrategyLevelsDiagram />}
      {selected === 'public_affairs' && <PublicAffairsDiagram />}
      {selected === 'fouris' && <FourIsDiagram />}
      {selected === 'ungp' && <UngpDiagram />}
    </div>
  );
}
