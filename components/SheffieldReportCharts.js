'use client';

import { G3_BENCHMARKS, G7_DEFAULT_BUDGET, calcCurrencyShock } from '../lib/sheffieldGameData';

const BUDGET_SERIES = [
  { key: 'product', label: 'Product & Compliance', color: '#7c3aed' },
  { key: 'pricing', label: 'Pricing Research', color: '#2563eb' },
  { key: 'distribution', label: 'Distribution & Trade', color: '#10b981' },
  { key: 'comms', label: 'Marketing Comms', color: '#f59e0b' },
  { key: 'reserve', label: 'Compliance Reserve', color: '#64748b' },
];

export default function SheffieldReportCharts({ st, evalRes }) {
  const games = evalRes?.games || [];
  const budget = st?.g7?.budget || G7_DEFAULT_BUDGET;
  const ratings = st?.g3?.ratings || {};
  const sellingPrice = Number(st?.g9?.sellingPrice ?? 15);
  const currentFx = Number(st?.g9?.fxIncreasePct ?? 15);

  // 1. Line Graph: 9-Stage Mastery Trajectory
  const w = 440;
  const h = 185;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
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

  // 2. Pie / Donut Chart: GH₵5M Budget Mix
  const totalB = BUDGET_SERIES.reduce((acc, s) => acc + Number(budget[s.key] || 0), 0) || 100;
  const radius = 58;
  const circ = 2 * Math.PI * radius;
  let offsetAcc = 0;
  const pieSlices = BUDGET_SERIES.map((s) => {
    const val = Number(budget[s.key] || 0);
    const frac = val / totalB;
    const dash = frac * circ;
    const slice = { ...s, val, dash, offset: -offsetAcc };
    offsetAcc += dash;
    return slice;
  });

  // 3. Currency Shock Sensitivity Curve (0% -> 50% FX)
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

  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', marginBottom: 18 }}>
      {/* CHART 1: LINE GRAPH — 9-STAGE MASTERY */}
      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📈 Line Graph: 9-Stage Mastery (%)</b>
          <span className="tag" style={{ marginRight: 0 }}>G1 → G9</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="sbAreaGrad" x1="0" y1="0" x2="0" y2="1">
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
          {areaPoints && <polygon points={areaPoints} fill="url(#sbAreaGrad)" />}
          {polylinePoints && <polyline fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={polylinePoints} />}
          {linePts.map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="4.5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
              <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">{p.pct}%</text>
              <text x={p.x} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">{p.label}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* CHART 2: PIE / DONUT CHART — GH₵5M BUDGET */}
      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>🥧 Pie Chart: GH₵5M Budget Mix</b>
          <span className="tag good" style={{ marginRight: 0 }}>Game 7</span>
        </div>
        <div className="row" style={{ alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <svg viewBox="0 0 150 150" style={{ width: 145, height: 145, flex: '0 0 auto' }}>
            <g transform="translate(75,75) rotate(-90)">
              {pieSlices.map((s) => (
                <circle
                  key={s.key}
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
            <text x="75" y="71" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">GH₵5.0M</text>
            <text x="75" y="86" textAnchor="middle" fontSize="9.5" fill="#64748b">{totalB}% Alloc</text>
          </svg>
          <div style={{ flex: 1, minWidth: 150, display: 'grid', gap: 5, fontSize: 12 }}>
            {pieSlices.map((s) => (
              <div key={s.key} className="row" style={{ justifyContent: 'space-between' }}>
                <span><b style={{ color: s.color }}>●</b> {s.label}</span>
                <b>{s.val}%</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CHART 3: GROUPED BAR CHART — PORTER'S FIVE FORCES */}
      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📊 Bar Chart: Five Forces vs. Benchmark</b>
          <span className="tag" style={{ marginRight: 0 }}>Game 3</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          {[1, 2, 3, 4, 5].map((v) => {
            const y = padT + innerH - (v / 5) * innerH;
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{v}</text>
              </g>
            );
          })}
          {G3_BENCHMARKS.map((b, i) => {
            const slotW = innerW / G3_BENCHMARKS.length;
            const cx = padL + i * slotW + slotW / 2;
            const userVal = Number(ratings[b.key] ?? 3);
            const uH = (userVal / 5) * innerH;
            const bH = (b.benchmark / 5) * innerH;
            const shortName = ['Entrants', 'Suppliers', 'Buyers', 'Substitutes', 'Rivalry'][i];
            return (
              <g key={b.key}>
                <rect x={cx - 17} y={padT + innerH - uH} width="15" height={uH} rx="4" fill="#7c3aed" />
                <rect x={cx + 2} y={padT + innerH - bH} width="15" height={bH} rx="4" fill="#10b981" />
                <text x={cx} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">{shortName}</text>
              </g>
            );
          })}
        </svg>
        <div className="row" style={{ gap: 14, fontSize: 11.5, marginTop: 2 }}>
          <span><b style={{ color: '#7c3aed' }}>■</b> Your Rating</span>
          <span><b style={{ color: '#10b981' }}>■</b> Case Benchmark</span>
        </div>
      </div>

      {/* CHART 4: LINE GRAPH — CURRENCY SHOCK SENSITIVITY */}
      <div className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <b style={{ fontSize: 13.5 }}>📉 Line Graph: FX Shock Unit Margin</b>
          <span className="tag gold" style={{ marginRight: 0 }}>Price GH₵{sellingPrice.toFixed(2)}</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <line x1={padL} y1={baselineY} x2={w - padR} y2={baselineY} stroke="#10b981" strokeDasharray="4 3" />
          <text x={w - padR} y={baselineY - 5} textAnchor="end" fontSize="9.5" fill="#10b981">GH₵5.00 Base</text>
          <polyline fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={shockPolyline} />
          {shockPts.map((p) => (
            <g key={p.fx}>
              <circle
                cx={p.x}
                cy={p.y}
                r={p.fx === currentFx ? 6 : 4}
                fill={p.contrib >= 5 ? '#10b981' : '#ef4444'}
                stroke="#fff"
                strokeWidth="1.5"
              />
              <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                ₵{p.contrib.toFixed(1)}
              </text>
              <text x={p.x} y={h - 8} textAnchor="middle" fontSize="10" fill="#64748b">+{p.fx}%</text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
