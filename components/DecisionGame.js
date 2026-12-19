'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../lib/auth';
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
  buildRevenueChartSvg,
  buildNetProfitChartSvg,
  buildMarketShareChartSvg,
  buildRetentionRateChartSvg,
  buildCustomersChartSvg,
  buildCacChartSvg,
  buildClvChartSvg,
  buildAllocationDonutSvg,
} from '../lib/decisionCharts';
import { openDecisionGamePdf } from '../lib/solutionsPdf';
import { api } from '../lib/api';
import { buildAiDecisionSummary } from '../lib/aiSummary';

const DEFAULT_CHART_ORDER = [
  'allocation',
  'marketShare',
  'cac',
  'retention',
  'customers',
  'clv',
  'revenue',
  'profit',
];

export default function DecisionGame({
  value,
  onChange,
  readOnly = false,
  maxRounds = 5,
  simTitle = 'Strategic Decision Game',
  studentName = '',
  studentId = '',
  customConfig = null,
}) {
  const { user } = useAuth();
  const state = normalizeGameState(value);
  const { currentRound, roundsHistory, roundDecisions, maxRoundBudget } = state;
  const completedRoundsCount = roundsHistory.filter((r) => r.round > 0).length;
  const hasMaxRounds = Number.isFinite(Number(maxRounds)) && Number(maxRounds) > 0;
  const isGameComplete = hasMaxRounds && completedRoundsCount >= Number(maxRounds);
  const effectiveReadOnly = readOnly || isGameComplete;

  const [isEditingMaxBudget, setIsEditingMaxBudget] = useState(false);
  const [customMaxBudgetInput, setCustomMaxBudgetInput] = useState(String(maxRoundBudget));
  const [customDeptName, setCustomDeptName] = useState('');
  const [chartView, setChartView] = useState('all');
  const [chartOrder, setChartOrder] = useState(DEFAULT_CHART_ORDER);
  const [dragKey, setDragKey] = useState(null);
  const [dragOverKey, setDragOverKey] = useState(null);
  const [simulatingRound, setSimulatingRound] = useState(null);
  const [latestReveal, setLatestReveal] = useState(null);
  const [notice, setNotice] = useState(null);

  const orderStorageKey = `sgh_chart_order_${user?.id || 'guest'}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(orderStorageKey);
      if (!raw) {
        setChartOrder(DEFAULT_CHART_ORDER);
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((k) => DEFAULT_CHART_ORDER.includes(k));
        const missing = DEFAULT_CHART_ORDER.filter((k) => !valid.includes(k));
        setChartOrder([...valid, ...missing]);
      }
    } catch { }
  }, [orderStorageKey]);

  const updateChartOrder = (nextOrder) => {
    setChartOrder(nextOrder);
    try {
      localStorage.setItem(orderStorageKey, JSON.stringify(nextOrder));
    } catch { }
  };

  const moveChartCard = (key, dir) => {
    const idx = chartOrder.indexOf(key);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= chartOrder.length) return;
    const next = [...chartOrder];
    [next[idx], next[target]] = [next[target], next[idx]];
    updateChartOrder(next);
  };

  const dropChartCard = (targetKey) => {
    if (!dragKey || dragKey === targetKey) {
      setDragKey(null);
      setDragOverKey(null);
      return;
    }
    const next = [...chartOrder];
    const fromIdx = next.indexOf(dragKey);
    const toIdx = next.indexOf(targetKey);
    if (fromIdx !== -1 && toIdx !== -1) {
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      updateChartOrder(next);
    }
    setDragKey(null);
    setDragOverKey(null);
  };

  const isCustomOrder = chartOrder.some((k, i) => k !== DEFAULT_CHART_ORDER[i]);
  const fallbackIntro = buildAiDecisionSummary({ simTitle, gameState: state, studentName });
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const aiIntro = aiSummary || fallbackIntro;

  const fetchAiIntro = async (targetState = state) => {
    const simCount = (targetState?.roundsHistory || []).filter((r) => r.round > 0).length;
    if (simCount === 0) return;
    setAiLoading(true);
    try {
      const d = await api('/simulations/ai-intro', {
        method: 'POST',
        body: { simTitle, studentName, gameState: targetState },
      });
      if (d?.ok && d.summary) setAiSummary(d.summary);
    } catch { } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (completedRoundsCount > 0) fetchAiIntro(state);
  }, [completedRoundsCount]);

  const activeCatalog = customConfig?.departments?.length ? customConfig.departments : DEPARTMENT_CATALOG;
  const activeInitiatives = customConfig?.initiatives?.length ? customConfig.initiatives : STRATEGIC_INITIATIVES;
  const quarterBrief = customConfig?.quarters?.length
    ? customConfig.quarters.find((q) => Number(q.round) === Number(currentRound)) ||
      customConfig.quarters[Math.min(Math.max(0, currentRound - 1), customConfig.quarters.length - 1)]
    : null;
  const allDepartments = [...activeCatalog, ...(roundDecisions.customDepartments || [])];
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
      !window.confirm('Reset all simulation quarters back to Quarter 1 (Q1) and set all budget allocations to 0?')
    ) {
      return;
    }
    commit(resetGame(state), {
      type: 'ok',
      text: 'Simulation game reset to Quarter 1 (Q1) with GH₵0 allocations.',
    });
  };

  const handleExecuteRound = () => {
    if (effectiveReadOnly || simulatingRound) return;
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
        text: `Please add a rationale note explaining why you allocated these amounts before advancing to Quarter ${currentRound + 1} (Q${currentRound + 1}).`,
      });
      return;
    }
    const roundNum = currentRound;
    setSimulatingRound(roundNum);
    setTimeout(() => {
      const nextState = executeRound(state, hasMaxRounds ? Number(maxRounds) : null);
      const result = nextState.roundsHistory[nextState.roundsHistory.length - 1];
      setSimulatingRound(null);
      setLatestReveal(result);
      commit(nextState, {
        type: 'ok',
        text:
          hasMaxRounds && roundNum >= Number(maxRounds)
            ? `Final Quarter ${roundNum} (Q${roundNum}) simulated! All ${maxRounds} quarters are now complete.`
            : `Quarter ${roundNum} (Q${roundNum}) simulated! Market dynamics updated and Quarter ${roundNum + 1} (Q${roundNum + 1}) is ready for fresh decisions.`,
      });
    }, 5000);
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
    <div className="dg-root">
      {/* Animatic Simulating Market Dynamics Overlay (portaled to body so always dead-centre in viewport) */}
      {simulatingRound !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="dg-sim-overlay" role="status" aria-live="polite">
            <div className="dg-sim-modal">
              <div className="dg-radar" aria-hidden="true">📊</div>
              <h3 style={{ margin: '0 0 6px', fontSize: 20 }}>Simulating Quarter {simulatingRound} (Q{simulatingRound})…</h3>
              <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
                Calculating customer acquisition, retention dynamics, CLV, and net profit outcomes.
              </p>
              <div className="dg-sim-progress" aria-hidden="true"><i /></div>
            </div>
          </div>,
          document.body
        )}

      {/* Celebratory Round Results Reveal Banner */}
      {latestReveal && (
        <div className="dg-reveal-banner">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
                Quarter {latestReveal.round} (Q{latestReveal.round}) Complete
              </span>
              <h3 style={{ margin: '6px 0 0', color: '#fff', fontSize: 18 }}>
                Quarter {latestReveal.round} (Q{latestReveal.round}) Results
              </h3>
            </div>
            <button
              type="button"
              className="btn light"
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => setLatestReveal(null)}
            >
              Dismiss
            </button>
          </div>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
            {[
              ['Net Profit', `GH₵${Number(latestReveal.netProfit || 0).toLocaleString()}`],
              ['Total Revenue', `GH₵${(Number(latestReveal.revenue || 0) / 1_000_000).toFixed(2)}M`],
              ['Market Share', `${latestReveal.marketShare}%`],
              ['Retention Rate', `${latestReveal.retentionRate}%`],
              ['Active Customers', Number(latestReveal.activeCustomers || 0).toLocaleString()],
            ].map(([lbl, val]) => (
              <div
                key={lbl}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 12,
                  padding: '9px 12px',
                }}
              >
                <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#cbd5e1', fontWeight: 700 }}>
                  {lbl}
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginTop: 2 }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Round Status & Budget Bar */}
      <div className="card dg-card">
        <div
          className="row"
          style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}
        >
          <div className="grow">
            <span className="tag">
              {isGameComplete
                ? `Completed (${completedRoundsCount}/${maxRounds} Quarters)`
                : hasMaxRounds
                  ? `Quarter ${currentRound} of ${maxRounds} (Q${currentRound})`
                  : 'Decision Phase'}
            </span>
            <h2 style={{ marginTop: 6 }}>
              {isGameComplete
                ? `All ${maxRounds} Quarters Completed`
                : quarterBrief?.title
                ? `Quarter ${currentRound} (Q${currentRound}) — ${quarterBrief.title}`
                : `Quarter ${currentRound} (Q${currentRound}) Managerial Decisions`}
            </h2>
            {quarterBrief && !isGameComplete ? (
              <div style={{ marginTop: 6 }}>
                {quarterBrief.objective && <p className="muted" style={{ margin: '0 0 4px', fontSize: 13 }}><b>Objective:</b> {quarterBrief.objective}</p>}
                {quarterBrief.challenge && <p className="muted" style={{ margin: '0 0 4px', fontSize: 13 }}><b>Challenge:</b> {quarterBrief.challenge}</p>}
                {quarterBrief.externalEvent && <p style={{ margin: 0, fontSize: 13, color: 'var(--warn)' }}><b>⚠ {quarterBrief.externalEvent}</b></p>}
              </div>
            ) : (
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {isGameComplete
                  ? `You have completed all ${maxRounds} permitted quarters. Review your visualisations, download your Decision Report (PDF), or proceed to Executive Memo & Submit.`
                  : `Allocate your quarterly capital budget (GH₵${maxRoundBudget.toLocaleString()} max) across activities and strategic programmes.`}
              </p>
            )}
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
                title="Reset simulation back to Quarter 1 (Q1) with 0 allocations"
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
            className="dg-budget-fill"
            style={{
              width: `${pctUsed}%`,
              height: '100%',
              borderRadius: 99,
              background: isOverBudget
                ? 'linear-gradient(90deg, #dc2626, #ef4444)'
                : pctUsed >= 85
                  ? 'linear-gradient(90deg, #2563eb, #10b981)'
                  : 'linear-gradient(90deg, #2563eb, #4f46e5)',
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
            <div className="dg-picker-box" style={{ margin: '10px 0 12px', padding: 12, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--line)' }}>
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                Select Marketing Activities (Max {MAX_ACTIVE_DEPARTMENTS})
              </div>
              <div className="row" style={{ gap: 6 }}>
                {activeCatalog.map((dept) => {
                  const isPicked = selectedKeys.includes(dept.key);
                  const disabled = !isPicked && atMaxDepartments;
                  return (
                    <button
                      key={dept.key}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleToggleDepartment(dept.key)}
                      className={`btn dg-pick-btn ${isPicked ? 'is-picked' : 'light'}`}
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
                <div key={dept.key} className="sub dg-item-enter">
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
              Select key programmes to fund in Quarter {currentRound} (Q{currentRound}). Each provides concrete market levers.
            </p>

            {activeInitiatives.map((init) => {
              const isSelected = roundDecisions.selectedInitiatives.includes(init.id);
              return (
                <div
                  key={init.id}
                  onClick={() => !readOnly && handleToggle(init.id)}
                  className={`sub dg-prog-card ${isSelected ? 'is-selected' : ''}`}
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
                    onChange={() => { }}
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
              Decision Rationale Note <span className="muted">(required before moving to Quarter {currentRound + 1} (Q{currentRound + 1}))</span>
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
              className="btn dg-sim-btn"
              style={{ width: '100%', justifyContent: 'center', padding: '12px 16px' }}
              disabled={effectiveReadOnly || isOverBudget || simulatingRound !== null}
              onClick={handleExecuteRound}
            >
              {isGameComplete
                ? `All ${maxRounds} Quarters Completed`
                : simulatingRound !== null
                  ? `Simulating Quarter ${simulatingRound} (Q${simulatingRound})…`
                  : 'Simulate & Advance to Next Quarter →'}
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
            ? `Quarter ${currentRound} (Q${currentRound}) Live Budget Allocation`
            : simulatedRounds.length
              ? `Quarter ${simulatedRounds[simulatedRounds.length - 1].round} (Q${simulatedRounds[simulatedRounds.length - 1].round}) Budget Allocation`
              : 'Budget Allocation Breakdown';

        const chartRegistry = {
          allocation: {
            tab: 'Budget Allocation',
            title: donutTitle,
            svg: buildAllocationDonutSvg(donutMoves),
          },
          marketShare: {
            tab: 'Market Share',
            title: 'Market Share (%)',
            svg: buildMarketShareChartSvg(roundsHistory),
          },
          cac: {
            tab: 'CAC',
            title: 'Customer Acquisition Cost (CAC)',
            svg: buildCacChartSvg(roundsHistory),
          },
          retention: {
            tab: 'Retention Rate',
            title: 'Retention Rate (%)',
            svg: buildRetentionRateChartSvg(roundsHistory),
          },
          customers: {
            tab: 'Active Customers',
            title: 'Active Customers per Quarter',
            svg: buildCustomersChartSvg(roundsHistory),
          },
          clv: {
            tab: 'CLV',
            title: 'Customer Lifetime Value (CLV)',
            svg: buildClvChartSvg(roundsHistory),
          },
          revenue: {
            tab: 'Total Revenue',
            title: 'Total Revenue (GH₵M)',
            svg: buildRevenueChartSvg(roundsHistory),
          },
          profit: {
            tab: 'Net Profit',
            title: 'Net Profit (GH₵M)',
            svg: buildNetProfitChartSvg(roundsHistory),
          },
        };

        return (
          <>
            {/* AI-Assisted Intro (shown only after submission, and in generated PDFs) */}
            {readOnly && completedRoundsCount > 0 && (
              <div className="card" style={{ borderLeft: '4px solid #699e34' }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span className="tag good">✨ AI-Assisted Intro</span>
                  <button type="button" className="btn light" style={{ padding: '4px 10px', fontSize: 11.5 }} disabled={aiLoading} onClick={() => fetchAiIntro(state)}>
                    {aiLoading ? 'Generating…' : '✨ Refresh AI Intro'}
                  </button>
                </div>
                <h3 style={{ margin: '6px 0 8px' }}>{aiIntro.headline}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65 }}>
                  {aiIntro.narrative || [aiIntro.rationaleSummary, aiIntro.decisionsSummary, aiIntro.outcomesSummary].filter(Boolean).join(' ')}
                </p>
              </div>
            )}

            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div>
                  <span className="tag">Visualisations</span>
                  <h3 style={{ margin: '6px 0 2px' }}>Performance Visualisation</h3>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                    Drag any graph card (or use ← / →) to arrange them in your preferred order — saved uniquely for your account.
                  </p>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  {isCustomOrder && (
                    <button
                      type="button"
                      className="btn light"
                      onClick={() => updateChartOrder(DEFAULT_CHART_ORDER)}
                      title="Restore default graph card order"
                    >
                      Reset Layout
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      openDecisionGamePdf({
                        simTitle,
                        gameState: state,
                        studentName,
                        studentId,
                        chartOrder,
                        aiIntro,
                      })
                    }
                  >
                    📄 Download Decision Report (PDF)
                  </button>
                </div>
              </div>

              <div className="row lab-tabs" style={{ marginBottom: 16 }}>
                <button
                  type="button"
                  className={`btn ${chartView === 'all' ? '' : 'light'}`}
                  onClick={() => setChartView('all')}
                >
                  All Graphs
                </button>
                {chartOrder.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn ${chartView === k ? '' : 'light'}`}
                    onClick={() => setChartView(k)}
                  >
                    {chartRegistry[k]?.tab}
                  </button>
                ))}
              </div>

              {chartView === 'all' ? (
                <div
                  key={`all-${roundsHistory.length}`}
                  className="dg-chart-wrap"
                  style={{
                    display: 'grid',
                    gap: 16,
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  }}
                >
                  {chartOrder.map((k, idx) => {
                    const item = chartRegistry[k];
                    if (!item) return null;
                    const isDragging = dragKey === k;
                    const isOver = dragOverKey === k && dragKey !== k;
                    return (
                      <div
                        key={k}
                        className="sub"
                        draggable
                        onDragStart={(e) => {
                          setDragKey(k);
                          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverKey !== k) setDragOverKey(k);
                        }}
                        onDragLeave={() => {
                          if (dragOverKey === k) setDragOverKey(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          dropChartCard(k);
                        }}
                        onDragEnd={() => {
                          setDragKey(null);
                          setDragOverKey(null);
                        }}
                        style={{
                          marginTop: 0,
                          cursor: isDragging ? 'grabbing' : 'grab',
                          opacity: isDragging ? 0.55 : 1,
                          borderColor: isOver ? '#2563eb' : undefined,
                          borderStyle: isOver ? 'dashed' : undefined,
                          boxShadow: isOver ? '0 0 0 3px rgba(37, 99, 235, 0.16)' : undefined,
                          transition: 'opacity 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                        }}
                      >
                        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <b style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span className="muted" style={{ fontSize: 12, userSelect: 'none' }} title="Drag to reorder">⋮⋮</span>
                            {item.title}
                          </b>
                          <div className="row" style={{ gap: 4 }}>
                            <button
                              type="button"
                              className="btn light"
                              disabled={idx === 0}
                              onClick={() => moveChartCard(k, -1)}
                              title="Move earlier"
                              aria-label={`Move ${item.tab} earlier`}
                              style={{ padding: '2px 7px', fontSize: 11, borderRadius: 6 }}
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              className="btn light"
                              disabled={idx === chartOrder.length - 1}
                              onClick={() => moveChartCard(k, 1)}
                              title="Move later"
                              aria-label={`Move ${item.tab} later`}
                              style={{ padding: '2px 7px', fontSize: 11, borderRadius: 6 }}
                            >
                              →
                            </button>
                          </div>
                        </div>
                        <div dangerouslySetInnerHTML={{ __html: item.svg }} />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div key={`${chartView}-${roundsHistory.length}`} className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
                  <b style={{ display: 'block', marginBottom: 8 }}>{chartRegistry[chartView]?.title}</b>
                  <div dangerouslySetInnerHTML={{ __html: chartRegistry[chartView]?.svg || '' }} />
                </div>
              )}
            </div>

            {/* Round-by-Round Decisions Taken (Moves) & Resulting Outcomes */}
            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Quarter-by-Quarter Decisions Taken (Moves) &amp; Resulting Outcomes</h3>
                  <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
                    Clear breakdown of every marketing activity, strategic programme, and financial outcome per quarter.
                  </p>
                </div>
                <span className="tag">{roundsHistory.length} {roundsHistory.length === 1 ? 'Quarter' : 'Quarters'}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {roundsHistory.map((r) => {
                  const m = extractRoundMoves(r, customDepts);
                  const isBaseline = r.round === 0;
                  const profitNum = Number(r.netProfit || 0);
                  return (
                    <div
                      key={r.round}
                      className="dg-round-card"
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
                          borderBottom: '1px solid var(--line)',
                        }}
                      >
                        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              color: 'var(--ink)',
                            }}
                          >
                            {r.round === 0 ? 'Baseline' : `Quarter ${r.round} (Q${r.round})`}
                          </span>
                          {isBaseline && (
                            <span className="tag" style={{ marginRight: 0 }}>Baseline</span>
                          )}
                        </div>
                        {!isBaseline && (
                          <span className="muted" style={{ fontSize: 12 }}>
                            Capital Utilised:{' '}
                            <b style={{ color: 'var(--ink)', fontFamily: 'monospace' }}>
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
                          className="dg-moves-box"
                          style={{
                            background: isBaseline ? 'var(--surface)' : 'var(--surface-muted)',
                            border: '1px solid var(--line)',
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
                              Pre-simulation starting benchmark before Quarter 1 (Q1) decisions.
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
                                    borderBottom: '1px dashed var(--line)',
                                  }}
                                >
                                  <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{d.title}</span>
                                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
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
                                    background: 'var(--accent-soft)',
                                    color: 'var(--accent-ink)',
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
                                borderTop: '1px solid var(--line)',
                                fontSize: 12,
                                color: 'var(--muted)',
                                lineHeight: 1.5,
                              }}
                            >
                              <strong style={{ color: 'var(--ink)' }}>Rationale:</strong> {r.rationale}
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
                            ['Total Revenue', `GH₵${(Number(r.revenue || 0) / 1_000_000).toFixed(2)}M`, 'var(--ink)'],
                            ['Market Share', `${r.marketShare}%`, 'var(--accent)'],
                            ['Retention', `${r.retentionRate}%`, 'var(--forest2)'],
                            ['CAC', `GH₵${r.cac}`, 'var(--ink)'],
                            ['CLV', `GH₵${Number(r.clv || 0).toLocaleString()}`, 'var(--ink)'],
                            ['Active Customers', Number(r.activeCustomers || 0).toLocaleString(), 'var(--ink)'],
                            ['Net Profit', `GH₵${profitNum.toLocaleString()}`, profitNum >= 0 ? 'var(--forest2)' : 'var(--bad)'],
                          ].map(([lbl, val, col]) => (
                            <div
                              key={lbl}
                              className="dg-outcome-tile"
                              style={{
                                background: lbl === 'Net Profit' ? (profitNum >= 0 ? 'rgba(22, 163, 74, 0.12)' : 'rgba(220, 38, 38, 0.12)') : 'var(--surface-muted)',
                                border: `1px solid ${lbl === 'Net Profit' ? (profitNum >= 0 ? 'rgba(22, 163, 74, 0.35)' : 'rgba(220, 38, 38, 0.35)') : 'var(--line)'}`,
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
