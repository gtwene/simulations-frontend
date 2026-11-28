'use client';

import MathExpr from './MathExpr';
import { formatResultWithUnit } from '../lib/workbenchTemplates';

export default function NotebookPad({
  problem,
  template,
  working,
  values,
  result,
  hasResult,
  isCalculated = false,
  note,
  onNoteChange
}) {
  const v = values || {};

  const givenItems = (template?.inputs || []).map((inp) => {
    const rawVal = v[inp.id];
    const isEntered = rawVal !== undefined && rawVal !== '' && rawVal !== null;
    const formatted = isEntered
      ? !Number.isNaN(Number(rawVal))
        ? Number(rawVal).toLocaleString(undefined, { maximumFractionDigits: 4 })
        : rawVal
      : null;
    return {
      symbol: inp.symbol,
      label: inp.label,
      value: formatted,
      isEntered
    };
  });

  const displayDecimals = problem?.decimalPlaces ?? 2;
  const lhs = template?.lhs || 'Result';
  const finalFormatted =
    isCalculated && hasResult
      ? working?.finalText || formatResultWithUnit(result, displayDecimals, problem?.unit || '')
      : null;

  return (
    <div className="nb-wrap">
      <div className="nb-spiral-bar">
        <div className="nb-rings" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="nb-ring" />
          ))}
        </div>
        <span className="nb-bar-title">
          <span aria-hidden="true">📓</span> Examination Working Sheet
        </span>
        <span className="nb-bar-badge">Step-by-Step Solution</span>
      </div>

      <div className="nb-paper">
        <div className="nb-margin">
          <div className="nb-subject-row">
            <span className="nb-subject-label">{problem?.label}</span>
            <span className="nb-status-label">
              {isCalculated && hasResult ? '✓ Working Complete' : '✏️ Working in Progress'}
            </span>
          </div>

          {/* 1. Given Figures */}
          <div>
            <span className="nb-section-kicker">1. GIVEN CASE FIGURES</span>
            <div className="nb-given-grid">
              {givenItems.map((item, idx) => (
                <div key={idx} className="nb-given-item">
                  <span className="nb-given-name">
                    • {item.label}
                    {item.symbol ? ` (${item.symbol})` : ''}:
                  </span>
                  <span className={item.isEntered ? 'nb-given-val' : 'nb-given-blank'}>
                    {item.isEntered ? item.value : '___________'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Handwritten-style Mathematical Working */}
          <div>
            <span className="nb-section-kicker">2. MATHEMATICAL WORKING</span>
            <div className="nb-eq-box nb-working-sheet">
              <div className="nb-work-row">
                <span className="nb-work-step-tag">Formula</span>
                <div className="nb-work-eq">
                  <strong>{lhs}</strong>
                  <span className="nb-eq-op">=</span>
                  <MathExpr spec={working?.formulaSpec || template?.formulaSpec} />
                </div>
              </div>

              <div className="nb-work-row">
                <span className="nb-work-step-tag">Substitute</span>
                <div className="nb-work-eq">
                  <strong>{lhs}</strong>
                  <span className="nb-eq-op">=</span>
                  <MathExpr spec={working?.substitutionSpec} />
                </div>
              </div>

              {(working?.intermediateSteps || []).map((step, sIdx) => (
                <div key={sIdx} className="nb-work-row">
                  <span className="nb-work-step-tag">Step {sIdx + 1}</span>
                  <div className="nb-work-eq">
                    <span className="nb-work-spacer" aria-hidden="true">{lhs}</span>
                    <span className="nb-eq-op">=</span>
                    <MathExpr spec={step} />
                  </div>
                </div>
              ))}

              {isCalculated && hasResult && (
                <div className="nb-work-row nb-work-final-row">
                  <span className="nb-work-step-tag is-final">Answer</span>
                  <div className="nb-work-eq nb-work-final-eq">
                    <strong>Final Answer</strong>
                    <span className="nb-eq-op">=</span>
                    <span className="nb-final-ans">{finalFormatted}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Final Ledger Summary */}
          <div className={`nb-ledger-box ${isCalculated && hasResult ? 'nb-ledger-done' : ''}`}>
            <div>
              <span className="nb-ledger-kicker">
                {isCalculated && hasResult ? 'FINAL ANSWER' : 'WORKING STATUS'}
              </span>
              <span className="nb-ledger-sub">
                {isCalculated && hasResult
                  ? `Rounded to ${displayDecimals} decimal place${displayDecimals === 1 ? '' : 's'}`
                  : 'Enter figures & click "Solve & Show Step-by-Step Working"'}
              </span>
            </div>
            <div>
              <span className="nb-ledger-val">
                {isCalculated && hasResult ? finalFormatted : 'Awaiting solve...'}
              </span>
            </div>
          </div>

          <div className="nb-notes-wrap">
            <label className="nb-notes-label">
              <span aria-hidden="true">✏️</span>
              <span>Student Working Notes &amp; Interpretation:</span>
            </label>
            <input
              type="text"
              value={note || ''}
              onChange={(e) => onNoteChange?.(e.target.value)}
              placeholder="Jot down working notes or interpretation for this calculation..."
              className="nb-notes-input"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
