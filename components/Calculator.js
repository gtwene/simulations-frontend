'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

function evaluateExpression(expr, lastAns = 0) {
  const raw = String(expr || '').trim();
  if (!raw) return null;

  // Replace display operators & functions with safe JS Math equivalents
  let normalized = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/Ans/g, `(${Number.isFinite(lastAns) ? lastAns : 0})`)
    .replace(/π/g, '(Math.PI)')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/√(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)')
    .replace(/ln\(/g, 'Math.log(')
    .replace(/exp\(/g, 'Math.exp(')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .replace(/\^/g, '**');

  // Strip allowed Math.* tokens and verify only safe math characters remain
  const stripped = normalized
    .replace(/Math\.(PI|sqrt|log|exp)/g, '');
  if (/[^0-9+\-*/().eE\s]/.test(stripped)) {
    throw new Error('Invalid expression');
  }

  // eslint-disable-next-line no-new-func
  const fn = new Function(`"use strict"; return (${normalized});`);
  const val = fn();
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error('Math error');
  }
  return Number(val.toPrecision(12));
}

export default function Calculator({ open, onClose }) {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');
  const [lastAns, setLastAns] = useState(0);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);

  const [pos, setPos] = useState({ x: 24, y: 80 });
  const dragRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setPos({
      x: Math.max(12, window.innerWidth - 340),
      y: Math.max(12, Math.min(110, window.innerHeight - 480)),
    });
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const maxX = Math.max(0, window.innerWidth - 316);
      const maxY = Math.max(0, window.innerHeight - 100);
      setPos({
        x: Math.min(maxX, Math.max(0, d.origX + (e.clientX - d.startX))),
        y: Math.min(maxY, Math.max(0, d.origY + (e.clientY - d.startY))),
      });
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const append = (token) => {
    setError('');
    setExpr((prev) => prev + token);
  };

  const clearAll = () => {
    setExpr('');
    setResult('0');
    setError('');
  };

  const backspace = () => {
    setError('');
    setExpr((prev) => {
      if (prev.endsWith('Ans')) return prev.slice(0, -3);
      if (prev.endsWith('exp(')) return prev.slice(0, -4);
      if (prev.endsWith('ln(')) return prev.slice(0, -3);
      if (prev.endsWith('√(')) return prev.slice(0, -2);
      return prev.slice(0, -1);
    });
  };

  const calculate = () => {
    if (!expr.trim()) return;
    try {
      const val = evaluateExpression(expr, lastAns);
      if (val === null) return;
      const formatted = String(val);
      setResult(formatted);
      setLastAns(val);
      setError('');
      setHistory((prev) => [{ expr, result: formatted }, ...prev].slice(0, 4));
      setExpr(formatted);
    } catch {
      setError('Invalid expression');
    }
  };

  const applyUnary = (fn) => {
    setError('');
    try {
      const target = expr.trim() ? evaluateExpression(expr, lastAns) : Number(result) || 0;
      const next = fn(target);
      if (!Number.isFinite(next)) throw new Error('Math error');
      const formatted = String(Number(next.toPrecision(12)));
      setResult(formatted);
      setLastAns(next);
      setExpr(formatted);
    } catch {
      setError('Math error');
    }
  };

  const copyResult = async () => {
    const val = error ? '' : result || expr || '0';
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'Escape') {
        onClose?.();
        return;
      }
      if (/^[0-9.()]$/.test(e.key)) {
        e.preventDefault();
        append(e.key);
      } else if (e.key === '+') {
        e.preventDefault();
        append('+');
      } else if (e.key === '-') {
        e.preventDefault();
        append('−');
      } else if (e.key === '*') {
        e.preventDefault();
        append('×');
      } else if (e.key === '/') {
        e.preventDefault();
        append('÷');
      } else if (e.key === '%') {
        e.preventDefault();
        append('%');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open || typeof document === 'undefined') return null;

  const buttons = [
    { label: 'C', kind: 'fn', onClick: clearAll },
    { label: '(', kind: 'fn', onClick: () => append('(') },
    { label: ')', kind: 'fn', onClick: () => append(')') },
    { label: '⌫', kind: 'fn', onClick: backspace },

    { label: '√', kind: 'fn', onClick: () => append('√(') },
    { label: 'x²', kind: 'fn', onClick: () => applyUnary((x) => x * x) },
    { label: 'ln', kind: 'fn', onClick: () => append('ln(') },
    { label: '÷', kind: 'op', onClick: () => append('÷') },

    { label: '7', kind: 'num', onClick: () => append('7') },
    { label: '8', kind: 'num', onClick: () => append('8') },
    { label: '9', kind: 'num', onClick: () => append('9') },
    { label: '×', kind: 'op', onClick: () => append('×') },

    { label: '4', kind: 'num', onClick: () => append('4') },
    { label: '5', kind: 'num', onClick: () => append('5') },
    { label: '6', kind: 'num', onClick: () => append('6') },
    { label: '−', kind: 'op', onClick: () => append('−') },

    { label: '1', kind: 'num', onClick: () => append('1') },
    { label: '2', kind: 'num', onClick: () => append('2') },
    { label: '3', kind: 'num', onClick: () => append('3') },
    { label: '+', kind: 'op', onClick: () => append('+') },

    { label: '±', kind: 'fn', onClick: () => applyUnary((x) => -x) },
    { label: '0', kind: 'num', onClick: () => append('0') },
    { label: '.', kind: 'num', onClick: () => append('.') },
    { label: '=', kind: 'eq', onClick: calculate },

    { label: '%', kind: 'fn', onClick: () => append('%') },
    { label: 'eˣ', kind: 'fn', onClick: () => append('exp(') },
    { label: 'Ans', kind: 'fn', onClick: () => append('Ans') },
    { label: copied ? 'Copied!' : 'Copy', kind: 'fn', onClick: copyResult },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-label="Calculator"
      style={{
        position: 'fixed',
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: 304,
        zIndex: 1300,
        background: 'var(--surface, #ffffff)',
        color: 'var(--ink)',
        border: '1px solid var(--line)',
        borderRadius: 16,
        boxShadow: '0 18px 48px rgba(15, 23, 42, 0.28)',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Draggable header */}
      <div
        onPointerDown={(e) => {
          if (e.target.closest('button')) return;
          dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 12px',
          background: 'var(--surface-muted, #f1f5f9)',
          borderBottom: '1px solid var(--line)',
          cursor: 'grab',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700 }}>
          <span aria-hidden="true">🧮</span>
          <span>Calculator</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          style={{
            border: '1px solid var(--line)',
            background: 'var(--surface, #ffffff)',
            color: 'var(--ink)',
            borderRadius: 8,
            width: 24,
            height: 24,
            cursor: 'pointer',
            fontSize: 12,
            lineHeight: 1,
          }}
        >
          ✕
        </button>
      </div>

      {/* Display */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--line)', background: 'var(--bg)' }}>
        {history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 6, maxHeight: 42, overflowY: 'auto' }}>
            {history.slice(0, 2).map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setExpr(h.result)}
                style={{
                  textAlign: 'right',
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: 'var(--muted)',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                }}
                title="Click to reuse result"
              >
                {h.expr} = {h.result}
              </button>
            ))}
          </div>
        )}
        <div
          style={{
            minHeight: 20,
            textAlign: 'right',
            fontFamily: 'monospace',
            fontSize: 13,
            color: 'var(--muted)',
            wordBreak: 'break-all',
          }}
        >
          {expr || '0'}
        </div>
        <div
          style={{
            textAlign: 'right',
            fontFamily: 'monospace',
            fontSize: 22,
            fontWeight: 800,
            color: error ? 'var(--bad)' : 'var(--ink)',
            marginTop: 2,
            wordBreak: 'break-all',
          }}
        >
          {error || result}
        </div>
      </div>

      {/* Keypad */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, padding: 10 }}>
        {buttons.map((b) => {
          const isEq = b.kind === 'eq';
          const isOp = b.kind === 'op';
          const isFn = b.kind === 'fn';
          return (
            <button
              key={b.label}
              type="button"
              onClick={b.onClick}
              style={{
                padding: '9px 4px',
                borderRadius: 10,
                border: '1px solid var(--line)',
                fontWeight: isEq || isOp ? 800 : 600,
                fontSize: 13.5,
                cursor: 'pointer',
                background: isEq
                  ? 'var(--accent)'
                  : isOp
                  ? 'rgba(37, 99, 235, 0.14)'
                  : isFn
                  ? 'var(--surface-muted, #f1f5f9)'
                  : 'var(--surface, #ffffff)',
                color: isEq ? '#fff' : isOp ? 'var(--accent)' : 'var(--ink)',
              }}
            >
              {b.label}
            </button>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
