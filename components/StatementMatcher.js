'use client';

import { useMemo, useState } from 'react';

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
 * Interactive Stakeholder Meeting Statement-to-Theory Matcher.
 * Keeps statements A-E in exact sequential order while presenting a single
 * shuffled bank of theory tokens that snap onto each quote card with animations.
 */
export default function StatementMatcher({
  statements = [],
  theories = [],
  value = {},
  onAssign,
  checked = false,
  readOnly = false,
  seedKey = 'q2a',
}) {
  const shuffledTheories = useMemo(() => seededShuffle(theories, seedKey), [theories, seedKey]);
  const [activeId, setActiveId] = useState(() => statements[0]?.id || null);
  const [dragTheory, setDragTheory] = useState(null);

  const selectedCount = statements.filter((s) => Boolean(value?.[s.id])).length;

  const handleAssign = (statementId, theory) => {
    if (readOnly || !statementId) return;
    onAssign(statementId, theory);
    // Auto-advance focus to the next unanswered statement for smooth flow
    if (theory) {
      const nextUnanswered = statements.find((s) => s.id !== statementId && !value?.[s.id]);
      if (nextUnanswered) setActiveId(nextUnanswered.id);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
      {/* Theory Token Dock */}
      <div
        style={{
          padding: '12px 14px',
          borderRadius: 12,
          background: 'linear-gradient(135deg, rgba(13,43,69,0.06), rgba(27,77,46,0.08))',
          border: '1px solid rgba(13,43,69,0.16)',
        }}
      >
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#0d2b45', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            🎯 Theory Bank — Click or drag onto a statement ({selectedCount}/{statements.length} matched)
          </span>
        </div>
        <div className="row" style={{ gap: 7, flexWrap: 'wrap' }}>
          {shuffledTheories.map((t) => {
            const usedCount = Object.values(value || {}).filter((v) => v === t).length;
            return (
              <button
                key={t}
                type="button"
                disabled={readOnly}
                draggable={!readOnly}
                onDragStart={() => setDragTheory(t)}
                onDragEnd={() => setDragTheory(null)}
                onClick={() => {
                  const target = activeId || statements.find((s) => !value?.[s.id])?.id || statements[0]?.id;
                  if (target) handleAssign(target, t);
                }}
                className={`sb-chip ${usedCount > 0 ? 'is-active' : ''}`}
                style={{
                  cursor: readOnly ? 'default' : 'grab',
                  fontSize: 12,
                  padding: '6px 12px',
                }}
              >
                {t}
                {usedCount > 0 && (
                  <span style={{ marginLeft: 6, fontSize: 10, opacity: 0.85 }}>({usedCount})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sequential Stakeholder Quote Cards (A -> E) */}
      <div style={{ display: 'grid', gap: 9 }}>
        {statements.map((s, idx) => {
          const assigned = value?.[s.id] || '';
          const isFocused = !readOnly && activeId === s.id;
          const isRight = checked && assigned && assigned === s.expected;
          const isWrong = checked && (!assigned || assigned !== s.expected);
          const letter = String.fromCharCode(65 + idx);
          const cleanQuote = String(s.text || '').replace(/^[A-Z]\.\s*/, '');

          return (
            <div
              key={s.id}
              onClick={() => !readOnly && setActiveId(s.id)}
              onDragOver={(e) => {
                if (!readOnly) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (!readOnly && dragTheory) {
                  handleAssign(s.id, dragTheory);
                  setDragTheory(null);
                }
              }}
              className="sb-item-card"
              style={{
                animationDelay: `${idx * 50}ms`,
                cursor: readOnly ? 'default' : 'pointer',
                borderColor: isRight
                  ? '#10b981'
                  : isWrong
                    ? '#ef4444'
                    : isFocused
                      ? '#0d2b45'
                      : 'var(--line)',
                borderLeftWidth: 4,
                borderLeftColor: isRight
                  ? '#10b981'
                  : isWrong
                    ? '#ef4444'
                    : isFocused
                      ? '#0d2b45'
                      : assigned
                        ? '#699e34'
                        : 'var(--line)',
                background: isFocused
                  ? 'rgba(13, 43, 69, 0.04)'
                  : assigned
                    ? 'rgba(105, 158, 52, 0.04)'
                    : 'var(--card)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 260px', minWidth: 0 }}>
                <span
                  style={{
                    flex: '0 0 auto',
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: isFocused ? '#0d2b45' : assigned ? '#1b4d2e' : '#e2e8f0',
                    color: isFocused || assigned ? '#fff' : '#0d2b45',
                    fontSize: 12,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {letter}
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4 }}>{cleanQuote}</span>
              </div>

              <div style={{ flex: '0 0 auto' }}>
                {assigned ? (
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!readOnly) handleAssign(s.id, '');
                    }}
                    title={readOnly ? assigned : 'Click to clear'}
                    className="sb-pop-in"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: isRight
                        ? '1.5px solid #10b981'
                        : isWrong
                          ? '1.5px solid #ef4444'
                          : '1.5px solid #1b4d2e',
                      background: isRight
                        ? '#1b4d2e'
                        : isWrong
                          ? '#991b1b'
                          : '#0d2b45',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: readOnly ? 'default' : 'pointer',
                    }}
                  >
                    {isRight ? '✓ ' : isWrong ? '✗ ' : ''}
                    {assigned}
                    {!readOnly && <span style={{ marginLeft: 7, opacity: 0.75 }}>×</span>}
                  </button>
                ) : (
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '5px 12px',
                      borderRadius: 999,
                      border: isFocused ? '1.5px dashed #0d2b45' : '1.5px dashed #cbd5e1',
                      color: isFocused ? '#0d2b45' : '#94a3b8',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {isFocused ? 'Select a theory above…' : 'Drop / click to match'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
