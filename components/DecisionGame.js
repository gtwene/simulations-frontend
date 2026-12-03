'use client';

import { useState } from 'react';
import {
  DEPARTMENT_CATALOG,
  MAX_ACTIVE_DEPARTMENTS,
  STRATEGIC_INITIATIVES,
  normalizeGameState,
  totalBudget,
  toggleDepartment,
  addCustomDepartment,
  setDepartmentBudget,
  toggleInitiative,
  executeRound,
  resetBudget,
  resetGame,
} from '../lib/gameEngine';
import {
  extractRoundMoves,
  buildFinancialChartSvg,
  buildMarketRetentionChartSvg,
  buildCustomersChartSvg,
  buildCacClvChartSvg,
  buildAllocationDonutSvg,
} from '../lib/decisionCharts';
import { openDecisionGamePdf } from '../lib/solutionsPdf';

export default function DecisionGame({
  value,
  onChange,
  readOnly = false,
  simTitle = 'Strategic Decision Game',
  studentName = '',
  studentId = '',
}) {
  const state = normalizeGameState(value);
  const { currentRound, roundsHistory, roundDecisions, maxRoundBudget } = state;

  const [isEditingMaxBudget, setIsEditingMaxBudget] = useState(false);
  const [customMaxBudgetInput, setCustomMaxBudgetInput] = useState(String(maxRoundBudget));
  const [customDeptName, setCustomDeptName] = useState('');
  const [chartView, setChartView] = useState('all');
  const [notice, setNotice] = useState(null);

  const allDepartments = [...DEPARTMENT_CATALOG, ...(roundDecisions.customDepartments || [])];
  const selectedKeys = roundDecisions.selectedDepartments || [];
  const activeDepartments = selectedKeys
    .map((k) => allDepartments.find((d) => d.key === k))
    .filter(Boolean);
  const atMaxDepartments = selectedKeys.length >= MAX_ACTIVE_DEPARTMENTS;

  const currentTotalBudget = totalBudget(roundDecisions);
  const isOverBudget = currentTotalBudget > maxRoundBudget;
  const pctUsed = Math.min(100, Math.round((currentTotalBudget / maxRoundBudget) * 100));

  const commit = (nextState, message = null) => {
    if (readOnly) return;
    if (message) setNotice(message);
    if (onChange) onChange(nextState);
  };

  const handleBudgetFieldChange = (key, rawVal) => {
    setNotice(null);
    commit(setDepartmentBudget(state, key, rawVal));
  };

  const handleToggleDepartment = (key) => {
    if (readOnly) return;
    setNotice(null);
    commit(toggleDepartment(state, key));
  };

  const handleAddCustomDept = () => {
    if (readOnly || !customDeptName.trim() || atMaxDepartments) return;
    setNotice(null);
    commit(addCustomDepartment(state, customDeptName));
    setCustomDeptName('');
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
    if (!String(roundDecisions.rationale || '').trim()) {
      setNotice({
        type: 'err',
        text: `Please add a rationale note explaining why you allocated these amounts before advancing to Round ${currentRound + 1}.`,
      });
      return;
    }
    const nextState = executeRound(state);
    commit(nextState, {
      type: 'ok',
      text: `Round ${currentRound} simulated! Market dynamics updated and Round ${currentRound + 1} is ready for fresh decisions.`,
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
        {/* Column 1: Select Marketing Activities (Max 5) */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <div>
              <h3 style={{ margin: 0 }}>Select Marketing Activities (GH₵)</h3>
              <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
                Choose up to {MAX_ACTIVE_DEPARTMENTS} marketing activities to fund this round ({selectedKeys.length}/{MAX_ACTIVE_DEPARTMENTS} selected).
              </p>
            </div>
            {!readOnly && (
              <button
                type="button"
                className="btn danger"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={handleResetBudget}
                title="Set all marketing activity allocations to GH₵0"
              >
                Reset to GH₵0
              </button>
            )}
          </div>

          {/* Marketing Activities Picker */}
          {!readOnly && (
            <div style={{ margin: '10px 0 12px', padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid var(--line)' }}>
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                Select Marketing Activities (Max {MAX_ACTIVE_DEPARTMENTS})
              </div>
              <div className="row" style={{ gap: 6 }}>
                {DEPARTMENT_CATALOG.map((dept) => {
                  const isPicked = selectedKeys.includes(dept.key);
                  const disabled = !isPicked && atMaxDepartments;
                  return (
                    <button
                      key={dept.key}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleToggleDepartment(dept.key)}
                      className={`btn ${isPicked ? '' : 'light'}`}
                      style={{ padding: '5px 11px', fontSize: 12 }}
                    >
                      {isPicked ? '✓ ' : '+ '}
                      {dept.title}
                    </button>
                  );
                })}
              </div>

              {!atMaxDepartments && (
                <div className="row" style={{ marginTop: 10, gap: 6 }}>
                  <input
                    className="grow"
                    placeholder="Or add a custom marketing activity (e.g. Events & Field Marketing)…"
                    value={customDeptName}
                    onChange={(e) => setCustomDeptName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomDept();
                      }
                    }}
                    style={{ padding: '7px 10px', fontSize: 12 }}
                  />
                  <button
                    type="button"
                    className="btn light"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    disabled={!customDeptName.trim()}
                    onClick={handleAddCustomDept}
                  >
                    + Add
                  </button>
                </div>
              )}
              {atMaxDepartments && (
                <p className="muted" style={{ fontSize: 11, margin: '8px 0 0' }}>
                  Maximum of {MAX_ACTIVE_DEPARTMENTS} marketing activities reached — remove one below to swap.
                </p>
              )}
            </div>
          )}

          {activeDepartments.length === 0 ? (
            <div className="sub" style={{ textAlign: 'center', padding: 20 }}>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                No marketing activities selected yet. Pick up to {MAX_ACTIVE_DEPARTMENTS} activities above to allocate your budget.
              </p>
            </div>
          ) : (
            activeDepartments.map((dept) => {
              const val = Number(roundDecisions.departmentBudgets?.[dept.key] || 0);
              return (
                <div key={dept.key} className="sub">
                  <div
                    className="row"
                    style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}
                  >
                    <div className="grow">
                      <div className="row" style={{ gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{dept.title}</span>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => handleToggleDepartment(dept.key)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: 'var(--bad)',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                            title="Remove department"
                          >
                            Remove
                          </button>
                        )}
                      </div>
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
                      accentColor: '#0f172a',
                      cursor: readOnly ? 'not-allowed' : 'pointer',
                    }}
                  />
                </div>
              );
            })
          )}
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
              Select key programmes to fund in Round {currentRound}. Each provides concrete market levers.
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
            <label style={{ marginTop: 0 }}>
              Decision Rationale Note <span className="muted">(required before moving to Round {currentRound + 1})</span>
            </label>
            <textarea
              rows={3}
              disabled={readOnly}
              value={roundDecisions.rationale || ''}
              onChange={(e) => {
                setNotice(null);
                commit({
                  ...state,
                  roundDecisions: {
                    ...roundDecisions,
                    rationale: e.target.value,
                  },
                });
              }}
              placeholder="Explain the rationale behind your decisions and why you allocated these amounts…"
              style={{ marginBottom: 10 }}
            />
            {notice && notice.type === 'err' && (
              <p className="err" style={{ margin: '0 0 10px', fontSize: 13 }}>{notice.text}</p>
            )}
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

      {/* Performance Visualisations & Decision Moves */}
      {(() => {
        const simulatedRounds = roundsHistory.filter((r) => r.round > 0);
        const customDepts = roundDecisions.customDepartments || [];
        const liveMoves = extractRoundMoves(
          {
            departmentBudgets: roundDecisions.departmentBudgets || {},
            activeInitiatives: roundDecisions.selectedInitiatives || [],
            customDepartments: customDepts,
          },
          customDepts
        );
        const donutMoves =
          liveMoves.totalSpend > 0
            ? liveMoves
            : simulatedRounds.length
            ? extractRoundMoves(simulatedRounds[simulatedRounds.length - 1], customDepts)
            : liveMoves;
        const donutTitle =
          liveMoves.totalSpend > 0
            ? `Round ${currentRound} Live Capital Allocation`
            : simulatedRounds.length
            ? `Round ${simulatedRounds[simulatedRounds.length - 1].round} Capital Allocation`
            : 'Capital Allocation Breakdown';

        return (
          <>
            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div>
                  <span className="tag">Visualisations</span>
                  <h3 style={{ margin: '6px 0 2px' }}>Performance Graphs &amp; Capital Visualisation</h3>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                    Analyse your financial trajectory, customer growth, retention, and marketing activity allocation across rounds.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    openDecisionGamePdf({
                      simTitle,
                      gameState: state,
                      studentName,
                      studentId,
                    })
                  }
                >
                  📄 Download Decision Report (PDF)
                </button>
              </div>

              <div className="row lab-tabs" style={{ marginBottom: 16 }}>
                {[
                  ['all', 'All Graphs'],
                  ['financial', 'Revenue & Net Profit'],
                  ['market', 'Market Share & Retention'],
                  ['cac_clv', 'CAC & CLV'],
                  ['customers', 'Active Customers'],
                  ['allocation', 'Capital Allocation'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn ${chartView === k ? '' : 'light'}`}
                    onClick={() => setChartView(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {chartView === 'all' ? (
                <div
                  style={{
                    display: 'grid',
                    gap: 16,
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  }}
                >
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b style={{ display: 'block', marginBottom: 8 }}>Total Revenue &amp; Net Profit (GH₵M)</b>
                    <div dangerouslySetInnerHTML={{ __html: buildFinancialChartSvg(roundsHistory) }} />
                  </div>
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b style={{ display: 'block', marginBottom: 8 }}>Market Share &amp; Retention Rate (%)</b>
                    <div dangerouslySetInnerHTML={{ __html: buildMarketRetentionChartSvg(roundsHistory) }} />
                  </div>
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b style={{ display: 'block', marginBottom: 8 }}>Customer Acquisition Cost (CAC) &amp; Lifetime Value (CLV)</b>
                    <div dangerouslySetInnerHTML={{ __html: buildCacClvChartSvg(roundsHistory) }} />
                  </div>
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b style={{ display: 'block', marginBottom: 8 }}>Active Customers per Round</b>
                    <div dangerouslySetInnerHTML={{ __html: buildCustomersChartSvg(roundsHistory) }} />
                  </div>
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b style={{ display: 'block', marginBottom: 8 }}>{donutTitle}</b>
                    <div dangerouslySetInnerHTML={{ __html: buildAllocationDonutSvg(donutMoves) }} />
                  </div>
                </div>
              ) : chartView === 'financial' ? (
                <div className="sub" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>Total Revenue &amp; Net Profit (GH₵M)</b>
                  <div dangerouslySetInnerHTML={{ __html: buildFinancialChartSvg(roundsHistory) }} />
                </div>
              ) : chartView === 'market' ? (
                <div className="sub" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>Market Share &amp; Retention Rate (%)</b>
                  <div dangerouslySetInnerHTML={{ __html: buildMarketRetentionChartSvg(roundsHistory) }} />
                </div>
              ) : chartView === 'cac_clv' ? (
                <div className="sub" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>Customer Acquisition Cost (CAC) &amp; Lifetime Value (CLV)</b>
                  <div dangerouslySetInnerHTML={{ __html: buildCacClvChartSvg(roundsHistory) }} />
                </div>
              ) : chartView === 'customers' ? (
                <div className="sub" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>Active Customers per Round</b>
                  <div dangerouslySetInnerHTML={{ __html: buildCustomersChartSvg(roundsHistory) }} />
                </div>
              ) : (
                <div className="sub" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>{donutTitle}</b>
                  <div dangerouslySetInnerHTML={{ __html: buildAllocationDonutSvg(donutMoves) }} />
                </div>
              )}
            </div>

            {/* Round-by-Round Decisions Taken (Moves) & Resulting Outcomes */}
            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Round-by-Round Decisions Taken (Moves) &amp; Resulting Outcomes</h3>
                  <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
                    Clear breakdown of every marketing activity, strategic programme, and financial outcome per round.
                  </p>
                </div>
                <span className="tag">{roundsHistory.length} {roundsHistory.length === 1 ? 'Round' : 'Rounds'}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {roundsHistory.map((r) => {
                  const m = extractRoundMoves(r, customDepts);
                  const isBaseline = r.round === 0;
                  const profitNum = Number(r.netProfit || 0);
                  return (
                    <div
                      key={r.round}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: 16,
                        background: isBaseline ? '#f8fafc' : '#ffffff',
                        padding: 16,
                        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
                      }}
                    >
                      {/* Card Header */}
                      <div
                        className="row"
                        style={{
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingBottom: 10,
                          marginBottom: 12,
                          borderBottom: '1px solid #eef2f6',
                        }}
                      >
                        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              color: '#0f172a',
                            }}
                          >
                            {r.label}
                          </span>
                          {isBaseline && (
                            <span className="tag" style={{ marginRight: 0 }}>Baseline</span>
                          )}
                        </div>
                        {!isBaseline && (
                          <span className="muted" style={{ fontSize: 12 }}>
                            Capital Utilised:{' '}
                            <b style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                              GH₵{m.totalSpend.toLocaleString()}
                            </b>
                          </span>
                        )}
                      </div>

                      {/* Two-column clean split: Moves (left) + Outcomes (right) */}
                      <div
                        style={{
                          display: 'grid',
                          gap: 16,
                          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                          alignItems: 'start',
                        }}
                      >
                        {/* Decisions Taken */}
                        <div
                          style={{
                            background: isBaseline ? '#ffffff' : '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: 12,
                            padding: '10px 12px',
                          }}
                        >
                          <div
                            className="muted"
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                              marginBottom: 8,
                            }}
                          >
                            Decisions Taken (Moves)
                          </div>
                          {isBaseline ? (
                            <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                              Pre-simulation starting benchmark before Round 1 decisions.
                            </p>
                          ) : m.departments.length === 0 && m.programmes.length === 0 ? (
                            <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                              No marketing activity capital allocated.
                            </p>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {m.departments.map((d) => (
                                <div
                                  key={d.key}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 10,
                                    fontSize: 12.5,
                                    paddingBottom: 4,
                                    borderBottom: '1px dashed #e2e8f0',
                                  }}
                                >
                                  <span style={{ color: '#1e293b', fontWeight: 500 }}>{d.title}</span>
                                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                                    GH₵{d.amount.toLocaleString()}
                                  </span>
                                </div>
                              ))}
                              {m.programmes.map((p) => (
                                <div
                                  key={p.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 10,
                                    fontSize: 12.5,
                                    padding: '4px 8px',
                                    borderRadius: 8,
                                    background: '#eff6ff',
                                    color: '#1e40af',
                                  }}
                                >
                                  <span style={{ fontWeight: 600 }}>Programme: {p.name}</span>
                                  <span style={{ fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    GH₵{Number(p.cost || 0).toLocaleString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          {!isBaseline && r.rationale && (
                            <div
                              style={{
                                marginTop: 10,
                                paddingTop: 8,
                                borderTop: '1px solid #e2e8f0',
                                fontSize: 12,
                                color: '#334155',
                                lineHeight: 1.5,
                              }}
                            >
                              <strong style={{ color: '#0f172a' }}>Rationale:</strong> {r.rationale}
                            </div>
                          )}
                        </div>

                        {/* Resulting Outcomes */}
                        <div
                          style={{
                            display: 'grid',
                            gap: 8,
                            gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))',
                          }}
                        >
                          {[
                            ['Total Revenue', `GH₵${(Number(r.revenue || 0) / 1_000_000).toFixed(2)}M`, '#0f172a'],
                            ['Market Share', `${r.marketShare}%`, '#2563eb'],
                            ['Retention', `${r.retentionRate}%`, '#16a34a'],
                            ['CAC', `GH₵${r.cac}`, '#0f172a'],
                            ['CLV', `GH₵${Number(r.clv || 0).toLocaleString()}`, '#0f172a'],
                            ['Active Customers', Number(r.activeCustomers || 0).toLocaleString(), '#0f172a'],
                            ['Net Profit', `GH₵${profitNum.toLocaleString()}`, profitNum >= 0 ? '#15803d' : '#dc2626'],
                          ].map(([lbl, val, col]) => (
                            <div
                              key={lbl}
                              style={{
                                background: lbl === 'Net Profit' ? (profitNum >= 0 ? '#f0fdf4' : '#fef2f2') : '#f8fafc',
                                border: `1px solid ${lbl === 'Net Profit' ? (profitNum >= 0 ? '#bbf7d0' : '#fecaca') : '#e2e8f0'}`,
                                borderRadius: 10,
                                padding: '8px 10px',
                              }}
                            >
                              <div
                                className="muted"
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                }}
                              >
                                {lbl}
                              </div>
                              <div
                                style={{
                                  fontSize: 13.5,
                                  fontWeight: 700,
                                  color: col,
                                  fontFamily: lbl === 'Market Share' || lbl === 'Retention' ? 'inherit' : 'monospace',
                                  marginTop: 2,
                                }}
                              >
                                {val}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
