'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { buildAiDecisionSummary } from '../lib/aiSummary';
import AcplMultiplayerResults from './AcplMultiplayerResults';
import {
  ACPL_MAX_QUARTERS,
  ACPL_BASELINE,
  acplStage,
  getAcplQuarterMeta,
  getQuarterElementGroups,
  ACPL_CASE_QUESTIONS,
  ACPL_ACQUISITION_CHANNELS,
  ACPL_Q3_CUSTOMERS,
  emptyAcplDecisions,
  normalizeAcplState,
  totalAcplBudget,
  toggleAcplElement,
  toggleAcplActivity,
  setAcplActivityBudget,
  toggleAcplChannel,
  resetAcplBudget,
  resetAcplGame,
  executeAcplQuarter,
} from '../lib/acplEngine';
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

const DEFAULT_CHART_ORDER = ['allocation', 'marketShare', 'cac', 'retention', 'customers', 'clv', 'revenue', 'profit'];
const CHART_TAB_LABELS = {
  allocation: 'Budget Allocation',
  marketShare: 'Market Share',
  cac: 'CAC',
  retention: 'Retention Rate',
  customers: 'Active Customers',
  clv: 'CLV',
  revenue: 'Total Revenue',
  profit: 'Net Profit',
};

export default function AcplGame({
  simulationId = '',
  value,
  onChange,
  readOnly = false,
  maxQuarters = ACPL_MAX_QUARTERS,
  distractorElements = [],
  workings = {},
  onOpenWorkbench,
  onOpenCalculator,
  simTitle = 'ACPL Four-Quarter Marketing Simulation',
  studentName = '',
  studentId = '',
}) {
  const { user } = useAuth();
  const state = normalizeAcplState(value);
  const { currentRound, roundsHistory, roundDecisions } = state;
  const maxQ = Math.max(1, Number(maxQuarters) || ACPL_MAX_QUARTERS);
  const completed = roundsHistory.filter((r) => r.round > 0).length;
  const isComplete = completed >= maxQ;
  const effectiveReadOnly = readOnly || isComplete;
  const q = Math.min(currentRound, maxQ);
  const stage = acplStage(q);
  const qMeta = getAcplQuarterMeta(q);
  const userSeed = user?.id || studentId || 'guest';
  const groups = getQuarterElementGroups(q, distractorElements, userSeed);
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
    } catch {} finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (completed > 0) fetchAiIntro(state);
  }, [completed]);
  const selectedElements = roundDecisions.selectedElements || [];
  const activeGroups = groups.filter((g) => selectedElements.includes(g.element));
  const caseQuestions = ACPL_CASE_QUESTIONS[stage] || [];

  const [chartView, setChartView] = useState('all');
  const [chartOrder, setChartOrder] = useState(DEFAULT_CHART_ORDER);
  const [dragKey, setDragKey] = useState(null);
  const [dragOverKey, setDragOverKey] = useState(null);
  const [simulating, setSimulating] = useState(null);
  const [showCaseBrief, setShowCaseBrief] = useState(true);

  // Live Multiplayer Room state
  const [playMode, setPlayMode] = useState('solo'); // 'solo' | 'multiplayer'
  const [room, setRoom] = useState(null);
  const [mpTeamCount, setMpTeamCount] = useState(3);
  const [mpTeamName, setMpTeamName] = useState('');
  const [mpJoinCode, setMpJoinCode] = useState('');
  const [mpBusy, setMpBusy] = useState(false);
  const [mpError, setMpError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const roomStorageKey = simulationId ? `sgh_acpl_room_${simulationId}_${user?.id || 'guest'}` : '';
  const myTeam = room?.teams?.find((t) => t.isMine) || null;
  const isMultiplayer = playMode === 'multiplayer';
  const mpWaitingForOthers = Boolean(isMultiplayer && room && room.status === 'ACTIVE' && myTeam?.hasSubmitted);

  // Restore saved multiplayer room if user refreshes
  useEffect(() => {
    if (!roomStorageKey || typeof window === 'undefined') return;
    try {
      const savedCode = localStorage.getItem(roomStorageKey);
      if (savedCode) {
        api(`/rooms/${savedCode}`)
          .then((d) => {
            if (d?.room) {
              setRoom(d.room);
              setPlayMode('multiplayer');
            }
          })
          .catch(() => localStorage.removeItem(roomStorageKey));
      }
    } catch {}
  }, [roomStorageKey]);

  const syncRoomToState = (nextRoom, prevRoom) => {
    setRoom(nextRoom);
    const mine = nextRoom?.teams?.find((t) => t.isMine);
    if (!mine) return;
    const prevRounds = prevRoom?.teams?.find((t) => t.isMine)?.roundsHistory?.length || 0;
    const nextRounds = mine.roundsHistory?.length || 0;
    if (nextRounds > prevRounds && nextRounds > 1) {
      const latest = mine.roundsHistory[mine.roundsHistory.length - 1];
      setReveal(latest);
      setNotice({
        type: 'ok',
        text:
          nextRoom.status === 'COMPLETED'
            ? `Final Quarter ${latest.round} (Q${latest.round}) resolved for all teams!`
            : `Quarter ${latest.round} (Q${latest.round}) resolved! Quarter ${nextRoom.currentRound} (Q${nextRoom.currentRound}) is now open.`,
      });
      if (onChange) {
        onChange({
          currentRound: nextRoom.status === 'COMPLETED' ? nextRoom.maxQuarters + 1 : nextRoom.currentRound,
          roundsHistory: mine.roundsHistory,
          roundDecisions: emptyAcplDecisions(),
        });
      }
    } else if (nextRoom.currentRound !== state.currentRound || nextRounds !== state.roundsHistory.length) {
      if (onChange) {
        onChange({
          currentRound: nextRoom.status === 'COMPLETED' ? nextRoom.maxQuarters + 1 : nextRoom.currentRound,
          roundsHistory: mine.roundsHistory,
          roundDecisions: state.roundDecisions,
        });
      }
    }
  };

  // Poll live room every 3 seconds when in multiplayer mode
  useEffect(() => {
    if (!isMultiplayer || !room?.code || room.status === 'COMPLETED') return;
    const timer = setInterval(() => {
      api(`/rooms/${room.code}`)
        .then((d) => {
          if (d?.room) syncRoomToState(d.room, room);
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  });

  const handleCreateRoom = async () => {
    if (!simulationId) return setMpError('Save or open a published simulation to host a live room.');
    setMpBusy(true);
    setMpError('');
    try {
      const d = await api('/rooms', {
        method: 'POST',
        body: {
          simulationId,
          teamCount: mpTeamCount,
          maxQuarters: maxQ,
          teamName: mpTeamName.trim() || `${user?.name?.split(' ')[0] || 'Team'} 1`,
        },
      });
      if (roomStorageKey) localStorage.setItem(roomStorageKey, d.room.code);
      syncRoomToState(d.room, null);
    } catch (e) {
      setMpError(e.message || 'Could not create live room.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    const code = mpJoinCode.trim().toUpperCase();
    if (!code) return setMpError('Enter a room code (e.g. BAO-4821).');
    setMpBusy(true);
    setMpError('');
    try {
      const d = await api('/rooms/join', {
        method: 'POST',
        body: { code, teamName: mpTeamName.trim() || undefined },
      });
      if (roomStorageKey) localStorage.setItem(roomStorageKey, d.room.code);
      syncRoomToState(d.room, null);
    } catch (e) {
      setMpError(e.message || 'Could not join live room.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleStartRoom = async () => {
    if (!room?.code) return;
    setMpBusy(true);
    setMpError('');
    try {
      const d = await api(`/rooms/${room.code}/start`, { method: 'POST' });
      syncRoomToState(d.room, room);
    } catch (e) {
      setMpError(e.message || 'Could not start session.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleAdvanceRoom = async () => {
    if (!room?.code) return;
    setMpBusy(true);
    setMpError('');
    try {
      const d = await api(`/rooms/${room.code}/advance`, { method: 'POST' });
      syncRoomToState(d.room, room);
    } catch (e) {
      setMpError(e.message || 'Could not resolve quarter.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleResetRoom = async () => {
    if (!room?.code) return;
    if (typeof window !== 'undefined' && !window.confirm('Reset the live multiplayer session for all teams back to Quarter 1?')) return;
    setMpBusy(true);
    setMpError('');
    try {
      const d = await api(`/rooms/${room.code}/reset`, { method: 'POST' });
      setReveal(null);
      setRoom(d.room);
      if (onChange) onChange(resetAcplGame());
    } catch (e) {
      setMpError(e.message || 'Could not reset session.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleLeaveRoom = () => {
    if (roomStorageKey) localStorage.removeItem(roomStorageKey);
    setRoom(null);
    setMpError('');
  };

  const orderKey = `sgh_acpl_chart_order_${user?.id || 'guest'}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(orderKey);
      if (!raw) return setChartOrder(DEFAULT_CHART_ORDER);
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((k) => DEFAULT_CHART_ORDER.includes(k));
        setChartOrder([...valid, ...DEFAULT_CHART_ORDER.filter((k) => !valid.includes(k))]);
      }
    } catch { }
  }, [orderKey]);
  const updateOrder = (next) => {
    setChartOrder(next);
    try {
      localStorage.setItem(orderKey, JSON.stringify(next));
    } catch { }
  };
  const moveCard = (key, dir) => {
    const i = chartOrder.indexOf(key);
    const t = i + dir;
    if (i < 0 || t < 0 || t >= chartOrder.length) return;
    const next = [...chartOrder];
    [next[i], next[t]] = [next[t], next[i]];
    updateOrder(next);
  };
  const dropCard = (target) => {
    if (dragKey && dragKey !== target) {
      const next = [...chartOrder];
      const [moved] = next.splice(next.indexOf(dragKey), 1);
      next.splice(next.indexOf(target), 0, moved);
      updateOrder(next);
    }
    setDragKey(null);
    setDragOverKey(null);
  };
  const isCustomOrder = chartOrder.some((k, i) => k !== DEFAULT_CHART_ORDER[i]);
  const [reveal, setReveal] = useState(null);
  const [notice, setNotice] = useState(null);

  const budget = totalAcplBudget(roundDecisions);
  const ceiling = qMeta.budgetCeiling;
  const over = budget > ceiling;
  const pct = Math.min(100, Math.round((budget / ceiling) * 100));

  const commit = (next, msg = null) => {
    if (effectiveReadOnly) return;
    if (msg) setNotice(msg);
    if (onChange) onChange(next);
  };

  const handleResetGame = () => {
    if (readOnly) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Reset all Level 2 simulation quarters back to Quarter 1 (Q1) and set all allocations to GH₵0?')
    ) {
      return;
    }
    setReveal(null);
    setNotice({
      type: 'ok',
      text: 'Level 2 simulation reset to Quarter 1 (Q1) with GH₵0 allocations.',
    });
    if (onChange) onChange(resetAcplGame());
  };

  const activityMeta = (key) => {
    for (const g of groups) {
      const a = g.activities.find((x) => x.key === key);
      if (a) return { title: a.title, element: g.element };
    }
    return { title: key, element: '' };
  };
  const activityTitle = (key) => activityMeta(key).title;

  const handleCaseAnswer = (qId, val) => {
    commit({
      ...state,
      roundDecisions: {
        ...roundDecisions,
        caseAnswers: { ...(roundDecisions.caseAnswers || {}), [qId]: val },
      },
    });
  };

  const verifyCaseQuestion = (cq) => {
    const raw = String(roundDecisions.caseAnswers?.[cq.id] ?? '').replace(/[,%\s]/g, '');
    const num = Number(raw);
    const isCorrect = raw !== '' && Number.isFinite(num) && Math.abs(num - cq.expected) <= (cq.tolerance ?? 0.5);
    commit({
      ...state,
      roundDecisions: {
        ...roundDecisions,
        caseVerified: { ...(roundDecisions.caseVerified || {}), [cq.id]: { isCorrect } },
      },
    });
  };

  const handleSimulate = async () => {
    if (effectiveReadOnly || simulating) return;
    if (selectedElements.length === 0) {
      setNotice({ type: 'err', text: 'Select at least one Marketing Element before simulating.' });
      return;
    }
    if (over) {
      setNotice({ type: 'err', text: `Total budget exceeds the GH₵${ceiling.toLocaleString()} quarterly ceiling. Reduce allocations.` });
      return;
    }
    if (budget <= 0) {
      setNotice({ type: 'err', text: 'Select at least one marketing activity and allocate budget before simulating.' });
      return;
    }
    if (!String(roundDecisions.rationale || '').trim()) {
      setNotice({ type: 'err', text: `Please add a rationale note explaining why you allocated these amounts before advancing from Quarter ${q} (Q${q}).` });
      return;
    }

    if (isMultiplayer && room?.code) {
      setMpBusy(true);
      setNotice(null);
      try {
        const d = await api(`/rooms/${room.code}/submit`, {
          method: 'POST',
          body: { roundDecisions },
        });
        syncRoomToState(d.room, room);
        if (!d.resolved) {
          setNotice({
            type: 'ok',
            text: `Quarter ${q} (Q${q}) decisions submitted! Waiting for the other team(s) to submit…`,
          });
        }
      } catch (e) {
        setNotice({ type: 'err', text: e.message || 'Could not submit team decisions.' });
      } finally {
        setMpBusy(false);
      }
      return;
    }

    const n = q;
    setSimulating(n);
    setTimeout(() => {
      const next = executeAcplQuarter(state, maxQ, distractorElements);
      const result = next.roundsHistory[next.roundsHistory.length - 1];
      setSimulating(null);
      setReveal(result);
      commit(next, {
        type: 'ok',
        text:
          n >= maxQ
            ? `Final Quarter ${n} (Q${n}) simulated! All ${maxQ} quarters are now complete.`
            : `Quarter ${n} (Q${n}) simulated! Quarter ${n + 1} (Q${n + 1}) is ready for fresh decisions.`,
      });
    }, 5000);
  };

  const simulated = roundsHistory.filter((r) => r.round > 0);
  const revealPrev = reveal ? roundsHistory.find((r) => r.round === reveal.round - 1) : null;
  const renderDelta = (curVal, prevVal, higherIsBetter = true, onDark = false) => {
    if (prevVal === undefined || prevVal === null) return null;
    const cur = Number(curVal);
    const prev = Number(prevVal);
    if (!Number.isFinite(cur) || !Number.isFinite(prev) || Math.abs(cur - prev) < 1e-6) return null;
    const wentUp = cur > prev;
    const improved = higherIsBetter ? wentUp : !wentUp;
    const color = onDark
      ? improved ? '#4ade80' : '#f87171'
      : improved ? '#16a34a' : '#dc2626';
    return (
      <span
        title={`${improved ? 'Improved' : 'Declined'} from ${prev.toLocaleString()}`}
        style={{
          marginLeft: 6,
          fontSize: 11,
          fontWeight: 800,
          color,
          display: 'inline-flex',
          alignItems: 'center',
        }}
        aria-label={improved ? 'Improved' : 'Declined'}
      >
        {wentUp ? '▲' : '▼'}
      </span>
    );
  };
  const liveMoves = extractRoundMoves(
    {
      departmentBudgets: roundDecisions.activityBudgets || {},
      activeInitiatives: roundDecisions.selectedChannels || [],
    },
    []
  );
  const donutMoves =
    liveMoves.totalSpend > 0
      ? liveMoves
      : simulated.length
        ? extractRoundMoves(simulated[simulated.length - 1], [])
        : liveMoves;
  const donutTitle =
    liveMoves.totalSpend > 0
      ? `Quarter ${q} (Q${q}) Live Budget Allocation`
      : simulated.length
        ? `Quarter ${simulated[simulated.length - 1].round} (Q${simulated[simulated.length - 1].round}) Budget Allocation`
        : 'Budget Allocation Breakdown';

  const charts = {
    allocation: { title: donutTitle, svg: buildAllocationDonutSvg(donutMoves) },
    marketShare: { title: 'Market Share (%)', svg: buildMarketShareChartSvg(roundsHistory) },
    cac: { title: 'Customer Acquisition Cost (CAC)', svg: buildCacChartSvg(roundsHistory) },
    retention: { title: 'Retention Rate (%)', svg: buildRetentionRateChartSvg(roundsHistory) },
    customers: { title: 'Active Customers per Quarter', svg: buildCustomersChartSvg(roundsHistory) },
    clv: { title: 'Customer Lifetime Value (CLV)', svg: buildClvChartSvg(roundsHistory) },
    revenue: { title: 'Total Revenue (GH₵M)', svg: buildRevenueChartSvg(roundsHistory) },
    profit: { title: 'Net Profit (GH₵M)', svg: buildNetProfitChartSvg(roundsHistory) },
  };

  return (
    <div className="dg-root">
      {/* Solo vs Live Multiplayer Mode Switcher */}
      <div className="card" style={{ paddingBottom: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: isMultiplayer ? 14 : 0 }}>
          <div>
            <span className="tag">Session Mode</span>
            <h3 style={{ margin: '6px 0 2px' }}>Play Solo or Live Multiplayer</h3>
            <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
              Compete in a live shared-market room with 2–6 teams and compare all teams&apos; results every quarter.
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className={`btn ${!isMultiplayer ? 'accent' : 'light'}`}
              onClick={() => setPlayMode('solo')}
            >
              👤 Solo Mode
            </button>
            <button
              type="button"
              className={`btn ${isMultiplayer ? 'accent' : 'light'}`}
              onClick={() => setPlayMode('multiplayer')}
            >
              👥 Multiplayer Live Session
            </button>
          </div>
        </div>

        {isMultiplayer && !room && (
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <h4 style={{ margin: '0 0 8px' }}>Host a Live Room</h4>
              <label style={{ marginTop: 0 }}>Number of Teams</label>
              <div className="row" style={{ gap: 6, marginBottom: 10 }}>
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    className={`btn ${mpTeamCount === cnt ? 'accent' : 'light'}`}
                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                    onClick={() => setMpTeamCount(cnt)}
                  >
                    {cnt} Teams
                  </button>
                ))}
              </div>
              <label>Your Team Name</label>
              <input
                value={mpTeamName}
                onChange={(e) => setMpTeamName(e.target.value)}
                placeholder="e.g. Team Alpha"
                style={{ marginBottom: 10 }}
              />
              <button type="button" className="btn accent" disabled={mpBusy} onClick={handleCreateRoom} style={{ width: '100%', justifyContent: 'center' }}>
                {mpBusy ? 'Creating Room…' : `Create ${mpTeamCount}-Team Live Room`}
              </button>
            </div>

            <div className="sub" style={{ marginTop: 0 }}>
              <h4 style={{ margin: '0 0 8px' }}>Join a Live Room</h4>
              <label style={{ marginTop: 0 }}>Room Code</label>
              <input
                value={mpJoinCode}
                onChange={(e) => setMpJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. BAO-4821"
                style={{ marginBottom: 10, fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase' }}
              />
              <label>Your Team Name</label>
              <input
                value={mpTeamName}
                onChange={(e) => setMpTeamName(e.target.value)}
                placeholder="e.g. Team Beta"
                style={{ marginBottom: 10 }}
              />
              <button type="button" className="btn" disabled={mpBusy} onClick={handleJoinRoom} style={{ width: '100%', justifyContent: 'center' }}>
                {mpBusy ? 'Joining…' : 'Join Live Session'}
              </button>
            </div>
          </div>
        )}

        {isMultiplayer && mpError && (
          <div className="err" style={{ marginTop: 10, fontSize: 13 }}>{mpError}</div>
        )}

        {isMultiplayer && room && (
          <div className="sub" style={{ marginTop: 0 }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                <span className="tag good" style={{ fontFamily: 'monospace', fontSize: 13, marginRight: 0 }}>
                  Room: {room.code}
                </span>
                <button
                  type="button"
                  className="btn light"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(room.code);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1500);
                  }}
                >
                  {copiedCode ? 'Copied!' : 'Copy Code'}
                </button>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  {room.teamCount} Teams · {room.status === 'LOBBY' ? 'Waiting in Lobby' : room.status === 'COMPLETED' ? 'Completed' : `Quarter ${room.currentRound} of ${room.maxQuarters}`}
                </span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {room.isHost && room.status === 'LOBBY' && (
                  <button type="button" className="btn accent" style={{ padding: '5px 12px', fontSize: 12 }} disabled={mpBusy} onClick={handleStartRoom}>
                    Start Live Session →
                  </button>
                )}
                {room.isHost && room.status === 'ACTIVE' && (
                  <button type="button" className="btn light" style={{ padding: '5px 12px', fontSize: 12 }} disabled={mpBusy} onClick={handleAdvanceRoom}>
                    Force Resolve Q{room.currentRound}
                  </button>
                )}
                {room.isHost && (
                  <button type="button" className="btn light" style={{ padding: '5px 10px', fontSize: 12 }} disabled={mpBusy} onClick={handleResetRoom}>
                    Reset Room
                  </button>
                )}
                <button type="button" className="btn danger" style={{ padding: '5px 10px', fontSize: 12 }} onClick={handleLeaveRoom}>
                  Leave Room
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
              {(room.teams || []).map((t) => (
                <div
                  key={t.slot}
                  style={{
                    padding: '8px 11px',
                    borderRadius: 10,
                    border: `1.5px solid ${t.isMine ? '#1b4d2e' : 'var(--line)'}`,
                    background: t.isMine ? 'rgba(105, 158, 52, 0.1)' : 'var(--surface)',
                  }}
                >
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: 13 }}>{t.name}</b>
                    {t.isMine && <span className="tag good" style={{ fontSize: 10, padding: '1px 6px', marginRight: 0 }}>You</span>}
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>
                    {!t.userId
                      ? 'Open slot — share room code'
                      : room.status === 'LOBBY'
                      ? `✓ Joined (${t.userName})`
                      : t.hasSubmitted
                      ? `✓ Submitted Q${room.currentRound}`
                      : `⏳ Deciding Q${room.currentRound}…`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {isMultiplayer && room && <AcplMultiplayerResults room={room} />}

      {simulating !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="dg-sim-overlay" role="status" aria-live="polite">
            <div className="dg-sim-modal">
              <div className="dg-radar" aria-hidden="true">📊</div>
              <h3 style={{ margin: '0 0 6px', fontSize: 20 }}>Simulating Quarter {simulating} (Q{simulating})…</h3>
              <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
                Processing competitor response, acquisition, retention and profitability outcomes.
              </p>
              <div className="dg-sim-progress" aria-hidden="true"><i /></div>
            </div>
          </div>,
          document.body
        )}

      {reveal && (
        <div className="dg-reveal-banner">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
                Quarter {reveal.round} (Q{reveal.round}) Complete
              </span>
              <h3 style={{ margin: '6px 0 0', color: '#fff', fontSize: 18 }}>
                Quarter {reveal.round} (Q{reveal.round}) Results
              </h3>
            </div>
            <button type="button" className="btn light" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setReveal(null)}>
              Dismiss
            </button>
          </div>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
            {[
              ['Net Profit', `GH₵${Number(reveal.netProfit || 0).toLocaleString()}`, renderDelta(reveal.netProfit, revealPrev?.netProfit, true, true)],
              ['Total Revenue', `GH₵${Number(reveal.revenue || 0).toLocaleString()}`, renderDelta(reveal.revenue, revealPrev?.revenue, true, true)],
              ['Market Share', `${reveal.marketShare}%`, renderDelta(reveal.marketShare, revealPrev?.marketShare, true, true)],
              ['Retention Rate', `${reveal.retentionRate}%`, renderDelta(reveal.retentionRate, revealPrev?.retentionRate, true, true)],
              ['Active Customers', Number(reveal.activeCustomers || 0).toLocaleString(), renderDelta(reveal.activeCustomers, revealPrev?.activeCustomers, true, true)],
              ...(reveal.elementAudit
                ? [['Element Score', `${reveal.elementAudit.elementScore}% (${reveal.elementAudit.wrongElements.length} distractor${reveal.elementAudit.wrongElements.length === 1 ? '' : 's'})`, null]]
                : []),
            ].map(([lbl, val, delta]) => (
              <div key={lbl} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 12, padding: '9px 12px' }}>
                <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#cbd5e1', fontWeight: 700 }}>{lbl}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginTop: 2, display: 'flex', alignItems: 'center' }}>
                  <span>{val}</span>
                  {delta}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Business Case Brief */}
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <span className="tag">Business Case</span>
            <h2 style={{ margin: '6px 0 0' }}>Akwaaba Consumer Products Ltd. (ACPL)</h2>
          </div>
          <button
            type="button"
            className="btn light"
            style={{ padding: '4px 12px', fontSize: 12 }}
            onClick={() => setShowCaseBrief((v) => !v)}
          >
            {showCaseBrief ? 'Hide Case Brief' : 'Show Case Brief'}
          </button>
        </div>

        {showCaseBrief && (
          <div style={{ marginTop: 12 }}>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, lineHeight: 1.6 }}>
              ACPL is a hypothetical Ghanaian FMCG company producing fruit-based beverages distributed through
              supermarkets, retail outlets, convenience stores and online channels. It faces price competition, changing
              preferences, rising acquisition costs and declining loyalty. The new marketing team must transition from
              transactional to relationship marketing without compromising sales, share or profitability.
            </p>

            <div style={{ overflowX: 'auto', marginBottom: 14 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px' }}>Baseline indicator</th>
                    <th style={{ padding: '8px 10px' }}>Volume</th>
                    <th style={{ padding: '8px 10px' }}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>Market sales volume / value</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>500,000 units</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>GHS 5,000,000</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>Company sales volume / value</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>80,000 units</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>GHS 800,000</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>Market share (volume / value)</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>16%</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>16%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
              {[
                ['Selling price', 'GHS 10'],
                ['Variable unit cost', 'GHS 6'],
                ['Active customer accounts', '1,350'],
                ['Quarterly marketing budget', 'GHS 100,000'],
                ['Distribution outlets', '150'],
                ['Major competitors', '4'],
              ].map(([label, val]) => (
                <div key={label} className="sub" style={{ marginTop: 0, padding: '9px 12px' }}>
                  <div className="muted" style={{ fontSize: 11.5 }}>{label}</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 14, marginTop: 2 }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quarter briefing */}
      <div className="card dg-card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div className="grow">
            <span className="tag">
              {isComplete ? `Completed (${completed}/${maxQ} Quarters)` : `Quarter ${q} of ${maxQ} (Q${q})`}
            </span>
            <h2 style={{ marginTop: 6 }}>
              {isComplete ? `All ${maxQ} Quarters Completed` : `Quarter ${q} (Q${q}) — ${qMeta.title}`}
            </h2>
            {!isComplete && (
              <>
                <p className="muted" style={{ margin: '0 0 6px', fontSize: 13 }}><b>Objective:</b> {qMeta.objective}</p>
                <p className="muted" style={{ margin: '0 0 6px', fontSize: 13 }}><b>Challenge:</b> {qMeta.challenge}</p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--warn)' }}><b>⚠ {qMeta.externalEvent}</b></p>
              </>
            )}
            {isComplete && (
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Review your performance visualisations, download your Decision Report (PDF), or proceed to Executive Memo &amp; Submit.
              </p>
            )}
          </div>
          {(!isComplete || !readOnly) && (
            <div style={{ minWidth: isComplete ? undefined : 190 }}>
              {!isComplete && (
                <>
                  <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Quarterly Budget</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 17, color: over ? 'var(--bad)' : 'var(--forest)' }}>
                    GH₵{budget.toLocaleString()} / GH₵{ceiling.toLocaleString()}
                  </div>
                </>
              )}
              {!readOnly && (
                <div className="row" style={{ gap: 6, marginTop: isComplete ? 0 : 6 }}>
                  {!isComplete && (
                    <button type="button" className="btn danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => commit(resetAcplBudget(state))}>
                      Reset to GH₵0
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn light"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={handleResetGame}
                    title="Reset Level 2 simulation back to Quarter 1 (Q1) with GH₵0 allocations"
                  >
                    Reset Game
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {!isComplete && (
          <>
            <div className="row" style={{ gap: 6, marginTop: 10 }}>
              {qMeta.focusMetrics.map((m) => (
                <span key={m} className="tag" style={{ textTransform: 'none', letterSpacing: 0 }}>{m}</span>
              ))}
            </div>
            <div style={{ marginTop: 14, width: '100%', height: 10, borderRadius: 99, background: 'var(--line)', overflow: 'hidden' }}>
              <div
                className="dg-budget-fill"
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 99,
                  background: over ? 'linear-gradient(90deg,#dc2626,#ef4444)' : 'linear-gradient(90deg,#1b4d2e,#699e34)',
                }}
              />
            </div>
            {over && (
              <div className="err" style={{ fontSize: 13 }}>
                Budget exceeded by GH₵{(budget - ceiling).toLocaleString()}. Reduce allocations before simulating.
              </div>
            )}
          </>
        )}
        {notice && (
          <div className={notice.type === 'err' ? 'err' : 'ok'} style={{ fontSize: 13, marginTop: 8 }}>{notice.text}</div>
        )}
      </div>

      {!isComplete && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <span className="tag">Business Case · ACPL</span>
              <h3 style={{ margin: '6px 0 2px' }}>Akwaaba Consumer Products Ltd. — Case Data &amp; Questions</h3>
              <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                Baseline: Market {ACPL_BASELINE.marketVolume.toLocaleString()} units (GH₵{ACPL_BASELINE.marketValue.toLocaleString()}) · ACPL {ACPL_BASELINE.companyVolume.toLocaleString()} units (GH₵{ACPL_BASELINE.revenue.toLocaleString()}) · Price GH₵{ACPL_BASELINE.sellingPrice} · Variable Cost GH₵{ACPL_BASELINE.variableCost} · {ACPL_BASELINE.activeCustomers.toLocaleString()} accounts · {ACPL_BASELINE.outlets} outlets.
              </p>
            </div>
            {onOpenCalculator && (
              <button
                type="button"
                className="btn light"
                style={{ padding: '6px 12px', fontSize: 12.5, whiteSpace: 'nowrap' }}
                onClick={onOpenCalculator}
              >
                🧮 Calculator
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' }}>
            {caseQuestions.map((cq, idx) => {
              const val = roundDecisions.caseAnswers?.[cq.id] ?? '';
              const ver = roundDecisions.caseVerified?.[cq.id];
              const wbKey = `acpl_case_${cq.id}`;
              const hasWork = Array.isArray(workings?.[wbKey]) && workings[wbKey].some((pg) =>
                Array.isArray(pg) ? pg.length > 0 : (pg?.strokes?.length > 0 || Boolean(pg?.text?.trim()))
              );
              return (
                <div key={cq.id} className={`sub ${ver ? (ver.isCorrect ? 'correct' : 'wrong') : ''}`} style={{ marginTop: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>Q{q}.{idx + 1} — {cq.label}</div>
                  <p className="muted" style={{ margin: '0 0 8px', fontSize: 12.5 }}>{cq.prompt}</p>
                  <div className="row" style={{ gap: 6 }}>
                    <input
                      className="grow"
                      inputMode="decimal"
                      disabled={readOnly}
                      value={val}
                      onChange={(e) => handleCaseAnswer(cq.id, e.target.value)}
                      placeholder={`Enter answer${cq.unit ? ` (${cq.unit})` : ''}…`}
                      style={{ padding: '7px 10px', fontSize: 13 }}
                    />
                    {!readOnly && (
                      <button type="button" className="btn light" style={{ padding: '6px 11px', fontSize: 12 }} onClick={() => verifyCaseQuestion(cq)}>
                        Verify
                      </button>
                    )}
                    {onOpenWorkbench && (
                      <button
                        type="button"
                        className="btn light"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() =>
                          onOpenWorkbench({
                            key: wbKey,
                            questionNumber: `Q${q}.${idx + 1}`,
                            questionTitle: cq.label,
                            questionPrompt: cq.prompt,
                            label: cq.label,
                            unit: cq.unit,
                            initialAnswer: val,
                            onApply: (nextVal) => handleCaseAnswer(cq.id, nextVal),
                          })
                        }
                      >
                        ✎ Working Sheet{hasWork ? ' ✓' : ''}
                      </button>
                    )}
                  </div>
                  {ver && (
                    <div style={{ marginTop: 6, fontSize: 12, fontWeight: 700 }} className={ver.isCorrect ? 'ok' : 'err'}>
                      {ver.isCorrect ? '✓ Correct' : '✗ Incorrect — check your working and try again.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!isComplete && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Step 1: Identify Marketing Elements (real + distractors) -> Step 2: Select Marketing Activities */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="acpl-step-panel">
              <div className="acpl-step-head">
                <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <span className="acpl-step-badge">1</span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15.5 }}>Identify Marketing Elements</h3>
                    <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
                      Select ONLY the true Marketing Elements for Quarter {q} (beware of non-marketing distractors).
                    </p>
                  </div>
                </div>
                <span className="tag" style={{ marginRight: 0, whiteSpace: 'nowrap' }}>
                  {selectedElements.length} selected
                </span>
              </div>

              <div className="acpl-tile-grid">
                {groups.map((g) => {
                  const on = selectedElements.includes(g.element);
                  return (
                    <button
                      key={g.element}
                      type="button"
                      disabled={readOnly}
                      onClick={() => commit(toggleAcplElement(state, g.element, distractorElements))}
                      className={`acpl-tile ${on ? 'is-on' : ''}`}
                      aria-pressed={on}
                    >
                      <span className="acpl-tile-box" aria-hidden="true">{on ? '✓' : ''}</span>
                      <span>{g.element}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="acpl-step-panel" style={{ marginBottom: 0 }}>
              <div className="acpl-step-head">
                <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <span className="acpl-step-badge">2</span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15.5 }}>Select Marketing Activities &amp; Allocate (GH₵)</h3>
                    <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
                      Pick activities under your chosen elements and allocate within GH₵{ceiling.toLocaleString()}.
                    </p>
                  </div>
                </div>
                <span className="tag" style={{ marginRight: 0, whiteSpace: 'nowrap' }}>
                  {roundDecisions.selectedActivities.length} active
                </span>
              </div>

              {activeGroups.length === 0 ? (
                <div className="acpl-group-card" style={{ textAlign: 'center', padding: 18 }}>
                  <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                    Select Marketing Elements in Step 1 above to reveal their activities.
                  </p>
                </div>
              ) : (
                activeGroups.map((g) => {
                  const pickedCount = g.activities.filter((a) => roundDecisions.selectedActivities.includes(a.key)).length;
                  return (
                    <div key={g.element} className="acpl-group-card">
                      <div className="acpl-group-head">
                        <strong style={{ fontSize: 13 }}>{g.element}</strong>
                        <span className="muted" style={{ fontSize: 11.5, fontWeight: 600 }}>
                          {pickedCount} / {g.activities.length} selected
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {g.activities.map((a) => {
                          const picked = roundDecisions.selectedActivities.includes(a.key);
                          const val = Number(roundDecisions.activityBudgets?.[a.key] || 0);
                          return (
                            <div
                              key={a.key}
                              style={{
                                borderRadius: 11,
                                border: `1.5px solid ${picked ? '#1b4d2e' : 'var(--line)'}`,
                                background: picked ? 'rgba(105, 158, 52, 0.08)' : 'var(--surface)',
                                overflow: 'hidden',
                              }}
                            >
                              <button
                                type="button"
                                disabled={readOnly}
                                onClick={() => commit(toggleAcplActivity(state, a.key))}
                                className={`acpl-tile ${picked ? 'is-on' : ''}`}
                                style={{ border: 'none', borderRadius: 0, background: 'transparent', boxShadow: 'none' }}
                                aria-pressed={picked}
                              >
                                <span className="acpl-tile-box" aria-hidden="true">{picked ? '✓' : ''}</span>
                                <span>{a.title}</span>
                              </button>
                              {picked && (
                                <div className="dg-item-enter" style={{ padding: '10px 12px 12px', borderTop: '1px dashed var(--line)', background: 'var(--surface)' }}>
                                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
                                    <span className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                                      Budget Allocation (GH₵)
                                    </span>
                                    <div className="row" style={{ gap: 6 }}>
                                      <input
                                        type="number"
                                        min={0}
                                        step={1000}
                                        disabled={readOnly}
                                        value={val}
                                        onChange={(e) => commit(setAcplActivityBudget(state, a.key, e.target.value))}
                                        style={{ width: 110, padding: '5px 8px', fontFamily: 'monospace', fontWeight: 700, fontSize: 13 }}
                                      />
                                      {!readOnly && (
                                        <button type="button" className="btn light" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => commit(toggleAcplActivity(state, a.key))}>
                                          Remove
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={ceiling}
                                    step={1000}
                                    disabled={readOnly}
                                    value={Math.min(val, ceiling)}
                                    onChange={(e) => commit(setAcplActivityBudget(state, a.key, e.target.value))}
                                    style={{ width: '100%', padding: 0, border: 'none', background: 'transparent', accentColor: '#1b4d2e' }}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right column: Quarter-specific levers */}
          <div className="card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              {stage === 2 && (
                <>
                  <h3 style={{ margin: 0 }}>Strategic Action Levers — Acquisition Channels</h3>
                  <p className="muted" style={{ margin: '2px 0 10px', fontSize: 13 }}>
                    A promotion company offers these channels. Select those worth investing in (their cost is added to your quarterly budget).
                  </p>
                  {ACPL_ACQUISITION_CHANNELS.map((ch) => {
                    const sel = roundDecisions.selectedChannels.includes(ch.id);
                    return (
                      <div
                        key={ch.id}
                        onClick={() => !readOnly && commit(toggleAcplChannel(state, ch.id))}
                        className={`sub dg-prog-card ${sel ? 'is-selected' : ''}`}
                        style={{ cursor: readOnly ? 'default' : 'pointer', display: 'flex', alignItems: 'flex-start', gap: 10 }}
                      >
                        <input type="checkbox" checked={sel} disabled={readOnly} onChange={() => { }} aria-label={ch.name} style={{ width: 18, height: 18, marginTop: 2, padding: 0, flex: '0 0 auto' }} />
                        <div style={{ flex: 1 }}>
                          <div className="row" style={{ justifyContent: 'space-between' }}>
                            <strong style={{ fontSize: 14 }}>{ch.name}</strong>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13 }}>+GH₵{ch.cost.toLocaleString()}</span>
                          </div>
                          <div style={{ marginTop: 6 }}><span className="tag good" style={{ textTransform: 'none', letterSpacing: 0 }}>{ch.impact}</span></div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {stage === 3 && (
                <>
                  <h3 style={{ margin: 0 }}>Customer Purchase Records — AIPT Analysis</h3>
                  <p className="muted" style={{ margin: '2px 0 10px', fontSize: 13 }}>
                    Calculate AIPT for Customers A, B and C over a 30-day observation period and choose relationship activities to retain them.
                  </p>
                  <div className="sub" style={{ marginTop: 0 }}>
                    <b>AIPT = (OP − BFP − ALP) / (N − 1)</b>
                    <span className="muted" style={{ display: 'block', fontSize: 12, marginTop: 2 }}>Alternatively: AIPT = (LPD − FPD) / (N − 1)</span>
                  </div>
                  <div className="scroll">
                    <table style={{ minWidth: 380 }}>
                      <thead>
                        <tr><th>Variable</th>{ACPL_Q3_CUSTOMERS.map((c) => <th key={c.name}>{c.name}</th>)}</tr>
                      </thead>
                      <tbody>
                        {[
                          ['Observation period (OP)', (c) => `${c.op} days`],
                          ['First purchase (FPD)', (c) => c.fpd],
                          ['Last purchase (LPD)', (c) => c.lpd],
                          ['Purchases (N)', (c) => c.n],
                          ['Days before first (BFP)', (c) => c.bfp],
                          ['Days after last (ALP)', (c) => c.alp],
                        ].map(([lbl, fn]) => (
                          <tr key={lbl}><td>{lbl}</td>{ACPL_Q3_CUSTOMERS.map((c) => <td key={c.name}>{fn(c)}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {(stage === 1 || stage === 4) && (
                <>
                  <h3 style={{ margin: 0 }}>{stage === 1 ? 'Marketing Analytics — Formulae' : 'Strategic Value — Formulae'}</h3>
                  <p className="muted" style={{ margin: '2px 0 10px', fontSize: 13 }}>
                    Use these metrics to judge the impact of your decisions after each quarter.
                  </p>
                  {(stage === 1
                    ? [
                      ['Market Share (MS) — Volume', 'Company sales volume ÷ market sales volume × 100'],
                      ['Market Share (MS) — Value', 'Company sales value ÷ market sales value × 100'],
                      ['Sales Growth (SG)', '(Current − previous sales) ÷ previous sales × 100'],
                      ['Gross profit', 'Revenue − cost of goods sold'],
                      ['Marketing expenditure ratio', 'Marketing expenditure ÷ revenue × 100'],
                    ]
                    : [
                      ['Survival Rate (SR)', 'Customers surviving ÷ starting customers'],
                      ['CLV', 'Margin × retention ÷ (1 + discount − retention) − CAC'],
                      ['Customer equity', 'Aggregate lifetime value of the customer portfolio'],
                    ]
                  ).map(([m, f]) => (
                    <div key={m} className="sub" style={{ marginTop: 8 }}>
                      <b>{m}</b>
                      <span className="muted" style={{ display: 'block', fontSize: 12.5 }}>{f}</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            {stage === 2 && (
              <div className="sub">
                <b>Analytics</b>
                <span className="muted" style={{ display: 'block', fontSize: 12.5 }}>
                  CAR = New customers ÷ prospect population × 100 · CAC = Acquisition expenditure ÷ new customers · Customer base growth = (End − start) ÷ start × 100
                </span>
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <label style={{ marginTop: 0 }}>
                Decision Rationale Note <span className="muted">(required before moving on)</span>
              </label>
              <textarea
                rows={3}
                disabled={readOnly}
                value={roundDecisions.rationale || ''}
                onChange={(e) => {
                  setNotice(null);
                  commit({ ...state, roundDecisions: { ...roundDecisions, rationale: e.target.value } });
                }}
                placeholder="Explain the rationale behind your decisions and why you allocated these amounts…"
                style={{ marginBottom: 10 }}
              />
              <button
                type="button"
                className="btn dg-sim-btn"
                style={{ width: '100%', justifyContent: 'center', padding: '12px 16px' }}
                disabled={effectiveReadOnly || over || simulating !== null || mpBusy || mpWaitingForOthers || (isMultiplayer && !room)}
                onClick={handleSimulate}
              >
                {mpWaitingForOthers
                  ? `✓ Submitted Q${q} — Waiting for other team(s)…`
                  : mpBusy
                  ? 'Submitting Team Decisions…'
                  : simulating !== null
                  ? `Simulating Quarter ${simulating} (Q${simulating})…`
                  : isMultiplayer
                  ? `Submit Team Decisions for Q${q} →`
                  : q >= maxQ
                  ? 'Simulate Final Quarter →'
                  : 'Simulate & Advance to Next Quarter →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI-Assisted Intro (shown only after submission, and in generated PDFs) */}
      {readOnly && completed > 0 && (
        <div className="card" style={{ borderLeft: '4px solid #699e34' }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span className="tag good">✨ AI-Assisted Intro</span>
            <button type="button" className="btn light" style={{ padding: '4px 10px', fontSize: 11.5 }} disabled={aiLoading} onClick={() => fetchAiIntro(state)}>
              {aiLoading ? 'Generating…' : '✨ Refresh AI Intro'}
            </button>
          </div>
          <h3 style={{ margin: '6px 0 10px' }}>{aiIntro.headline}</h3>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Rationale Notes</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{aiIntro.rationaleSummary}</p>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Decisions Taken</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{aiIntro.decisionsSummary}</p>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Resulting Outcomes</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{aiIntro.outcomesSummary}</p>
            </div>
          </div>
        </div>
      )}

      {/* Visualisation */}
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div>
            <span className="tag">Visualisations</span>
            <h3 style={{ margin: '6px 0 2px' }}>Performance Visualisation</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Drag any graph card (or use ← / →) to arrange them your way — saved uniquely for your account.
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {isCustomOrder && (
              <button type="button" className="btn light" onClick={() => updateOrder(DEFAULT_CHART_ORDER)} title="Restore default graph card order">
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
          <button type="button" className={`btn ${chartView === 'all' ? '' : 'light'}`} onClick={() => setChartView('all')}>
            All Graphs
          </button>
          {chartOrder.map((k) => (
            <button key={k} type="button" className={`btn ${chartView === k ? '' : 'light'}`} onClick={() => setChartView(k)}>
              {CHART_TAB_LABELS[k]}
            </button>
          ))}
        </div>

        {chartView === 'all' ? (
          <div key={`all-${roundsHistory.length}`} className="dg-chart-wrap" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            {chartOrder.map((k, idx) => {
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
                  onDragLeave={() => dragOverKey === k && setDragOverKey(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    dropCard(k);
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
                  }}
                >
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <b style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span className="muted" style={{ fontSize: 12, userSelect: 'none' }} title="Drag to reorder">⋮⋮</span>
                      {charts[k].title}
                    </b>
                    <div className="row" style={{ gap: 4 }}>
                      <button type="button" className="btn light" disabled={idx === 0} onClick={() => moveCard(k, -1)} title="Move earlier" style={{ padding: '2px 7px', fontSize: 11, borderRadius: 6 }}>←</button>
                      <button type="button" className="btn light" disabled={idx === chartOrder.length - 1} onClick={() => moveCard(k, 1)} title="Move later" style={{ padding: '2px 7px', fontSize: 11, borderRadius: 6 }}>→</button>
                    </div>
                  </div>
                  <div dangerouslySetInnerHTML={{ __html: charts[k].svg }} />
                </div>
              );
            })}
          </div>
        ) : (
          <div key={`${chartView}-${roundsHistory.length}`} className="sub dg-chart-wrap" style={{ marginTop: 0 }}>
            <b style={{ display: 'block', marginBottom: 8 }}>{charts[chartView]?.title}</b>
            <div dangerouslySetInnerHTML={{ __html: charts[chartView]?.svg || '' }} />
          </div>
        )}
      </div>

      {/* Quarter-by-quarter moves & outcomes */}
      <div className="card">
        <h3 style={{ margin: 0 }}>Quarter-by-Quarter Decisions Taken (Moves) &amp; Resulting Outcomes</h3>
        <p className="muted" style={{ margin: '2px 0 14px', fontSize: 13 }}>
          Every marketing activity, acquisition channel and financial outcome per quarter.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {roundsHistory.map((r, rIdx) => {
            const m = extractRoundMoves(r, []);
            const base = r.round === 0;
            const prevR = !base && rIdx > 0 ? roundsHistory[rIdx - 1] : null;
            const profit = Number(r.netProfit || 0);
            return (
              <div key={r.round} className="dg-round-card" style={{ border: '1px solid var(--line)', borderRadius: 16, background: 'var(--surface)', padding: 16 }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, marginBottom: 12, borderBottom: '1px solid var(--line)' }}>
                  <b style={{ fontSize: 14 }}>{base ? 'Baseline' : `Quarter ${r.round} (Q${r.round})`}</b>
                  {!base && (
                    <span className="muted" style={{ fontSize: 12 }}>
                      Budget Utilised: <b style={{ fontFamily: 'monospace', color: 'var(--ink)' }}>GH₵{m.totalSpend.toLocaleString()}</b>
                    </span>
                  )}
                </div>
                <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', alignItems: 'start' }}>
                  <div className="dg-moves-box" style={{ background: 'var(--surface-muted)', border: '1px solid var(--line)', borderRadius: 12, padding: '10px 12px' }}>
                    <div className="muted" style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                      Decisions Taken (Moves)
                    </div>
                    {base ? (
                      <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>Starting benchmark before Quarter 1 (Q1) decisions.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {m.departments.map((d) => (
                          <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, paddingBottom: 4, borderBottom: '1px dashed var(--line)' }}>
                            <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{d.title}</span>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--ink)', whiteSpace: 'nowrap' }}>GH₵{d.amount.toLocaleString()}</span>
                          </div>
                        ))}
                        {m.programmes.map((p) => (
                          <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, padding: '4px 8px', borderRadius: 8, background: 'var(--accent-soft)', color: 'var(--accent-ink)' }}>
                            <span style={{ fontWeight: 600 }}>Channel: {p.name}</span>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>GH₵{Number(p.cost || 0).toLocaleString()}</span>
                          </div>
                        ))}
                        {r.elementAudit && (
                          <div style={{ marginTop: 4, fontSize: 11.5, color: r.elementAudit.wrongElements?.length ? 'var(--bad)' : 'var(--forest2)' }}>
                            <strong>Elements Score:</strong> {r.elementAudit.elementScore}% ({r.elementAudit.correctElements?.length || 0} correct
                            {r.elementAudit.wrongElements?.length ? ` · ${r.elementAudit.wrongElements.length} distractor(s): ${r.elementAudit.wrongElements.join(', ')}` : ''}
                            {r.elementAudit.missedElements?.length ? ` · Missed: ${r.elementAudit.missedElements.join(', ')}` : ''})
                          </div>
                        )}
                        {r.rationale && (
                          <div style={{ marginTop: 6, paddingTop: 8, borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
                            <strong style={{ color: 'var(--ink)' }}>Rationale:</strong> {r.rationale}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))' }}>
                    {[
                      ['Revenue', `GH₵${Number(r.revenue || 0).toLocaleString()}`, 'var(--ink)', r.revenue, prevR?.revenue, true],
                      ['Market Share', `${r.marketShare}%`, 'var(--accent)', r.marketShare, prevR?.marketShare, true],
                      ['Sales Growth', `${r.salesGrowth ?? 0}%`, 'var(--ink)', r.salesGrowth, prevR?.salesGrowth, true],
                      ['New Customers', Number(r.newCustomers || 0).toLocaleString(), 'var(--ink)', r.newCustomers, prevR?.newCustomers, true],
                      ['CAC', `GH₵${r.cac}`, !base && prevR && Number(r.cac) < Number(prevR.cac) ? 'var(--forest2)' : !base && prevR && Number(r.cac) > Number(prevR.cac) ? 'var(--bad)' : 'var(--ink)', r.cac, prevR?.cac, false],
                      ['Retention', `${r.retentionRate}%`, 'var(--forest2)', r.retentionRate, prevR?.retentionRate, true],
                      ['Defection', `${r.defectionRate ?? 0}%`, !base && prevR && Number(r.defectionRate) < Number(prevR.defectionRate) ? 'var(--forest2)' : !base && prevR && Number(r.defectionRate) > Number(prevR.defectionRate) ? 'var(--bad)' : 'var(--ink)', r.defectionRate, prevR?.defectionRate, false],
                      ['AIPT', `${r.aipt ?? 0} days`, !base && prevR && Number(r.aipt) < Number(prevR.aipt) ? 'var(--forest2)' : !base && prevR && Number(r.aipt) > Number(prevR.aipt) ? 'var(--bad)' : 'var(--ink)', r.aipt, prevR?.aipt, false],
                      ['P(Active)', `${r.pActive ?? 0}`, 'var(--ink)', r.pActive, prevR?.pActive, true],
                      ['Survival Rate', `${r.survivalRate ?? 0}`, 'var(--ink)', r.survivalRate, prevR?.survivalRate, true],
                      ['CLV', `GH₵${Number(r.clv || 0).toLocaleString()}`, 'var(--ink)', r.clv, prevR?.clv, true],
                      ['Customer Equity', `GH₵${Number(r.customerEquity || 0).toLocaleString()}`, 'var(--ink)', r.customerEquity, prevR?.customerEquity, true],
                      ['Active Customers', Number(r.activeCustomers || 0).toLocaleString(), 'var(--ink)', r.activeCustomers, prevR?.activeCustomers, true],
                      ['Net Profit', `GH₵${profit.toLocaleString()}`, profit >= 0 ? 'var(--forest2)' : 'var(--bad)', r.netProfit, prevR?.netProfit, true],
                    ].map(([lbl, val, col, curNum, prevNum, higherIsBetter]) => (
                      <div key={lbl} className="dg-outcome-tile" style={{ background: 'var(--surface-muted)', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px' }}>
                        <div className="muted" style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{lbl}</div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: col, fontFamily: 'monospace', marginTop: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                          <span>{val}</span>
                          {!base && renderDelta(curNum, prevNum, higherIsBetter, false)}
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
    </div>
  );
}
