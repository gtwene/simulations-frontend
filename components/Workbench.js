'use client';

import { useEffect, useRef, useState } from 'react';
import HandwritingCanvas from './HandwritingCanvas';
import Calculator from './Calculator';
import './workbench.css';

function CaseTable({ data }) {
  if (!data?.headers) return null;
  return (
    <div className="scroll" style={{ margin: '8px 0' }}>
      <table>
        <thead>
          <tr>{data.headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {data.rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CaseTimeline({ data }) {
  if (!data?.buyers?.length) return null;
  const T = data.totalMonths || 12;
  return (
    <div className="scroll" style={{ margin: '8px 0' }}>
      <table style={{ minWidth: 520, textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Buyer</th>
            {[...Array(T)].map((_, i) => (
              <th key={i} style={{ textAlign: 'center', padding: '6px 4px' }}>M{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.buyers.map((b) => {
            const active = new Set(b.activeMonths || []);
            return (
              <tr key={b.id}>
                <td style={{ textAlign: 'left' }}>
                  <b>{b.name}</b>
                  <br />
                  <small className="muted">n={b.purchases}, t=M{b.lastPurchaseMonth}</small>
                </td>
                {[...Array(T)].map((_, i) => (
                  <td key={i} style={{ padding: '6px 4px' }}>{active.has(i + 1) ? '●' : '·'}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function extractFinalAnswerFromPages(pages) {
  if (!Array.isArray(pages)) return '';
  for (let p = pages.length - 1; p >= 0; p -= 1) {
    const pg = pages[p];
    const txt = pg && typeof pg === 'object' && !Array.isArray(pg) ? pg.text : '';
    if (!txt || typeof txt !== 'string') continue;
    const lines = txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const line = lines[i];
      const eqIdx = line.lastIndexOf('=');
      if (eqIdx === -1) continue;
      const rhs = line.slice(eqIdx + 1).trim();
      if (!rhs) continue;
      // Match a numeric value optionally preceded by currency (GH₵ / GHS / $) and/or followed by % or units
      const m = rhs.match(/^(?:GH₵|GHS|₵|\$)?\s*(-?\d[\d,]*(?:\.\d+)?)\s*(?:%|units?)?/i);
      if (m && m[1]) {
        return m[1].replace(/,/g, '');
      }
    }
  }
  return '';
}

export default function WorkbenchDrawer({
  questionNumber,
  questionTitle,
  questionPrompt,
  questionScenario,
  figureTitle,
  tableData,
  timelineData,
  label,
  unit = '',
  initialAnswer = '',
  initialPages,
  readOnly = false,
  storageKey,
  onSaveWorking,
  onApply,
  onClose,
  onOpenCalculator
}) {
  const [pages, setPages] = useState(() =>
    Array.isArray(initialPages) && initialPages.length > 0 ? initialPages : [[]]
  );
  const [finalAnswer, setFinalAnswer] = useState(initialAnswer ?? '');
  const manualFinalRef = useRef(Boolean(String(initialAnswer ?? '').trim()));
  const [autoDetected, setAutoDetected] = useState('');
  const [showCaseDetails, setShowCaseDetails] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [showLocalCalc, setShowLocalCalc] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadedKey, setLoadedKey] = useState(null);

  // Draggable & resizable floating window geometry (desktop/tablet)
  const [winBox, setWinBox] = useState(() => ({
    x: 20,
    y: 20,
    width: 470,
    height: 660
  }));
  const [isDraggingOrResizing, setIsDraggingOrResizing] = useState(false);
  const dragRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setWinBox((prev) => ({
      ...prev,
      width: Math.min(prev.width, window.innerWidth - 24),
      height: Math.min(Math.max(520, window.innerHeight - 48), 720)
    }));
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (d.mode === 'move') {
        const maxX = Math.max(0, window.innerWidth - d.origW);
        const maxY = Math.max(0, window.innerHeight - 80);
        setWinBox((prev) => ({
          ...prev,
          x: Math.min(maxX, Math.max(0, d.origX + dx)),
          y: Math.min(maxY, Math.max(0, d.origY + dy))
        }));
      } else if (d.mode === 'resize') {
        const edge = d.edge || 'se';
        let nextX = d.origX;
        let nextW = d.origW;
        let nextH = d.origH;

        if (edge.includes('e')) {
          nextW = Math.min(window.innerWidth - d.origX - 8, Math.max(360, d.origW + dx));
        }
        if (edge.includes('w')) {
          const proposedW = Math.max(360, d.origW - dx);
          const maxW = d.origX + d.origW - 8;
          nextW = Math.min(maxW, proposedW);
          nextX = d.origX + (d.origW - nextW);
        }
        if (edge.includes('s')) {
          nextH = Math.min(window.innerHeight - d.origY - 8, Math.max(360, d.origH + dy));
        }

        setWinBox((prev) => ({
          ...prev,
          x: Math.round(nextX),
          width: Math.round(nextW),
          height: Math.round(nextH)
        }));
      }
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setIsDraggingOrResizing(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const startMove = (e) => {
    if (window.innerWidth <= 640) return;
    if (e.target.closest('button')) return;
    e.preventDefault();
    dragRef.current = {
      mode: 'move',
      startX: e.clientX,
      startY: e.clientY,
      origX: winBox.x,
      origY: winBox.y,
      origW: winBox.width,
      origH: winBox.height
    };
    setIsDraggingOrResizing(true);
  };

  const startResize = (edge) => (e) => {
    if (window.innerWidth <= 640) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      mode: 'resize',
      edge,
      startX: e.clientX,
      startY: e.clientY,
      origX: winBox.x,
      origY: winBox.y,
      origW: winBox.width,
      origH: winBox.height
    };
    setIsDraggingOrResizing(true);
  };

  // Load persisted working from initialPages or localStorage fallback
  useEffect(() => {
    setFinalAnswer(initialAnswer ?? '');
    setErrorMsg('');

    if (Array.isArray(initialPages) && initialPages.length > 0) {
      setPages(initialPages);
      setLoadedKey(storageKey || 'prop');
      return;
    }

    if (!storageKey) {
      setPages([[]]);
      setLoadedKey(null);
      return;
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.pages) && parsed.pages.length > 0) {
          setPages(parsed.pages);
        } else {
          setPages([[]]);
        }
      } else {
        setPages([[]]);
      }
    } catch {
      setPages([[]]);
    }
    setLoadedKey(storageKey);
  }, [storageKey, initialPages, initialAnswer]);

  // Persist local draft immediately as student writes
  useEffect(() => {
    if (!storageKey || loadedKey !== storageKey || readOnly) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ pages }));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, loadedKey, pages, readOnly]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePagesChange = (nextPages) => {
    setPages(nextPages);
    onSaveWorking?.(nextPages);
    const detected = extractFinalAnswerFromPages(nextPages);
    setAutoDetected(detected);
    if (detected && !manualFinalRef.current) {
      setFinalAnswer(detected);
    }
    if (errorMsg) setErrorMsg('');
  };

  const hasAnyInk = pages.some((pg) => {
    if (Array.isArray(pg)) return pg.length > 0;
    if (pg && typeof pg === 'object') {
      return (Array.isArray(pg.strokes) && pg.strokes.length > 0) || Boolean(pg.text?.trim());
    }
    return false;
  });
  const hasCaseContext = Boolean(questionScenario || tableData?.headers || timelineData?.buyers?.length);

  const handleSubmitWorking = () => {
    if (readOnly) {
      onClose?.();
      return;
    }
    const trimmed = String(finalAnswer ?? '').trim() || extractFinalAnswerFromPages(pages);
    if (!trimmed) {
      setErrorMsg('Please write "= your answer" on the sheet or enter your final answer below.');
      return;
    }
    onSaveWorking?.(pages);
    onApply?.(trimmed);
    onClose?.();
  };

  return (
    <>
      {!isMinimized && (
        <div className="wb-overlay wb-floating-layer" role="dialog" aria-modal="false" aria-label="Mathematical Working Sheet">
          <div
            className={`wb-drawer wb-exam-drawer wb-floating-window ${isDraggingOrResizing ? 'is-moving' : ''}`}
            style={{
              left: `${winBox.x}px`,
              top: `${winBox.y}px`,
              width: `${winBox.width}px`,
              height: `${winBox.height}px`
            }}
          >
            {/* Draggable Examination Sheet Header */}
            <div
              className="exam-sheet-header exam-drag-handle"
              onPointerDown={startMove}
              title="Drag to move working sheet"
            >
              <div className="exam-sheet-title-wrap">
                <span className="exam-drag-dots" aria-hidden="true">⋮⋮</span>
                <span className="exam-sheet-kicker">MATHEMATICAL WORKING SHEET</span>
                <span className="exam-sheet-qnum">
                  {questionNumber ? `Question ${questionNumber}` : 'Examination Paper'}
                </span>
              </div>
              <div className="wb-header-actions">
                <button
                  type="button"
                  onClick={() => (onOpenCalculator ? onOpenCalculator() : setShowLocalCalc((v) => !v))}
                  className="exam-peek-btn"
                  title="Open Calculator"
                >
                  🧮 Calc
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  className="exam-peek-btn"
                  title="Minimize sheet to view case study"
                >
                  👁 Peek
                </button>
                <button
                  type="button"
                  onClick={() => onClose?.()}
                  className="exam-close-icon-btn"
                  aria-label="Close Working Sheet"
                  title="Close (Esc)"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Sheet Body */}
            <div className="exam-sheet-body">
              {/* 1. Original Question & Case Study Figures */}
              <div className="exam-question-block">
                <div className="exam-question-main">
                  {questionPrompt || questionTitle || label}
                </div>
                {label && label !== questionPrompt && (
                  <div className="exam-question-sub">
                    {label}{unit && !String(label || '').includes(`(${unit})`) ? ` (${unit})` : ''}
                  </div>
                )}
                {!hasCaseContext && (
                  <p className="exam-question-note">Use the figures provided in the case study.</p>
                )}

                {hasCaseContext && (
                  <div className="exam-case-box">
                    <button
                      type="button"
                      className="exam-case-toggle"
                      onClick={() => setShowCaseDetails((v) => !v)}
                    >
                      <span>Case Study Information &amp; Figures</span>
                      <span>{showCaseDetails ? '▾ Hide' : '▸ Show'}</span>
                    </button>
                    {showCaseDetails && (
                      <div className="exam-case-content">
                        {questionTitle && <div className="exam-case-title">{questionTitle}</div>}
                        {questionScenario && (
                          <p className="exam-case-scenario">{questionScenario}</p>
                        )}
                        {figureTitle && (
                          <small className="muted"><b>{figureTitle}</b></small>
                        )}
                        <CaseTable data={tableData} />
                        <CaseTimeline data={timelineData} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Student's Handwritten Working Area */}
              <div className="exam-section">
                <div className="exam-section-label">
                  <span>Student&apos;s working</span>
                  <span className="exam-ink-status">
                    {hasAnyInk ? '✎ Working recorded' : 'Blank sheet'}
                  </span>
                </div>
                <HandwritingCanvas
                  pages={pages}
                  onChange={handlePagesChange}
                  readOnly={readOnly}
                />
              </div>

              {/* 3. Final Answer Field (auto-filled from "= answer" in working) */}
              <div className="exam-section">
                <label htmlFor="exam-final-answer" className="exam-section-label">
                  <span>Final answer{unit ? ` (${unit})` : ''}</span>
                  {autoDetected && finalAnswer === autoDetected && (
                    <span className="exam-ink-status">✓ Auto-filled from &ldquo;=&rdquo;</span>
                  )}
                </label>
                <input
                  id="exam-final-answer"
                  type="text"
                  inputMode="decimal"
                  disabled={readOnly}
                  value={finalAnswer}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    manualFinalRef.current = Boolean(nextVal.trim());
                    setFinalAnswer(nextVal);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder='Auto-fills when you type "= answer", or type here…'
                  className="exam-final-input"
                />
                <p className="exam-footer-caption">
                  Tip: Typing <b>= your answer</b> on the working sheet automatically fills your final answer — no need to type it twice.
                </p>
              </div>

              {errorMsg && <div className="wb-error-msg">{errorMsg}</div>}
            </div>

            {/* Footer / Submission */}
            <div className="exam-sheet-footer">
              <button type="button" onClick={() => onClose?.()} className="wb-close-btn">
                Close
              </button>
              {!readOnly && (
                <button
                  type="button"
                  onClick={handleSubmitWorking}
                  className="exam-submit-btn"
                >
                  Save Working &amp; Submit Answer
                </button>
              )}
            </div>

            {/* Edge & Corner Drag-to-Resize Handles */}
            <div className="exam-resize-edge is-e" onPointerDown={startResize('e')} title="Drag right edge to resize" />
            <div className="exam-resize-edge is-w" onPointerDown={startResize('w')} title="Drag left edge to resize" />
            <div className="exam-resize-edge is-s" onPointerDown={startResize('s')} title="Drag bottom edge to resize" />
            <div className="exam-resize-corner is-sw" onPointerDown={startResize('sw')} title="Drag corner to resize" />
            <div
              className="exam-resize-corner is-se"
              onPointerDown={startResize('se')}
              title="Drag corner to resize"
              aria-label="Resize working sheet"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M12 3L3 12M12 7.5L7.5 12M12 11.5L11.5 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {isMinimized && (
        <div className="wb-minimized-bar">
          <div style={{ minWidth: 0 }}>
            <span className="wb-min-kicker">Working Sheet Paused</span>
            <p className="wb-min-text">Viewing case study figures...</p>
          </div>
          <div className="wb-min-actions">
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              className="wb-resume-btn"
            >
              ✎ Resume Working Sheet
            </button>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="wb-close-icon-btn"
              title="Close Working Sheet"
              aria-label="Close Working Sheet"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      {!onOpenCalculator && (
        <Calculator open={showLocalCalc} onClose={() => setShowLocalCalc(false)} />
      )}
    </>
  );
}
