'use client';

import { G3_BUDGET_ITEMS } from '../lib/advocacyGameData';

export default function AdvocacyReportCharts({ st, evalRes }) {
  const games = evalRes?.games || [];
  const w = 440;
  const h = 180;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  // 1. Line Graph across 21 Games
  const linePts = games.map((g, i) => {
    const pct = g.max > 0 ? Math.round((g.score / g.max) * 100) : 0;
    const x = padL + (games.length > 1 ? (i / (games.length - 1)) * innerW : innerW / 2);
    const y = padT + innerH - (pct / 100) * innerH;
    return { x, y, pct, label: g.id };
  });
  const polylinePoints = linePts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPoints = linePts.length
    ? `${linePts[0].x.toFixed(1)},${padT + innerH} ${polylinePoints} ${linePts[linePts.length - 1].x.toFixed(1)},${padT + innerH}`
    : '';

  // 2. Pie Chart: GH₵600k Stewardship Ledger
  const sel = st?.g3?.selectedBudget || [];
  const reqCost = G3_BUDGET_ITEMS.filter((b) => b.required && sel.includes(b.id)).reduce((a, b) => a + b.cost, 0);
  const prevCost = G3_BUDGET_ITEMS.filter((b) => !b.required && !b.warning && sel.includes(b.id)).reduce((a, b) => a + b.cost, 0);
  const sponCost = G3_BUDGET_ITEMS.filter((b) => b.warning && sel.includes(b.id)).reduce((a, b) => a + b.cost, 0);
  const unalloc = Math.max(0, 600000 - (reqCost + prevCost + sponCost));
  const pieData = [
    { label: 'Required Baseline', val: reqCost, color: '#10b981' },
    { label: 'Preventive Work', val: prevCost, color: '#7c3aed' },
    { label: 'Event Sponsorship', val: sponCost, color: '#ef4444' },
    { label: 'Unallocated', val: unalloc, color: '#94a3b8' },
  ];
  const pieTotal = pieData.reduce((a, d) => a + d.val, 0) || 600000;
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  let off = 0;
  const pieSlices = pieData.map((d) => {
    const dash = (d.val / pieTotal) * circ;
    const s = { ...d, dash, offset: -off };
    off += dash;
    return s;
  });

  // 3. Grouped Bar Chart: Q2 vs Q3 Confidence Pulse
  const pulsePanels = [
    { name: 'Workers', q2: 64, q3: 70 },
    { name: 'Residents', q2: 42, q3: 60 },
    { name: 'Retailers', q2: 74, q3: 76 },
    { name: 'Public', q2: 48, q3: 62 },
  ];

  // 4. Operational & Sustainability Bar Chart
  const opsBars = [
    { name: 'Batch Rec.', val: Number(st?.g15?.pctRecovered || 0), bench: 75, color: '#2563eb' },
    { name: 'Accounted', val: Number(st?.g15?.pctBatchAccounted || 0), bench: 90.8, color: '#7c3aed' },
    { name: 'Pkg Recov.', val: Number(st?.g16?.recoveryLater || 0), bench: 60, color: '#10b981' },
    { name: 'Griev. Rem.', val: Number(st?.g17?.verifiedRemedyRate || 0), bench: 75, color: '#f59e0b' },
  ];

  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', marginBottom: 18 }}>
      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📈 Line Graph: 21-Game Mastery (%)</b>
          <span className="tag" style={{ marginRight: 0 }}>G1 → G21</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="advAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 50, 100].map((v) => {
            const y = padT + innerH - (v / 100) * innerH;
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{v}%</text>
              </g>
            );
          })}
          {areaPoints && <polygon points={areaPoints} fill="url(#advAreaGrad)" />}
          {polylinePoints && <polyline fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeLinejoin="round" points={polylinePoints} />}
          {linePts.map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="3.2" fill="#10b981" stroke="#fff" strokeWidth="1" />
              {(p.label === 1 || p.label % 5 === 0 || p.label === 21) && (
                <text x={p.x} y={h - 8} textAnchor="middle" fontSize="9.5" fill="#64748b">G{p.label}</text>
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>🥧 Pie Chart: GH₵600k Stewardship Ledger</b>
          <span className="tag good" style={{ marginRight: 0 }}>Game 3</span>
        </div>
        <div className="row" style={{ alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <svg viewBox="0 0 150 150" style={{ width: 140, height: 140, flex: '0 0 auto' }}>
            <g transform="translate(75,75) rotate(-90)">
              {pieSlices.map((s) => (
                <circle
                  key={s.label}
                  r={radius}
                  cx="0"
                  cy="0"
                  fill="transparent"
                  stroke={s.color}
                  strokeWidth="22"
                  strokeDasharray={`${s.dash} ${circ}`}
                  strokeDashoffset={s.offset}
                />
              ))}
            </g>
            <text x="75" y="71" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0f172a">GH₵600k</text>
            <text x="75" y="86" textAnchor="middle" fontSize="9.5" fill="#64748b">Allocated</text>
          </svg>
          <div style={{ flex: 1, minWidth: 150, display: 'grid', gap: 5, fontSize: 12 }}>
            {pieSlices.map((s) => (
              <div key={s.label} className="row" style={{ justifyContent: 'space-between' }}>
                <span><b style={{ color: s.color }}>●</b> {s.label}</span>
                <b>GH₵{(s.val / 1000).toFixed(0)}k</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📊 Bar Chart: Stakeholder Confidence (Q2 → Q3)</b>
          <span className="tag" style={{ marginRight: 0 }}>Games 2 &amp; 21</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          {[0, 50, 100].map((v) => {
            const y = padT + innerH - (v / 100) * innerH;
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{v}%</text>
              </g>
            );
          })}
          {pulsePanels.map((p, i) => {
            const slotW = innerW / pulsePanels.length;
            const cx = padL + i * slotW + slotW / 2;
            const h2 = (p.q2 / 100) * innerH;
            const h3 = (p.q3 / 100) * innerH;
            return (
              <g key={p.name}>
                <rect x={cx - 18} y={padT + innerH - h2} width="16" height={h2} rx="4" fill="#64748b" />
                <rect x={cx + 2} y={padT + innerH - h3} width="16" height={h3} rx="4" fill="#10b981" />
                <text x={cx} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">{p.name}</text>
              </g>
            );
          })}
        </svg>
        <div className="row" style={{ gap: 14, fontSize: 11.5, marginTop: 2 }}>
          <span><b style={{ color: '#64748b' }}>■</b> Q2 Baseline (57%)</span>
          <span><b style={{ color: '#10b981' }}>■</b> Q3 Pulse (67%)</span>
        </div>
      </div>

      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📊 Bar Chart: Safety, Recovery &amp; Remedy (%)</b>
          <span className="tag gold" style={{ marginRight: 0 }}>Games 15–17</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          {[0, 50, 100].map((v) => {
            const y = padT + innerH - (v / 100) * innerH;
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{v}%</text>
              </g>
            );
          })}
          {opsBars.map((b, i) => {
            const slotW = innerW / opsBars.length;
            const cx = padL + i * slotW + slotW / 2;
            const bh = (Math.min(100, Math.max(0, b.val)) / 100) * innerH;
            const rh = (b.bench / 100) * innerH;
            return (
              <g key={b.name}>
                <rect x={cx - 18} y={padT + innerH - bh} width="16" height={bh} rx="4" fill={b.color} />
                <rect x={cx + 2} y={padT + innerH - rh} width="16" height={rh} rx="4" fill="#cbd5e1" />
                <text x={cx} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">{b.name}</text>
              </g>
            );
          })}
        </svg>
        <div className="row" style={{ gap: 14, fontSize: 11.5, marginTop: 2 }}>
          <span><b style={{ color: '#2563eb' }}>■</b> Your Calculation</span>
          <span><b style={{ color: '#94a3b8' }}>■</b> Case Benchmark</span>
        </div>
      </div>
    </div>
  );
}
