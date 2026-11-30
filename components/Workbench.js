'use client';

import { useEffect, useState } from 'react';
import HandwritingCanvas from './HandwritingCanvas';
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
  onClose
}) {
  const [pages, setPages] = useState(() =>
    Array.isArray(initialPages) && initialPages.length > 0 ? initialPages : [[]]
  );
  const [finalAnswer, setFinalAnswer] = useState(initialAnswer ?? '');
  const [showCaseDetails, setShowCaseDetails] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadedKey, setLoadedKey] = useState(null);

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
    const trimmed = String(finalAnswer ?? '').trim();
    if (!trimmed) {
      setErrorMsg('Please enter your final answer before submitting.');
      return;
    }
    onSaveWorking?.(pages);
    onApply?.(trimmed);
    onClose?.();
  };

  return (
    <>
      {!isMinimized && (
        <div className="wb-overlay" role="dialog" aria-modal="true" aria-label="Mathematical Working Sheet">
          <div
            className="wb-backdrop"
            onClick={() => onClose?.()}
            aria-label="Click outside to close sheet"
          />

          <div className={`wb-drawer wb-exam-drawer ${isExpanded ? 'is-expanded' : ''}`}>
            {/* Examination Sheet Header */}
            <div className="exam-sheet-header">
              <div className="exam-sheet-title-wrap">
                <span className="exam-sheet-kicker">MATHEMATICAL WORKING SHEET</span>
                <span className="exam-sheet-qnum">
                  {questionNumber ? `Question ${questionNumber}` : 'Examination Paper'}
                </span>
              </div>
              <div className="wb-header-actions">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  className="exam-peek-btn"
                  title={isExpanded ? 'Switch to compact width' : 'Expand working sheet'}
                >
                  {isExpanded ? '⤡ Compact' : '⤢ Expand'}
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
                    {label}{unit ? ` (${unit})` : ''}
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

              {/* 3. Separate Final Answer Field */}
              <div className="exam-section">
                <label htmlFor="exam-final-answer" className="exam-section-label">
                  <span>Final answer{unit ? ` (${unit})` : ''}</span>
                </label>
                <input
                  id="exam-final-answer"
                  type="text"
                  inputMode="decimal"
                  disabled={readOnly}
                  value={finalAnswer}
                  onChange={(e) => {
                    setFinalAnswer(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Write your final answer here..."
                  className="exam-final-input"
                />
                <p className="exam-footer-caption">
                  The student independently writes the formula, substitutes the figures, performs the calculations, and arrives at the answer.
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
    </>
  );
}
