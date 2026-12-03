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

            {/* Moves & Outcomes History Table */}
            <div className="card">
              <h3>Round-by-Round Decisions Taken (Moves) &amp; Resulting Outcomes</h3>
              <div className="scroll">
                <table style={{ minWidth: 780 }}>
                  <thead>
                    <tr>
                      <th>Round</th>
                      <th>Decisions Taken (Moves)</th>
                      <th>Total Rev.</th>
                      <th>Market Share</th>
                      <th>Retention</th>
                      <th>CAC</th>
                      <th>CLV</th>
                      <th>Active Customers</th>
                      <th style={{ textAlign: 'right' }}>Net Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roundsHistory.map((r) => {
                      const m = extractRoundMoves(r, customDepts);
                      return (
                        <tr key={r.round}>
                          <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{r.label}</td>
                          <td style={{ minWidth: 220 }}>
                            {r.round === 0 ? (
                              <span className="muted" style={{ fontSize: 12 }}>Pre-simulation baseline</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                  {m.departments.length > 0 ? (
                                    m.departments.map((d) => (
                                      <span key={d.key} className="tag" style={{ textTransform: 'none', letterSpacing: 0 }}>
                                        {d.title}: GH₵{d.amount.toLocaleString()}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="muted">No marketing activity capital allocated</span>
                                  )}
                                </div>
                                {m.programmes.length > 0 && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {m.programmes.map((p) => (
                                      <span key={p.id} className="tag gold" style={{ textTransform: 'none', letterSpacing: 0 }}>
                                        {p.name} (GH₵{Number(p.cost || 0).toLocaleString()})
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
