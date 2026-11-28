'use client';

import { useState } from 'react';
import {
  STRATEGIC_INITIATIVES,
  normalizeGameState,
  totalBudget,
  toggleInitiative,
  executeRound,
  resetBudget,
  resetGame,
} from '../lib/gameEngine';

const DEPARTMENTS = [
  {
    key: 'acquisitionBudget',
    title: 'Targeted Paid Acquisition',
    subtitle: 'Drives top-of-funnel leads and new customer growth.',
  },
  {
    key: 'retentionBudget',
    title: 'Loyalty & Retention Programs',
    subtitle: 'Directly protects your customer base against defection.',
  },
  {
    key: 'careBudget',
    title: 'Customer Success & Care Desk',
    subtitle: 'Enhances satisfaction scores and shortens AIPT.',
  },
  {
    key: 'socialBudget',
    title: 'Social Media Community & Content',
    subtitle: 'Drives viral organic word-of-mouth and brand trust.',
  },
];

export default function DecisionGame({ value, onChange, readOnly = false }) {
  const state = normalizeGameState(value);
  const { currentRound, roundsHistory, roundDecisions, maxRoundBudget } = state;

  const [isEditingMaxBudget, setIsEditingMaxBudget] = useState(false);
  const [customMaxBudgetInput, setCustomMaxBudgetInput] = useState(String(maxRoundBudget));
  const [notice, setNotice] = useState(null);

  const currentTotalBudget = totalBudget(roundDecisions);
  const isOverBudget = currentTotalBudget > maxRoundBudget;
  const pctUsed = Math.min(100, Math.round((currentTotalBudget / maxRoundBudget) * 100));

  const commit = (nextState, message = null) => {
    if (readOnly) return;
    if (message) setNotice(message);
    if (onChange) onChange(nextState);
  };

  const handleBudgetFieldChange = (key, rawVal) => {
    const parsed = Math.max(0, Number(rawVal) || 0);
    setNotice(null);
    commit({
      ...state,
      roundDecisions: {
        ...roundDecisions,
        [key]: parsed,
      },
    });
  };

  const handleToggle = (id) => {
    if (readOnly) return;
    setNotice(null);
    commit(toggleInitiative(state, id));
  };

  const handleDeselectAll = () => {
    if (readOnly) return;
    setNotice(null);
    commit({
      ...state,
      roundDecisions: {
        ...roundDecisions,
        selectedInitiatives: [],
      },
    });
  };

  const handleResetBudget = () => {
    if (readOnly) return;
    commit(resetBudget(state), {
      type: 'ok',
      text: 'Budget allocated reset to GH₵0.',
    });
  };

  const handleResetGame = () => {
    if (readOnly) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Reset all simulation rounds back to Round 1 and set all budget allocations to 0?')
    ) {
      return;
    }
    commit(resetGame(state), {
      type: 'ok',
      text: 'Simulation game reset to Round 1 with GH₵0 allocations.',
    });
  };

  const handleExecuteRound = () => {
    if (readOnly) return;
    if (isOverBudget) {
      setNotice({
        type: 'err',
        text: `Total budget exceeds GH₵${maxRoundBudget.toLocaleString()} limit. Reduce allocations.`,
      });
      return;
    }
    const nextState = executeRound(state);
    commit(nextState, {
      type: 'ok',
      text: `Round ${currentRound} simulated! Market dynamics updated.`,
    });
  };

  const handleSaveMaxBudget = () => {
    if (readOnly) return;
    const parsed = Math.max(1000, Number(customMaxBudgetInput) || 150000);
    setIsEditingMaxBudget(false);
    commit({
      ...state,
      maxRoundBudget: parsed,
    });
  };

  return (
    <div>
      {/* Round Status & Budget Bar */}
      <div className="card">
        <div
          className="row"
          style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}
        >
          <div className="grow">
            <span className="tag">Decision Phase</span>
            <h2 style={{ marginTop: 6 }}>Round {currentRound} Managerial Decisions</h2>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Allocate your annual capital budget (GH₵{maxRoundBudget.toLocaleString()} max) across
              acquisition, retention, and strategic initiatives.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 8,
              flex: '0 1 auto',
            }}
          >
            <div>
              <div
                className="muted"
                style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}
              >
                Budget Allocated
              </div>

              {isEditingMaxBudget && !readOnly ? (
                <div className="row" style={{ marginTop: 4, gap: 6 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>
                    Max: GH₵
                  </span>
                  <input
                    type="number"
                    min="1000"
                    step="5000"
                    value={customMaxBudgetInput}
                    onChange={(e) => setCustomMaxBudgetInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveMaxBudget();
                      } else if (e.key === 'Escape') {
                        setIsEditingMaxBudget(false);
                      }
                    }}
                    style={{ width: 120, padding: '6px 8px', fontFamily: 'monospace', fontSize: 13 }}
                    placeholder="150000"
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={handleSaveMaxBudget}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn light"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => setIsEditingMaxBudget(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="row" style={{ gap: 6, marginTop: 2 }}>
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontWeight: 800,
                      fontSize: 17,
                      color: isOverBudget ? 'var(--bad)' : 'var(--forest)',
                    }}
                  >
                    GH₵{currentTotalBudget.toLocaleString()} /{' '}
                    <span
                      onClick={() => {
                        if (readOnly) return;
                        setCustomMaxBudgetInput(String(maxRoundBudget));
                        setIsEditingMaxBudget(true);
                      }}
                      title={readOnly ? undefined : 'Click to edit max round budget ceiling'}
                      style={{
                        textDecoration: readOnly ? 'none' : 'underline dotted',
                        cursor: readOnly ? 'default' : 'pointer',
                      }}
                    >
                      GH₵{maxRoundBudget.toLocaleString()}
                    </span>
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      className="btn light"
                      style={{ padding: '3px 8px', fontSize: 11 }}
                      onClick={() => {
                        setCustomMaxBudgetInput(String(maxRoundBudget));
                        setIsEditingMaxBudget(true);
                      }}
                      title="Edit max round budget ceiling"
                    >
                      Edit Max
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn danger"
                disabled={readOnly}
                onClick={handleResetBudget}
                title="Reset allocated budget back to GH₵0"
              >
                Reset Budget (GH₵0)
              </button>
              <button
                type="button"
                className="btn light"
                disabled={readOnly}
                onClick={handleResetGame}
                title="Reset simulation back to Round 1 with 0 allocations"
              >
                Reset Game
              </button>
            </div>
          </div>
        </div>

        {/* Budget Progress Bar */}
        <div
          style={{
            marginTop: 14,
            width: '100%',
            height: 10,
            borderRadius: 99,
            background: 'var(--line)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${pctUsed}%`,
              height: '100%',
              borderRadius: 99,
              background: isOverBudget ? 'var(--bad)' : 'var(--forest2)',
              transition: 'width 0.2s ease',
            }}
          />
        </div>

        {isOverBudget && (
          <div className="err" style={{ fontSize: 13 }}>
            Budget exceeded by GH₵{(currentTotalBudget - maxRoundBudget).toLocaleString()}. Reduce
            allocations or increase the max ceiling before simulating.
          </div>
        )}

        {notice && (
          <div className={notice.type === 'err' ? 'err' : 'ok'} style={{ fontSize: 13, marginTop: 8 }}>
            {notice.text}
          </div>
        )}
      </div>

      {/* Two-Column Decision Center */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 16,
          marginBottom: 16,
        }}
      >
        {/* Column 1: Departmental Budget Allocations */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>Departmental Budget Allocation (GH₵)</h3>
            {!readOnly && (
              <button
                type="button"
                className="btn danger"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={handleResetBudget}
                title="Set all departmental allocations to GH₵0"
              >
                Reset to GH₵0
              </button>
            )}
          </div>

          {DEPARTMENTS.map((dept) => {
            const val = Number(roundDecisions[dept.key] || 0);
            return (
              <div key={dept.key} className="sub">
                <div
                  className="row"
                  style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}
                >
                  <div className="grow">
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{dept.title}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {dept.subtitle}
                    </div>
                  </div>
                  <div style={{ flex: '1 1 130px', maxWidth: 180, minWidth: 120 }}>
                    <label
                      htmlFor={`input-${dept.key}`}
                      style={{ margin: '0 0 3px', fontSize: 11 }}
                      className="muted"
                    >
                      GH₵ Amount
                    </label>
                    <input
                      id={`input-${dept.key}`}
                      type="number"
                      min="0"
                      max={maxRoundBudget}
                      step="1000"
                      disabled={readOnly}
                      value={val}
                      onChange={(e) => handleBudgetFieldChange(dept.key, e.target.value)}
                      style={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        padding: '7px 10px',
                        fontSize: 13,
                      }}
                    />
                  </div>
                </div>

                <input
                  type="range"
                  min="0"
                  max={maxRoundBudget}
                  step="1000"
                  disabled={readOnly}
                  value={Math.min(val, maxRoundBudget)}
                  onChange={(e) => handleBudgetFieldChange(dept.key, e.target.value)}
                  aria-label={dept.title}
                  style={{
                    width: '100%',
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    accentColor: 'var(--forest2)',
                    cursor: readOnly ? 'not-allowed' : 'pointer',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Column 2: Strategic Action Levers */}
        <div
          className="card"
          style={{
            marginBottom: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>Strategic Action Levers</h3>
              {!readOnly && roundDecisions.selectedInitiatives.length > 0 && (
                <button
                  type="button"
                  className="btn light"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={handleDeselectAll}
                >
                  Deselect All
                </button>
              )}
            </div>
            <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
              Select key programs to fund in Round {currentRound}. Each provides concrete market levers.
            </p>

            {STRATEGIC_INITIATIVES.map((init) => {
              const isSelected = roundDecisions.selectedInitiatives.includes(init.id);
              return (
                <div
                  key={init.id}
                  onClick={() => !readOnly && handleToggle(init.id)}
                  className="sub"
                  style={{
                    cursor: readOnly ? 'default' : 'pointer',
                    borderColor: isSelected ? 'var(--forest2)' : 'var(--line)',
                    background: isSelected ? '#f2fbf4' : '#fff',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={readOnly}
                    onChange={() => {}}
                    aria-label={init.name}
                    style={{
                      width: 18,
                      height: 18,
                      marginTop: 2,
                      padding: 0,
                      flex: '0 0 auto',
                      accentColor: 'var(--forest2)',
                      cursor: readOnly ? 'default' : 'pointer',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                      <strong style={{ fontSize: 14 }}>{init.name}</strong>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: 13,
                          color: 'var(--forest)',
                        }}
                      >
                        +GH₵{init.cost.toLocaleString()}
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                      {init.description}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <span className="tag good">{init.impact}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              className="btn"
              style={{ width: '100%', justifyContent: 'center', padding: '12px 16px' }}
              disabled={readOnly || isOverBudget}
              onClick={handleExecuteRound}
            >
              Simulate &amp; Advance to Next Round
            </button>
          </div>
        </div>
      </div>

      {/* Trajectory History Table */}
      <div className="card">
        <h3>Multi-Year Performance Trajectory</h3>
        <div className="scroll">
          <table style={{ minWidth: 620 }}>
            <thead>
              <tr>
                <th>Round</th>
                <th>Total Rev.</th>
                <th>Market Share</th>
                <th>Retention</th>
                <th>CAC</th>
                <th>CLV</th>
                <th>Active Users</th>
                <th style={{ textAlign: 'right' }}>Net Profit</th>
              </tr>
            </thead>
            <tbody>
              {roundsHistory.map((r) => (
                <tr key={r.round}>
                  <td style={{ fontWeight: 700 }}>{r.label}</td>
                  <td style={{ fontFamily: 'monospace' }}>
                    GH₵{(Number(r.revenue || 0) / 1000000).toFixed(2)}M
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--forest2)' }}>{r.marketShare}%</td>
                  <td style={{ fontWeight: 700, color: 'var(--good)' }}>{r.retentionRate}%</td>
                  <td style={{ fontFamily: 'monospace' }}>GH₵{r.cac}</td>
                  <td style={{ fontWeight: 700 }}>GH₵{Number(r.clv || 0).toLocaleString()}</td>
                  <td style={{ fontFamily: 'monospace' }}>
                    {Number(r.activeCustomers || 0).toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'monospace' }}>
                    GH₵{Number(r.netProfit || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
