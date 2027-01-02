'use client';

export function GaugeCard({ label, icon, subtitle, rawCount, total = 50, value, onChange, checked, expected, tol = 0.2, readOnly }) {
  const parsed = parseFloat(String(value ?? '').replace(/,/g, '').replace(/%/g, ''));
  const hasVal = String(value ?? '').trim() !== '';
  const pct = Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
  const isRight = checked && expected !== undefined && Number.isFinite(parsed) && Math.abs(parsed - expected) <= tol;
  const isWrong = checked && expected !== undefined && (!hasVal || !Number.isFinite(parsed) || Math.abs(parsed - expected) > tol);

  const r = 24;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const strokeColor = isRight ? '#10b981' : isWrong ? '#ef4444' : '#699e34';

  return (
    <div
      className="sb-item-card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        borderLeftColor: isRight ? '#10b981' : isWrong ? '#ef4444' : hasVal ? '#699e34' : 'var(--line)',
        background: isRight
          ? 'rgba(16,185,129,0.07)'
          : isWrong
            ? 'rgba(239,68,68,0.06)'
            : hasVal
              ? 'rgba(105,158,52,0.04)'
              : 'var(--card)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {/* Animated Circular Progress Ring */}
        <div style={{ position: 'relative', width: 58, height: 58, flexShrink: 0 }}>
          <svg viewBox="0 0 60 60" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <circle cx="30" cy="30" r={r} fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="6" />
            <circle
              cx="30"
              cy="30"
              r={r}
              fill="none"
              stroke={strokeColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), stroke 0.2s ease' }}
            />
          </svg>
          <span
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 16,
            }}
          >
            {icon}
          </span>
        </div>

        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0d2b45' }}>{label}</div>
          <div className="muted" style={{ fontSize: 12 }}>
            {subtitle || (
              <>
                <b>{rawCount}</b> / {total} favourable
              </>
            )}
          </div>
        </div>
      </div>

      <div className="row" style={{ gap: 6, alignItems: 'center', flexShrink: 0 }}>
        <input
          type="text"
          disabled={readOnly}
          value={value ?? ''}
          placeholder="0.00%"
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: 88,
            textAlign: 'right',
            fontWeight: 700,
            borderColor: isRight ? '#10b981' : isWrong ? '#ef4444' : undefined,
            background: isRight ? 'rgba(16,185,129,0.1)' : isWrong ? 'rgba(239,68,68,0.08)' : undefined,
          }}
        />
        {isRight && <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span>}
        {isWrong && <span style={{ color: '#ef4444', fontWeight: 800 }}>✗</span>}
      </div>
    </div>
  );
}

export function MetricGaugeGrid({ items = [], checked = false, readOnly = false }) {
  return (
    <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', marginTop: 8 }}>
      {items.map((it) => (
        <GaugeCard
          key={it.key}
          label={it.label}
          icon={it.icon || '📊'}
          subtitle={it.subtitle}
          value={it.value}
          expected={it.expected}
          tol={it.tol ?? 0.2}
          checked={checked}
          readOnly={readOnly}
          onChange={it.onChange}
        />
      ))}
    </div>
  );
}

/**
 * Interactive animated Q2 Pulse Confidence dashboard for Q2b.
 * Renders 4 animated SVG ring cards for the stakeholder panels plus
 * live pooled confidence and highest-lowest gap summary cards.
 */
export default function PulseConfidenceWidget({
  state = {},
  onChangeField,
  checked = false,
  readOnly = false,
}) {
  const pooledParsed = parseFloat(String(state.pooledPct ?? '').replace(/,/g, '').replace(/%/g, ''));
  const pooledPct = Number.isFinite(pooledParsed) ? Math.max(0, Math.min(100, pooledParsed)) : 0;
  const pooledHas = String(state.pooledPct ?? '').trim() !== '';
  const pooledRight = checked && Number.isFinite(pooledParsed) && Math.abs(pooledParsed - 57) <= 0.2;
  const pooledWrong = checked && (!pooledHas || !Number.isFinite(pooledParsed) || Math.abs(pooledParsed - 57) > 0.2);

  const gapParsed = parseFloat(String(state.gapPp ?? '').replace(/,/g, '').replace(/%/g, ''));
  const gapHas = String(state.gapPp ?? '').trim() !== '';
  const gapRight = checked && Number.isFinite(gapParsed) && Math.abs(gapParsed - 32) <= 0.2;
  const gapWrong = checked && (!gapHas || !Number.isFinite(gapParsed) || Math.abs(gapParsed - 32) > 0.2);

  return (
    <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
      {/* 4 Animated Panel Gauge Cards */}
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <GaugeCard
          label="Workers"
          icon="👷"
          rawCount={32}
          value={state.workersPct}
          expected={64}
          checked={checked}
          readOnly={readOnly}
          onChange={(v) => onChangeField('workersPct', v)}
        />
        <GaugeCard
          label="Residents"
          icon="🏘️"
          rawCount={21}
          value={state.residentsPct}
          expected={42}
          checked={checked}
          readOnly={readOnly}
          onChange={(v) => onChangeField('residentsPct', v)}
        />
        <GaugeCard
          label="Retailers"
          icon="🏪"
          rawCount={37}
          value={state.retailersPct}
          expected={74}
          checked={checked}
          readOnly={readOnly}
          onChange={(v) => onChangeField('retailersPct', v)}
        />
        <GaugeCard
          label="Public-interest"
          icon="⚖️"
          rawCount={24}
          value={state.publicPct}
          expected={48}
          checked={checked}
          readOnly={readOnly}
          onChange={(v) => onChangeField('publicPct', v)}
        />
      </div>

      {/* Summary Row: Pooled Rate & Gap */}
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <div
          className="sb-item-card"
          style={{
            background: 'linear-gradient(135deg, rgba(13,43,69,0.05), rgba(27,77,46,0.07))',
            borderLeftColor: pooledRight ? '#10b981' : pooledWrong ? '#ef4444' : '#0d2b45',
          }}
        >
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0d2b45' }}>Pooled Q2 Confidence (%)</div>
              <small className="muted">114 / 200 total respondents</small>
            </div>
            <div className="row" style={{ gap: 6, alignItems: 'center' }}>
              <input
                type="text"
                disabled={readOnly}
                value={state.pooledPct ?? ''}
                placeholder="0.00%"
                onChange={(e) => onChangeField('pooledPct', e.target.value)}
                style={{
                  width: 88,
                  textAlign: 'right',
                  fontWeight: 700,
                  borderColor: pooledRight ? '#10b981' : pooledWrong ? '#ef4444' : undefined,
                  background: pooledRight ? 'rgba(16,185,129,0.1)' : pooledWrong ? 'rgba(239,68,68,0.08)' : undefined,
                }}
              />
              {pooledRight && <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span>}
              {pooledWrong && <span style={{ color: '#ef4444', fontWeight: 800 }}>✗</span>}
            </div>
          </div>
          <div className="sb-progress-track">
            <div className="sb-progress-fill" style={{ width: `${pooledPct}%` }} />
          </div>
        </div>

        <div
          className="sb-item-card"
          style={{
            background: 'linear-gradient(135deg, rgba(13,43,69,0.05), rgba(27,77,46,0.07))',
            borderLeftColor: gapRight ? '#10b981' : gapWrong ? '#ef4444' : '#0d2b45',
          }}
        >
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0d2b45' }}>Highest–Lowest Gap (pp)</div>
              <small className="muted">Percentage-point spread across panels</small>
            </div>
            <div className="row" style={{ gap: 6, alignItems: 'center' }}>
              <input
                type="text"
                disabled={readOnly}
                value={state.gapPp ?? ''}
                placeholder="0 pp"
                onChange={(e) => onChangeField('gapPp', e.target.value)}
                style={{
                  width: 88,
                  textAlign: 'right',
                  fontWeight: 700,
                  borderColor: gapRight ? '#10b981' : gapWrong ? '#ef4444' : undefined,
                  background: gapRight ? 'rgba(16,185,129,0.1)' : gapWrong ? 'rgba(239,68,68,0.08)' : undefined,
                }}
              />
              {gapRight && <span style={{ color: '#10b981', fontWeight: 800 }}>✓</span>}
              {gapWrong && <span style={{ color: '#ef4444', fontWeight: 800 }}>✗</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
