'use client';

import { useState } from 'react';

const MODELS = [
  { id: 'csp', short: 'CSP Model', title: 'Corporate Social Performance (CSP) Model' },
  { id: 'stakeholder', short: 'Stakeholder Model', title: 'Stakeholder Salience & Analysis Model (P–L–U)' },
  { id: 'csr', short: 'CSR & RDAP', title: 'Carroll’s CSR Pyramid & RDAP Continuum' },
  { id: 'fouris', short: '4Is & Policy Cycle', title: '4Is Nonmarket Lens & Public Policy Cycle' },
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
        {/* Connecting flow arrows */}
        <line x1="175" y1="95" x2="205" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />
        <line x1="365" y1="95" x2="395" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />
        <line x1="555" y1="95" x2="585" y2="95" stroke="#699e34" strokeWidth="3" markerEnd="url(#csp-arrow)" />

        {/* Feedback loop */}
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
              <rect
                x={b.x}
                y="45"
                width={i === 3 ? 120 : 160}
                height="98"
                rx="14"
                fill={on ? '#0d2b45' : '#f8fafc'}
                stroke={on ? '#84cc16' : '#cbd5e1'}
                strokeWidth={on ? 2.5 : 1.5}
              />
              <circle cx={b.x + (i === 3 ? 60 : 80)} cy="70" r="13" fill={on ? '#699e34' : '#e2e8f0'} />
              <text x={b.x + (i === 3 ? 60 : 80)} y="74" textAnchor="middle" fontSize="11" fontWeight="800" fill={on ? '#fff' : '#0d2b45'}>
                {i + 1}
              </text>
              <text x={b.x + (i === 3 ? 60 : 80)} y="103" textAnchor="middle" fontSize="13" fontWeight="800" fill={on ? '#fff' : '#0f172a'}>
                {b.label}
              </text>
              <text x={b.x + (i === 3 ? 60 : 80)} y="122" textAnchor="middle" fontSize="10.5" fill={on ? '#cbd5e1' : '#64748b'}>
                {b.sub}
              </text>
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
        <button type="button" className={`sb-chip ${p ? 'is-active' : ''}`} onClick={() => setP((v) => !v)}>
          {p ? '✓ ' : ''}Power (P)
        </button>
        <button type="button" className={`sb-chip ${l ? 'is-active' : ''}`} onClick={() => setL((v) => !v)}>
          {l ? '✓ ' : ''}Legitimacy (L)
        </button>
        <button type="button" className={`sb-chip ${u ? 'is-active' : ''}`} onClick={() => setU((v) => !v)}>
          {u ? '✓ ' : ''}Urgency (U)
        </button>
      </div>

      <svg viewBox="0 0 520 245" style={{ width: '100%', maxWidth: 480, height: 'auto', display: 'block', margin: '0 auto' }}>
        {/* Power circle */}
        <circle cx="205" cy="95" r="76" fill={p ? 'rgba(13,43,69,0.22)' : 'rgba(148,163,184,0.08)'} stroke={p ? '#0d2b45' : '#cbd5e1'} strokeWidth="2.5" onClick={() => setP((v) => !v)} style={{ cursor: 'pointer' }} />
        {/* Legitimacy circle */}
        <circle cx="315" cy="95" r="76" fill={l ? 'rgba(27,77,46,0.22)' : 'rgba(148,163,184,0.08)'} stroke={l ? '#1b4d2e' : '#cbd5e1'} strokeWidth="2.5" onClick={() => setL((v) => !v)} style={{ cursor: 'pointer' }} />
        {/* Urgency circle */}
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

function CsrAndRdapDiagram() {
  const [layer, setLayer] = useState('legal');
  const layers = {
    philanthropic: { title: 'Philanthropic Responsibility (Desired)', desc: 'Voluntary goodwill & community investment. Must NEVER substitute for unresolved safety, environmental, or legal obligations.' },
    ethical: { title: 'Ethical Responsibility (Expected)', desc: 'Fairness, transparency, rights respect, and avoiding harm even when not codified in statute.' },
    legal: { title: 'Legal Responsibility (Required)', desc: 'Mandatory compliance with FDA, EPA (Act 1124), GRA, DPC (Act 843), GSA, and Companies Act (Act 992) before operations proceed.' },
    economic: { title: 'Economic Responsibility (Foundational)', desc: 'Viable, sustainable value creation for investors, workers, and suppliers within ethical and legal boundaries.' },
  };
  const info = layers[layer];

  return (
    <div>
      <div style={{ display: 'grid', gap: 6, maxWidth: 460, margin: '0 auto' }}>
        {[
          { id: 'philanthropic', w: '56%', label: '4. Philanthropic', bg: '#699e34' },
          { id: 'ethical', w: '72%', label: '3. Ethical', bg: '#1b4d2e' },
          { id: 'legal', w: '86%', label: '2. Legal & Regulatory', bg: '#133a5c' },
          { id: 'economic', w: '100%', label: '1. Economic Foundation', bg: '#0d2b45' },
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
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <div>
          <span className="tag" style={{ marginBottom: 4 }}>Interactive Conceptual Model</span>
          <h4 style={{ margin: 0 }}>{meta.title}</h4>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`sb-chip ${selected === m.id ? 'is-active' : ''}`}
              style={{ fontSize: 11.5, padding: '4px 10px' }}
              onClick={() => setSelected(m.id)}
            >
              {m.short}
            </button>
          ))}
        </div>
      </div>

      {selected === 'csp' && <CspModelDiagram />}
      {selected === 'stakeholder' && <StakeholderSalienceDiagram />}
      {selected === 'csr' && <CsrAndRdapDiagram />}
      {selected === 'fouris' && <FourIsDiagram />}
      {selected === 'ungp' && <UngpDiagram />}
    </div>
  );
}
