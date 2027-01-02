'use client';

import { useMemo } from 'react';

function seededShuffle(items, seedStr) {
  const arr = [...items];
  let h = 2166136261;
  const s = String(seedStr || 'baobab');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = Math.abs(h) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Interactive animated circular sequence builder.
 * Students click stages in order to populate a circular 5-step cycle diagram.
 */
export default function CircularSequence({
  stages,
  expectedOrder,
  value = [],
  onChange,
  checked = false,
  readOnly = false,
  seedKey = 'q1c',
}) {
  const orderedIds = Array.isArray(value) ? value : [];
  const shuffled = useMemo(() => seededShuffle(stages, seedKey), [stages, seedKey]);

  const addStage = (id) => {
    if (readOnly || orderedIds.includes(id) || orderedIds.length >= stages.length) return;
    onChange([...orderedIds, id]);
  };

  const removeAt = (idx) => {
    if (readOnly) return;
    const next = orderedIds.filter((_, i) => i !== idx);
    onChange(next);
  };

  const reset = () => {
    if (readOnly) return;
    onChange([]);
  };

  // Circle geometry (5 nodes around a ring)
  const cx = 210;
  const cy = 155;
  const r = 108;
  const n = stages.length;

  return (
    <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
      {/* Selectable Stage Pool */}
      <div>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <small className="muted">
            Click the stages in order (<b>{orderedIds.length} / {n}</b> placed in circle):
          </small>
          {!readOnly && orderedIds.length > 0 && (
            <button type="button" className="btn light" style={{ padding: '3px 10px', fontSize: 11.5 }} onClick={reset}>
              ↺ Reset Circle
            </button>
          )}
        </div>
        <div className="row" style={{ gap: 7, flexWrap: 'wrap' }}>
          {shuffled.map((s) => {
            const pos = orderedIds.indexOf(s.id);
            const isUsed = pos !== -1;
            return (
              <button
                key={s.id}
                type="button"
                disabled={readOnly || isUsed}
                onClick={() => addStage(s.id)}
                className={`sb-chip ${isUsed ? 'is-active' : ''}`}
                style={{
                  opacity: isUsed ? 0.52 : 1,
                  transition: 'transform 0.18s ease, opacity 0.2s ease',
                }}
              >
                {isUsed ? `#${pos + 1} · ` : '+ '}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Circular Cycle Diagram */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 440,
          margin: '4px auto 0',
          aspectRatio: '420 / 310',
          borderRadius: 16,
          background: 'radial-gradient(circle at center, rgba(105,158,52,0.10) 0%, rgba(13,43,69,0.05) 65%, transparent 100%)',
          border: '1px solid var(--line)',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 420 310" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <marker id="circ-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#699e34" />
            </marker>
          </defs>

          {/* Outer animated dashed orbit */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(27,77,46,0.25)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />

          {/* Center label */}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize="11" fontWeight="800" fill="#0d2b45">
            PLANNING
          </text>
          <text x={cx} y={cy + 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1b4d2e">
            CYCLE
          </text>

          {/* Curved clockwise arrows between consecutive nodes */}
          {stages.map((_, i) => {
            const a1 = (-Math.PI / 2) + (i * 2 * Math.PI) / n + 0.28;
            const a2 = (-Math.PI / 2) + ((i + 1) * 2 * Math.PI) / n - 0.28;
            const x1 = cx + r * Math.cos(a1);
            const y1 = cy + r * Math.sin(a1);
            const x2 = cx + r * Math.cos(a2);
            const y2 = cy + r * Math.sin(a2);
            const filled = orderedIds[i] && orderedIds[(i + 1) % n];
            return (
              <path
                key={i}
                d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                fill="none"
                stroke={filled ? '#699e34' : 'rgba(148,163,184,0.45)'}
                strokeWidth={filled ? 2.6 : 1.6}
                markerEnd="url(#circ-arrow)"
              />
            );
          })}
        </svg>

        {/* Interactive Node Pills positioned in a circle */}
        {stages.map((_, i) => {
          const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
          const leftPct = ((cx + r * Math.cos(angle)) / 420) * 100;
          const topPct = ((cy + r * Math.sin(angle)) / 310) * 100;
          const assignedId = orderedIds[i];
          const stageObj = stages.find((s) => s.id === assignedId);
          const isRight = checked && assignedId && expectedOrder?.[i] === assignedId;
          const isWrong = checked && (!assignedId || expectedOrder?.[i] !== assignedId);

          return (
            <button
              key={i}
              type="button"
              disabled={readOnly || !assignedId}
              onClick={() => assignedId && removeAt(i)}
              title={assignedId && !readOnly ? 'Click to remove from this position' : `Step ${i + 1}`}
              className={assignedId ? 'sb-pop-in' : ''}
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate(-50%, -50%)',
                minWidth: 96,
                maxWidth: 126,
                padding: assignedId ? '6px 9px' : '6px 10px',
                borderRadius: 999,
                border: isRight
                  ? '2px solid #10b981'
                  : isWrong
                    ? '2px solid #ef4444'
                    : assignedId
                      ? '2px solid #84cc16'
                      : '1.5px dashed #94a3b8',
                background: isRight
                  ? '#1b4d2e'
                  : isWrong
                    ? '#991b1b'
                    : assignedId
                      ? '#0d2b45'
                      : 'rgba(255,255,255,0.92)',
                color: assignedId || isWrong ? '#fff' : '#64748b',
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.2,
                textAlign: 'center',
                cursor: assignedId && !readOnly ? 'pointer' : 'default',
                boxShadow: assignedId ? '0 6px 14px rgba(13,43,69,0.22)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              {assignedId ? (
                <span>
                  {isRight ? '✓ ' : isWrong ? '✗ ' : ''}
                  {i + 1}. {stageObj?.short || stageObj?.label}
                </span>
              ) : (
                <span>Step {i + 1}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
