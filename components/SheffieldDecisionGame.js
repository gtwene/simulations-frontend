'use client';

import { useMemo, useState } from 'react';
import SheffieldReportCharts from './SheffieldReportCharts';
import DecisionScene3D from './DecisionScene3D';
import InteractiveBasket3D from './InteractiveBasket3D';
import {
  SHEFFIELD_STAGES,
  RECALL_CHALLENGES,
  G1_ELEMENTS,
  G1_QUESTIONS,
  G2_INDICATORS,
  G3_FORCES_BANK,
  G3_INDICATORS,
  G3_BENCHMARKS,
  G4_SWOT_CARDS,
  G4_TOWS_OPTIONS,
  G5_BCG_BRANDS,
  G6_ENTRY_MODES,
  G6_SEGMENT_VARS,
  G7_4PS_DECISIONS,
  G7_4CS_PAIRS,
  G7_DEFAULT_BUDGET,
  G8_GANTT_ACTIVITIES,
  G8_RACI,
  G9_ANALYTICS_QUESTIONS,
  initialSheffieldState,
  calcCurrencyShock,
  evaluateSheffieldGame,
} from '../lib/sheffieldGameData';

const CONFETTI_COLORS = ['#7c3aed', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#22d3ee'];

let sharedAudioCtx = null;

function playGameSfx(type, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const tone = (freq, start, dur, wave = 'sine', gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(gainVal, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur);
    };
    if (type === 'click') {
      tone(520, 0, 0.06, 'triangle', 0.05);
    } else if (type === 'win') {
      tone(523.25, 0, 0.11, 'triangle', 0.09);
      tone(659.25, 0.08, 0.12, 'triangle', 0.09);
      tone(783.99, 0.16, 0.18, 'triangle', 0.1);
    } else if (type === 'levelup') {
      tone(440, 0, 0.09, 'triangle', 0.08);
      tone(554.37, 0.08, 0.09, 'triangle', 0.08);
      tone(659.25, 0.16, 0.09, 'triangle', 0.09);
      tone(880, 0.24, 0.24, 'triangle', 0.11);
    } else if (type === 'error') {
      tone(210, 0, 0.14, 'sawtooth', 0.05);
      tone(175, 0.1, 0.16, 'sawtooth', 0.05);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

function getRankTitle(score) {
  if (score >= 80) return '🏆 Boardroom Master';
  if (score >= 55) return '🚀 Senior Director';
  if (score >= 25) return '🧭 Market Strategist';
  return '🎯 Junior Analyst';
}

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

function ChipRow({ options, value, onSelect, checked, expected, readOnly, seedKey = 'default' }) {
  const shuffled = useMemo(() => seededShuffle(options, seedKey), [options, seedKey]);
  return (
    <div className="sb-chip-group">
      {shuffled.map((opt) => {
        const optVal = typeof opt === 'string' ? opt : opt.value;
        const optLabel = typeof opt === 'string' ? opt : opt.label;
        const isActive = value === optVal;
        const isRight = Array.isArray(expected) ? expected.includes(optVal) : expected === optVal;
        let cls = 'sb-chip';
        if (checked && isActive) {
          cls += isRight ? ' is-correct' : ' is-wrong';
        } else if (isActive) {
          cls += ' is-active';
        }
        return (
          <button
            key={optVal}
            type="button"
            disabled={readOnly}
            className={cls}
            onClick={() => onSelect(optVal)}
          >
            {checked && isActive ? (isRight ? '✓ ' : '✗ ') : ''}
            {optLabel}
          </button>
        );
      })}
    </div>
  );
}

function RecallBlock({ id, state, onUpdate, readOnly, onReward, soundOn, customOverride }) {
  const baseCfg = RECALL_CHALLENGES[id];
  const cfg = customOverride ? { ...baseCfg, ...customOverride } : baseCfg;
  const rec = state || { input: '', hintsUsed: 0, submitted: false, score: 0 };
  const [shake, setShake] = useState(false);

  const checkAnswer = (overrideText) => {
    const raw = (overrideText !== undefined ? overrideText : rec.input || '').trim().toLowerCase();
    if (!raw) {
      setShake(true);
      playGameSfx('error', soundOn);
      setTimeout(() => setShake(false), 380);
      return;
    }
    const isOk = cfg.accepted.some((acc) => raw === acc || raw.includes(acc));
    const pts = isOk ? Math.max(4, 10 - 2 * (rec.hintsUsed || 0)) : 0;
    if (!isOk) {
      setShake(true);
      playGameSfx('error', soundOn);
      setTimeout(() => setShake(false), 380);
    } else {
      onReward(`+${pts} XP · Recall Nailed!`, true);
    }
    onUpdate({
      ...rec,
      input: overrideText !== undefined ? overrideText : rec.input,
      submitted: true,
      isCorrect: isOk,
      score: pts,
    });
  };

  const revealHint = () => {
    if (readOnly || rec.hintsUsed >= 3) return;
    playGameSfx('click', soundOn);
    onUpdate({ ...rec, hintsUsed: (rec.hintsUsed || 0) + 1 });
  };

  const availablePts = Math.max(4, 10 - 2 * (rec.hintsUsed || 0));

  return (
    <div className={`sub sb-pop-in ${shake ? 'sb-shake' : ''}`} style={{ borderColor: rec.submitted ? (rec.isCorrect ? '#10b981' : '#f59e0b') : 'rgba(124,58,237,0.3)' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span className="tag" style={{ marginRight: 0 }}>⚡ Active Recall Challenge</span>
        <span className="tag gold" style={{ marginRight: 0 }}>
          {rec.submitted && rec.isCorrect ? `★ Earned ${rec.score}/10 XP` : `Reward: ${availablePts}/10 XP`}
        </span>
      </div>
      <p style={{ margin: '0 0 10px', fontWeight: 600 }}>{cfg.prompt}</p>

      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          disabled={readOnly}
          value={rec.input || ''}
          onChange={(e) => onUpdate({ ...rec, input: e.target.value, submitted: false })}
          onKeyDown={(e) => { if (e.key === 'Enter' && !readOnly) checkAnswer(); }}
          placeholder="Type the framework name from memory first..."
          style={{ flex: 1, minWidth: 220 }}
        />
        {!readOnly && (
          <>
            <button type="button" className="sb-game-btn" onClick={() => checkAnswer()}>
              ⚡ Verify Recall
            </button>
            {rec.hintsUsed < 3 && (
              <button type="button" className="btn light" onClick={revealHint}>
                💡 Hint {rec.hintsUsed + 1}/3 (−2 XP)
              </button>
            )}
          </>
        )}
      </div>

      {rec.hintsUsed > 0 && (
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {cfg.hints.slice(0, rec.hintsUsed).map((h, i) => (
            <div key={i} className="sb-pop-in" style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(124,58,237,0.09)', border: '1px solid rgba(124,58,237,0.24)', fontSize: 13 }}>
              <b>{h.label}:</b>{' '}
              {h.text ? (
                <span>{h.text}</span>
              ) : (
                <div className="row" style={{ gap: 6, marginTop: 6 }}>
                  {h.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={readOnly}
                      className={`sb-pill-btn ${rec.input === opt ? 'is-selected' : ''}`}
                      onClick={() => checkAnswer(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rec.submitted && (
        <div className="sb-pop-in" style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, background: rec.isCorrect ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.14)', fontSize: 13, fontWeight: 600 }}>
          {rec.isCorrect ? `🎉 ${cfg.feedbackCorrect}` : `⚠️ ${cfg.feedbackWrong}`}
        </div>
      )}
    </div>
  );
}

export default function SheffieldDecisionGame({
  value,
  onChange,
  readOnly = false,
  onOpenCalculator,
  studentName = '',
  studentId = '',
  customConfig = null,
}) {
  const st = useMemo(() => ({ ...initialSheffieldState(), ...(value || {}) }), [value]);
  const [stageKeyAnim, setStageKeyAnim] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [streak, setStreak] = useState(0);
  const [xpToast, setXpToast] = useState(null);
  const [confettiBurst, setConfettiBurst] = useState(0);

  const triggerReward = (label, celebrate = false) => {
    setStreak((s) => s + 1);
    setXpToast({ id: Date.now(), label });
    if (celebrate) {
      setConfettiBurst((c) => c + 1);
      playGameSfx('win', soundOn);
    } else {
      playGameSfx('click', soundOn);
    }
    setTimeout(() => setXpToast(null), 1300);
  };

  const patch = (updater) => {
    if (readOnly || !onChange) return;
    const next = typeof updater === 'function' ? updater(st) : { ...st, ...updater };
    onChange(next);
  };

  const tapChip = (updater) => {
    playGameSfx('click', soundOn);
    patch(updater);
  };

  const goToStage = (n) => {
    playGameSfx('click', soundOn);
    setStageKeyAnim((k) => k + 1);
    patch({ stage: n, showDashboard: false });
  };

  const completeAndNext = (stageNum) => {
    const completed = Array.from(new Set([...(st.completedStages || []), stageNum]));
    setStageKeyAnim((k) => k + 1);
    setConfettiBurst((c) => c + 1);
    playGameSfx('levelup', soundOn);
    setXpToast({ id: Date.now(), label: stageNum >= 9 ? '🏆 Mission Complete!' : `⚡ Stage ${stageNum} Cleared!` });
    setTimeout(() => setXpToast(null), 1400);
    if (stageNum >= 9) {
      patch({ completedStages: completed, showDashboard: true });
    } else {
      patch({ completedStages: completed, stage: stageNum + 1, showDashboard: false });
    }
  };

  const evalRes = useMemo(() => evaluateSheffieldGame(st), [st]);
  const baseStageMeta = SHEFFIELD_STAGES.find((s) => s.id === st.stage) || SHEFFIELD_STAGES[0];
  const stageOv = customConfig?.stageOverrides?.[baseStageMeta.id];
  const activeStageMeta = stageOv?.title ? { ...baseStageMeta, title: stageOv.title } : baseStageMeta;
  const recallOv = customConfig?.recallOverrides || {};
  const progressPct = Math.round(((st.completedStages?.length || 0) / 9) * 100);

  const shock = calcCurrencyShock(st.g9?.fxIncreasePct ?? 15, st.g9?.sellingPrice ?? 15);
  const budget = st.g7?.budget || G7_DEFAULT_BUDGET;
  const budgetTotal = Object.values(budget).reduce((acc, v) => acc + Number(v || 0), 0);
  const playerSeed = `${studentId || studentName || 'sb'}-a${st.attempts || 1}`;
  const g1Elements = useMemo(() => seededShuffle(G1_ELEMENTS, `${playerSeed}-g1e`), [playerSeed]);
  const g1Questions = useMemo(() => seededShuffle(G1_QUESTIONS, `${playerSeed}-g1q`), [playerSeed]);
  const g3Forces = useMemo(() => seededShuffle(G3_FORCES_BANK, `${playerSeed}-g3f`), [playerSeed]);

  return (
    <div>
      {/* Floating XP Toast */}
      {xpToast && <div key={xpToast.id} className="sb-xp-toast">{xpToast.label}</div>}

      {/* Confetti Particle Burst */}
      {confettiBurst > 0 && (
        <div key={confettiBurst} className="sb-confetti-wrap">
          {Array.from({ length: 18 }, (_, i) => {
            const angle = (i / 18) * Math.PI * 2;
            const dist = 50 + (i % 4) * 32;
            const x = Math.round(Math.cos(angle) * dist);
            const y = Math.round(Math.sin(angle) * dist * 0.6);
            return (
              <span
                key={i}
                className="sb-confetti-piece"
                style={{
                  left: x,
                  top: y,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 5) * 0.04}s`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* ==================== ARCADE COMMAND CENTER HUD ==================== */}
      <div className="sb-hud">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, position: 'relative' }}>
          <div>
            <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(16,185,129,0.22)', border: '1px solid rgba(16,185,129,0.45)', fontSize: 11, fontWeight: 800 }}>
                EXPERT MISSION · GHANA ENTRY
              </span>
              <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(245,158,11,0.22)', border: '1px solid rgba(245,158,11,0.45)', fontSize: 11, fontWeight: 800 }}>
                {getRankTitle(evalRes.totalScore)}
              </span>
              {streak > 0 && (
                <span className="sb-pop-in" style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(239,68,68,0.28)', border: '1px solid rgba(248,113,113,0.5)', fontSize: 11, fontWeight: 800 }}>
                  🔥 {streak}x Combo
                </span>
              )}
            </div>
            <h2 style={{ margin: '2px 0 4px', color: '#fff' }}>Sheffield Brew Co. Ltd — Boardroom Quest</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1' }}>
              Role: <b style={{ color: '#fff' }}>International Marketing Director</b>
              {studentName ? ` · ${studentName}` : ''}
              {studentId ? ` (${studentId})` : ''} · Attempt #{st.attempts || 1}
            </p>
          </div>

          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <div className="sb-hud-stat" style={{ textAlign: 'right' }}>
              <small style={{ display: 'block', fontSize: 10, letterSpacing: '0.06em', color: '#94a3b8' }}>TOTAL XP</small>
              <strong style={{ fontSize: 22, color: '#34d399' }}>{evalRes.totalScore} / 100</strong>
            </div>
            <button type="button" className="sb-hud-btn" onClick={() => setSoundOn((s) => !s)} title="Toggle Game Sound Effects">
              {soundOn ? '🔊 SFX' : '🔇 Muted'}
            </button>
            <button type="button" className="sb-hud-btn" onClick={() => { playGameSfx('click', soundOn); patch({ showDashboard: !st.showDashboard }); }}>
              {st.showDashboard ? '🎮 Resume' : '📊 Report'}
            </button>
            {!readOnly && (
              <button
                type="button"
                className="sb-hud-btn"
                onClick={() => {
                  if (window.confirm('Start a new attempt? Your attempt counter will increment so you can beat your previous score.')) {
                    const fresh = initialSheffieldState();
                    fresh.attempts = (st.attempts || 1) + 1;
                    setStreak(0);
                    onChange(fresh);
                  }
                }}
              >
                ↻ Retry
              </button>
            )}
          </div>
        </div>

        {/* Animated XP Progress Bar */}
        <div style={{ marginTop: 14, position: 'relative' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: 12, marginBottom: 5, color: '#e2e8f0' }}>
            <span>Mission Progress: <b>{st.completedStages?.length || 0} / 9</b> Stages Cleared</span>
            <b>{progressPct}%</b>
          </div>
          <div className="sb-progress-track" style={{ background: 'rgba(255,255,255,0.14)' }}>
            <div className="sb-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* 9-Node Interactive Mission Map */}
        <div className="sb-mission-map" style={{ marginTop: 12, position: 'relative' }}>
          {SHEFFIELD_STAGES.map((s) => {
            const isActive = !st.showDashboard && st.stage === s.id;
            const isDone = (st.completedStages || []).includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className={`sb-node ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                style={{
                  background: isActive ? 'rgba(124, 58, 237, 0.35)' : isDone ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.45)',
                  color: '#fff',
                  borderColor: isActive ? '#a78bfa' : isDone ? '#34d399' : 'rgba(255,255,255,0.16)',
                }}
                onClick={() => goToStage(s.id)}
              >
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 11, marginBottom: 2, color: '#cbd5e1' }}>
                  <span>{s.weight} XP</span>
                  <span>{isDone ? '✅' : isActive ? '⚡' : '🔒'}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{s.short}</div>
              </button>
            );
          })}
        </div>
      </div>

      <DecisionScene3D
        title="Sheffield Brew 3D Ghana Boardroom"
        stageLabel={activeStageMeta.short}
        score={evalRes.totalScore}
        progressPct={progressPct}
        level1Pct={evalRes.level1Pct}
        level2Pct={evalRes.level2Pct}
        level3Pct={evalRes.level3Pct}
        isAlert={st.stage === 9}
        celebrateKey={confettiBurst}
      />

      {/* PERFORMANCE DASHBOARD VIEW */}
      {st.showDashboard ? (
        <div key="dash" className="card sb-stage-enter">
          <span className="tag good">🏆 Baobab Student Performance Report</span>
          <h3 style={{ margin: '6px 0 4px' }}>Sheffield Brew Decision Game — Final Evaluation</h3>
          <p className="muted" style={{ margin: '0 0 16px', fontSize: 13 }}>
            Dual reporting across the 3 Baobab Theoretical Levels and the 9 Sequential Decision Games.
          </p>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', marginBottom: 16 }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">FINAL SCORE &amp; RANK</small>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#7c3aed' }}>{evalRes.totalScore}%</div>
              <small style={{ fontWeight: 700 }}>{getRankTitle(evalRes.totalScore)}</small>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 1 — ANCHOR FRAMEWORKS (15%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level1Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level1Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 2 — ANALYTICAL DOMAINS (30%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level2Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level2Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 3 — DIAGNOSTIC AND EXECUTION TOOLS (55%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level3Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level3Pct}%` }} /></div>
            </div>
          </div>

          <SheffieldReportCharts st={st} evalRes={evalRes} />

          <h4>9-Game Mastery Breakdown</h4>
          <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
            {evalRes.games.map((g) => {
              const pct = Math.round((g.score / g.max) * 100);
              return (
                <div key={g.id} className="sub" style={{ marginTop: 0, padding: '8px 12px' }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <b>{g.name}</b>
                    <span>{g.score} / {g.max} ({pct}%)</span>
                  </div>
                  <div className="sb-progress-track"><div className="sb-progress-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>

          <h4>Strategic Consistency Audit (Cross-Stage Coherence)</h4>
          <div style={{ display: 'grid', gap: 8 }}>
            {evalRes.consistencyChecks.map((chk, idx) => (
              <div key={idx} className="sub" style={{ marginTop: 0, borderColor: chk.ok === true ? '#10b981' : chk.ok === false ? '#f59e0b' : undefined }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                  <b>{chk.label}</b>
                  <span className={`tag ${chk.ok === true ? 'good' : chk.ok === false ? 'gold' : ''}`} style={{ marginRight: 0 }}>
                    {chk.ok === true ? '✓ Coherent' : chk.ok === false ? '⚠ Inconsistency' : 'Pending'}
                  </span>
                </div>
                <small className="muted">{chk.detail}</small>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ACTIVE DECISION GAME STAGE */
        <div key={`${st.stage}-${stageKeyAnim}`} className="card sb-stage-enter">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="tag" style={{ marginRight: 0 }}>{activeStageMeta.level}</span>
            <span className="tag gold" style={{ marginRight: 0 }}>Stage Reward: {activeStageMeta.weight} XP</span>
          </div>
          <h3 style={{ margin: '0 0 12px' }}>{activeStageMeta.title}</h3>

          {/* ==================== STAGE 1: ANCHOR FRAMEWORK ==================== */}
          {st.stage === 1 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sb-advisor-box">
                <div className="sb-advisor-avatar">🧑‍💼</div>
                <div style={{ fontSize: 13.5 }}>
                  <b>Boardroom Briefing:</b> Sheffield Brew’s Board requires a comprehensive strategic marketing plan before approving investment in Ghana — starting with environmental assessment, establishing outcomes, determining strategy, and setting implementation &amp; control mechanisms.
                </div>
              </div>

              <RecallBlock
                id="g1_anchor"
                customOverride={recallOv.g1_anchor}
                state={st.recalls?.g1_anchor}
                readOnly={readOnly}
                soundOn={soundOn}
                onReward={triggerReward}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g1_anchor: r } })}
              />

              {/* Q1b: Decompose & Order */}
              <div className="sub">
                <b>Q1b. Build the chronological sequence (pick 6, dodge 4 distractors)</b>
                <p className="muted" style={{ margin: '4px 0 10px', fontSize: 13 }}>
                  Tap the <b>6 true stages</b> in chronological order. Selected order: <b>{(st.g1?.selectedOrder || []).length}/6</b>
                </p>
                <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                  {g1Elements.map((el) => {
                    const idx = (st.g1?.selectedOrder || []).indexOf(el.id);
                    const picked = idx !== -1;
                    return (
                      <button
                        key={el.id}
                        type="button"
                        disabled={readOnly}
                        className={`sb-pill-btn ${picked ? 'is-selected' : ''}`}
                        onClick={() => {
                          const cur = st.g1?.selectedOrder || [];
                          const next = picked ? cur.filter((x) => x !== el.id) : cur.length < 6 ? [...cur, el.id] : cur;
                          tapChip({ g1: { ...st.g1, selectedOrder: next, checked: false } });
                        }}
                      >
                        {picked ? `#${idx + 1} · ` : ''}{el.label}
                      </button>
                    );
                  })}
                </div>
                {st.g1?.checked && (
                  <small style={{ color: '#10b981', fontWeight: 700 }}>
                    ✓ Sequence: 1. Situation analysis → 2. Objectives → 3. Strategy → 4. Tactics → 5. Action → 6. Control.
                  </small>
                )}
              </div>

              {/* Q1c: Tactile Managerial Question Matching */}
              <div className="sub">
                <b>Q1c. Snap each managerial question to its stage</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {g1Questions.map((item) => (
                    <div key={item.q} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{item.q}</div>
                      <ChipRow
                        seedKey={`${playerSeed}-${item.q}`}
                        options={[
                          'Tactics',
                          'Brand positioning',
                          'Situation analysis',
                          'Market segmentation',
                          'Control',
                          'Budget allocation',
                          'Strategy',
                          'Objectives',
                          'Competitive advantage',
                          'Action',
                        ]}
                        value={st.g1?.matches?.[item.q] || ''}
                        expected={item.answer}
                        checked={st.g1?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g1: { ...st.g1, matches: { ...(st.g1?.matches || {}), [item.q]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
                {!readOnly && (
                  <button type="button" className="btn light" onClick={() => { triggerReward('Stage 1 Checked!', true); patch({ g1: { ...st.g1, checked: true } }); }}>
                    ✓ Check Answers
                  </button>
                )}
                <button type="button" className="sb-game-btn" onClick={() => completeAndNext(1)}>
                  Advance →
                </button>
              </div>
            </div>
          )}

          {/* ==================== STAGE 2: MACRO ENVIRONMENT ==================== */}
          {st.stage === 2 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sb-advisor-box">
                <div className="sb-advisor-avatar">🌍</div>
                <div style={{ fontSize: 13.5 }}>
                  <b>Scenario:</b> Management must diagnose broader national conditions in Ghana beyond Sheffield Brew’s direct control before committing capital.
                </div>
              </div>

              <div className="sub">
                <b>Q2a. Pick the analytical domain</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={['Macro-environmental analysis', 'Micro-environmental analysis', 'Product portfolio analysis', 'Internal organisational analysis', 'Industry structure analysis']}
                    value={st.g2?.domain || ''}
                    expected="Macro-environmental analysis"
                    checked={st.g2?.checked}
                    readOnly={readOnly}
                    onSelect={(val) => tapChip({ g2: { ...st.g2, domain: val } })}
                  />
                </div>
              </div>

              <RecallBlock
                id="g2_framework"
                customOverride={recallOv.g2_framework}
                state={st.recalls?.g2_framework}
                readOnly={readOnly}
                soundOn={soundOn}
                onReward={triggerReward}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g2_framework: r } })}
              />

              <div className="sub">
                <b>Q2d. Tag each Ghana market indicator (3D Pick &amp; Drop)</b>
                <div style={{ marginTop: 10 }}>
                  <InteractiveBasket3D
                    title="Ghana Macro-Environment 3D Baskets"
                    readOnly={readOnly}
                    items={G2_INDICATORS.map((ind) => ({ id: ind.id, label: ind.text }))}
                    baskets={[
                      { id: 'Political', label: 'Political', color: '#7c3aed' },
                      { id: 'Economic', label: 'Economic', color: '#2563eb' },
                      { id: 'Social', label: 'Social', color: '#10b981' },
                      { id: 'Technological', label: 'Technological', color: '#06b6d4' },
                      { id: 'Environmental', label: 'Environmental', color: '#22c55e' },
                      { id: 'Legal', label: 'Legal', color: '#f59e0b' },
                    ]}
                    value={st.g2?.classifications || {}}
                    onAssign={(itemId, basketId) =>
                      tapChip({ g2: { ...st.g2, classifications: { ...(st.g2?.classifications || {}), [itemId]: basketId } } })
                    }
                  />
                </div>
              </div>

              <div className="sub">
                <b>Q2f. Spot the missing case information gap</b>
                <p className="muted" style={{ margin: '4px 0 8px', fontSize: 13 }}>
                  Which dimension lacks data (water, energy, packaging waste, recycling) and requires further field research?
                </p>
                <ChipRow
                  options={['Political', 'Economic', 'Social', 'Technological', 'Environmental', 'Legal']}
                  value={st.g2?.missingGap || ''}
                  expected="Environmental"
                  checked={st.g2?.checked}
                  readOnly={readOnly}
                  onSelect={(val) => tapChip({ g2: { ...st.g2, missingGap: val } })}
                />
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(1)}>← Stage 1</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 2 Checked!', true); patch({ g2: { ...st.g2, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(2)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 3: INDUSTRY STRUCTURE ==================== */}
          {st.stage === 3 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock
                id="g3_framework"
                customOverride={recallOv.g3_framework}
                state={st.recalls?.g3_framework}
                readOnly={readOnly}
                soundOn={soundOn}
                onReward={triggerReward}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g3_framework: r } })}
              />

              <div className="sub">
                <b>Q3c. Pick the 5 competitive forces (from 9 mixed cards)</b>
                <div className="row" style={{ gap: 8, marginTop: 8 }}>
                  {g3Forces.map((f) => {
                    const on = (st.g3?.selectedForces || []).includes(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={readOnly}
                        className={`sb-pill-btn ${on ? 'is-selected' : ''}`}
                        onClick={() => {
                          const cur = st.g3?.selectedForces || [];
                          const next = on ? cur.filter((x) => x !== f.id) : cur.length < 5 ? [...cur, f.id] : cur;
                          tapChip({ g3: { ...st.g3, selectedForces: next } });
                        }}
                      >
                        {on ? '✓ ' : ''}{f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q3d. Classify Ghanaian beer industry evidence</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G3_INDICATORS.map((ind) => (
                    <div key={ind.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{ind.text}</div>
                      <ChipRow
                        options={G3_FORCES_BANK.filter((x) => x.isReal).map((x) => x.label)}
                        value={st.g3?.classifications?.[ind.id] || ''}
                        expected={ind.expected}
                        checked={st.g3?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g3: { ...st.g3, classifications: { ...(st.g3?.classifications || {}), [ind.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q3e. Competitive intensity radar sliders (0 = unrated · 1 = very low → 5 = very high)</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G3_BENCHMARKS.map((b) => {
                    const val = st.g3?.ratings?.[b.key] ?? 0;
                    return (
                      <div key={b.key}>
                        <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                          <span>{b.label}</span>
                          <b>{val} / 5 {st.g3?.checked && <span className="muted">(Benchmark: {b.note})</span>}</b>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={5}
                          step={0.5}
                          disabled={readOnly}
                          value={val}
                          onChange={(e) => patch({ g3: { ...st.g3, ratings: { ...(st.g3?.ratings || {}), [b.key]: Number(e.target.value) } } })}
                          style={{ width: '100%' }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q3f. Final board recommendation</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={[
                      { value: 'A', label: 'A. Minimal competitive risk' },
                      { value: 'B', label: 'B. Permanently exclude Ghana' },
                      { value: 'C', label: 'C. Differentiated entry + phased investment + local partners' },
                      { value: 'D', label: 'D. Political stability removes rivalry risk' },
                    ]}
                    value={st.g3?.boardDecision || ''}
                    expected="C"
                    checked={st.g3?.checked}
                    readOnly={readOnly}
                    onSelect={(val) => tapChip({ g3: { ...st.g3, boardDecision: val } })}
                  />
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(2)}>← Stage 2</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 3 Checked!', true); patch({ g3: { ...st.g3, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(3)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 4: CAPABILITY & SWOT/TOWS ==================== */}
          {st.stage === 4 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Q4a. Select relevant capability &amp; synthesis frameworks (multi-select)</b>
                <div className="row" style={{ gap: 8, marginTop: 8 }}>
                  {['SWOT', 'McKinsey 7S', 'VRIO', 'Resource-Based View', 'Porter’s Value Chain', 'BCG Matrix', 'Ansoff Matrix'].map((fw) => {
                    const on = (st.g4?.frameworks || []).includes(fw);
                    return (
                      <button
                        key={fw}
                        type="button"
                        disabled={readOnly}
                        className={`sb-pill-btn ${on ? 'is-selected' : ''}`}
                        onClick={() => {
                          const cur = st.g4?.frameworks || [];
                          tapChip({ g4: { ...st.g4, frameworks: on ? cur.filter((x) => x !== fw) : [...cur, fw] } });
                        }}
                      >
                        {on ? '✓ ' : ''}{fw}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q4b. Sort strategic cards into SWOT quadrants (3D Pick &amp; Drop)</b>
                <div style={{ marginTop: 10 }}>
                  <InteractiveBasket3D
                    title="SWOT 3D Baskets"
                    readOnly={readOnly}
                    items={G4_SWOT_CARDS.map((card) => ({ id: card.id, label: card.text }))}
                    baskets={[
                      { id: 'Strengths', label: 'Strengths', color: '#10b981' },
                      { id: 'Weaknesses', label: 'Weaknesses', color: '#f59e0b' },
                      { id: 'Opportunities', label: 'Opportunities', color: '#2563eb' },
                      { id: 'Threats', label: 'Threats', color: '#ef4444' },
                    ]}
                    value={st.g4?.swot || {}}
                    onAssign={(itemId, basketId) =>
                      tapChip({ g4: { ...st.g4, swot: { ...(st.g4?.swot || {}), [itemId]: basketId } } })
                    }
                  />
                </div>
              </div>

              <div className="sub">
                <b>Q4d. TOWS matrix — match strategic combinations</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G4_TOWS_OPTIONS.map((opt) => (
                    <div key={opt.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>{opt.pair}</div>
                      <ChipRow
                        seedKey={`${playerSeed}-${opt.id}`}
                        options={[...G4_TOWS_OPTIONS.map((o) => o.expected), 'Cut promotional spend & exit Ghana before pilot launch', 'Match Guinness Ghana price discounts across all rural outlets']}
                        value={st.g4?.tows?.[opt.id] || ''}
                        expected={opt.expected}
                        checked={st.g4?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g4: { ...st.g4, tows: { ...(st.g4?.tows || {}), [opt.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(3)}>← Stage 3</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 4 Checked!', true); patch({ g4: { ...st.g4, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(4)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 5: GROWTH, BCG & SMART ==================== */}
          {st.stage === 5 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock
                id="g5_ansoff"
                customOverride={recallOv.g5_ansoff}
                state={st.recalls?.g5_ansoff}
                readOnly={readOnly}
                soundOn={soundOn}
                onReward={triggerReward}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g5_ansoff: r } })}
              />

              <div className="sub">
                <b>Q5c. Select the growth direction for entering Ghana with existing UK brands</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={['Market penetration', 'Market development', 'Product development', 'Diversification']}
                    value={st.g5?.growthDirection || ''}
                    expected="Market development"
                    checked={st.g5?.checked}
                    readOnly={readOnly}
                    onSelect={(val) => tapChip({ g5: { ...st.g5, growthDirection: val } })}
                  />
                </div>
              </div>

              {/* BCG Interactive Bubble Visual */}
              <div className="sub">
                <b>Q5d. UK portfolio matrix (growth &gt; 8% = high · relative share ≥ 1.0 = high)</b>
                <div className="sb-bcg-grid" style={{ marginTop: 10, marginBottom: 12 }}>
                  <div className="sb-bcg-cell"><small className="muted" style={{ fontWeight: 700 }}>★ STAR (High Growth · High Share)</small></div>
                  <div className="sb-bcg-cell"><small className="muted" style={{ fontWeight: 700 }}>❓ QUESTION MARK (High Growth · Low Share)</small></div>
                  <div className="sb-bcg-cell"><small className="muted" style={{ fontWeight: 700 }}>🐄 CASH COW (Low Growth · High Share)</small></div>
                  <div className="sb-bcg-cell"><small className="muted" style={{ fontWeight: 700 }}>🐕 DOG (Low Growth · Low Share)</small></div>
                  {G5_BCG_BRANDS.map((b) => {
                    const leftPct = b.share >= 1.0 ? 25 : 75;
                    const topPct = b.growth > 8 ? 28 : 74;
                    const size = 38 + b.sales * 2.5;
                    return (
                      <div
                        key={b.id}
                        className="sb-bcg-bubble"
                        style={{ left: `${leftPct}%`, top: `${topPct}%`, width: size, height: size, background: b.color }}
                        title={`${b.name}: £${b.sales}m sales, ${b.growth}% growth, ${b.share}x share`}
                      >
                        £{b.sales}m
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  {G5_BCG_BRANDS.map((b) => (
                    <div key={b.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
                        <b style={{ color: b.color }}>●</b> {b.name} (£{b.sales}m · {b.growth}% growth · {b.share}x share)
                      </div>
                      <ChipRow
                        options={['Star', 'Cash cow', 'Question mark', 'Dog']}
                        value={st.g5?.bcg?.[b.id] || ''}
                        expected={b.expected}
                        checked={st.g5?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g5: { ...st.g5, bcg: { ...(st.g5?.bcg || {}), [b.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q5e–Q5f. Objective-setting framework &amp; measurable targets</b>
                <div style={{ marginTop: 8, marginBottom: 10 }}>
                  <ChipRow
                    options={['SMART', 'PESTEL', 'BCG']}
                    value={st.g5?.smartFramework || ''}
                    expected="SMART"
                    checked={st.g5?.checked}
                    readOnly={readOnly}
                    onSelect={(val) => tapChip({ g5: { ...st.g5, smartFramework: val } })}
                  />
                </div>
                <div className="row" style={{ gap: 8 }}>
                  {[
                    'Achieve 2% volume share in urban pilot market within 3 years',
                    'Generate GH₵12M annual net sales by End of Year 3',
                    'Establish 300 active compliant retail/hospitality outlets in 2 years',
                    'Achieve operating break-even by End of Year 3',
                  ].map((obj) => {
                    const on = (st.g5?.smartPicked || []).includes(obj);
                    return (
                      <button
                        key={obj}
                        type="button"
                        disabled={readOnly}
                        className={`sb-pill-btn ${on ? 'is-selected' : ''}`}
                        onClick={() => {
                          const cur = st.g5?.smartPicked || [];
                          tapChip({ g5: { ...st.g5, smartPicked: on ? cur.filter((x) => x !== obj) : [...cur, obj] } });
                        }}
                      >
                        {on ? '✓ ' : ''}{obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(4)}>← Stage 4</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 5 Checked!', true); patch({ g5: { ...st.g5, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(5)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 6: STRATEGY DETERMINATION ==================== */}
          {st.stage === 6 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>6A. Choose your international market entry mode</b>
                <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', marginTop: 10 }}>
                  {G6_ENTRY_MODES.map((m) => {
                    const on = st.g6?.entryMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() => tapChip({ g6: { ...st.g6, entryMode: m.id } })}
                        className="sub"
                        style={{
                          marginTop: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderColor: on ? '#7c3aed' : undefined,
                          background: on ? 'rgba(124,58,237,0.14)' : undefined,
                          boxShadow: on ? '0 4px 14px rgba(124,58,237,0.2)' : undefined,
                        }}
                      >
                        <b style={{ display: 'block', marginBottom: 4 }}>{on ? '⚡ ' : ''}{m.label}</b>
                        <small className="muted">Capital: {m.capital} · Control: {m.control} · Speed: {m.speed}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>6B. Competitive strategy (Porter’s generic strategies)</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={[
                      { value: 'Cost leadership', label: 'Cost leadership' },
                      { value: 'Differentiation', label: 'Differentiation' },
                      { value: 'Cost focus', label: 'Cost focus niche' },
                      { value: 'Differentiation focus', label: 'Differentiation focus niche' },
                    ]}
                    value={st.g6?.compStrategy || ''}
                    expected={['Differentiation', 'Differentiation focus']}
                    checked={st.g6?.checked}
                    readOnly={readOnly}
                    onSelect={(val) => tapChip({ g6: { ...st.g6, compStrategy: val } })}
                  />
                </div>
              </div>

              <div className="sub">
                <b>6C. Customer strategy (STP) — tag segmentation variables</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G6_SEGMENT_VARS.map((s) => (
                    <div key={s.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{s.text}</div>
                      <ChipRow
                        options={['Geographic', 'Demographic', 'Psychographic', 'Behavioural', 'Firmographic (B2B)', 'B2B behavioural']}
                        value={st.g6?.segments?.[s.id] || ''}
                        expected={s.expected}
                        checked={st.g6?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g6: { ...st.g6, segments: { ...(st.g6?.segments || {}), [s.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginTop: 12,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: st.g6?.underageExcluded ? '1.5px solid #10b981' : '1.5px solid var(--line)',
                    background: st.g6?.underageExcluded ? 'rgba(16, 185, 129, 0.08)' : 'var(--card)',
                    cursor: readOnly ? 'default' : 'pointer',
                    fontSize: 13.5,
                    transition: 'border-color 0.2s ease, background 0.2s ease',
                  }}
                >
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={Boolean(st.g6?.underageExcluded)}
                    onChange={(e) => tapChip({ g6: { ...st.g6, underageExcluded: e.target.checked } })}
                    style={{ width: 18, height: 18, flex: '0 0 auto', accentColor: '#7c3aed', margin: 0, cursor: readOnly ? 'default' : 'pointer' }}
                  />
                  <span><b>Responsible Alcohol Compliance:</b> Exclude underage consumers (&lt;18) and non-compliant segments.</span>
                </label>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(5)}>← Stage 5</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 6 Checked!', true); patch({ g6: { ...st.g6, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(6)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 7: MARKETING MIX & GH₵5M BUDGET ==================== */}
          {st.stage === 7 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Q7b. Tag tactical marketing mix decisions (4Ps)</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G7_4PS_DECISIONS.map((d) => (
                    <div key={d.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{d.text}</div>
                      <ChipRow
                        options={['Product', 'Price', 'Place', 'Promotion']}
                        value={st.g7?.decisions?.[d.id] || ''}
                        expected={d.expected}
                        checked={st.g7?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g7: { ...st.g7, decisions: { ...(st.g7?.decisions || {}), [d.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q7d. Relationship marketing shift (4Ps → customer-oriented 4Cs)</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G7_4CS_PAIRS.map((pair) => (
                    <div key={pair.p} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>{pair.p} →</div>
                      <ChipRow
                        seedKey={`${playerSeed}-${pair.p}`}
                        options={[...G7_4CS_PAIRS.map((x) => x.expected), 'Competitor benchmarking', 'Channel conflict margin']}
                        value={st.g7?.fourCs?.[pair.p] || ''}
                        expected={pair.expected}
                        checked={st.g7?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g7: { ...st.g7, fourCs: { ...(st.g7?.fourCs || {}), [pair.p]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* GH₵5M Budget Allocator */}
              <div className="sub">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <b>Q7e. GH₵5,000,000 marketing budget allocator (5% increments)</b>
                  {!readOnly && (
                    <button type="button" className="btn light" onClick={() => tapChip({ g7: { ...st.g7, budget: { ...G7_DEFAULT_BUDGET } } })}>
                      ↻ Reset (25/10/35/20/10)
                    </button>
                  )}
                </div>

                <div className="sb-stacked-bar" style={{ marginBottom: 12 }}>
                  <div className="sb-stacked-seg" style={{ width: `${budget.product}%`, background: '#7c3aed' }} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.pricing}%`, background: '#2563eb' }} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.distribution}%`, background: '#10b981' }} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.comms}%`, background: '#f59e0b' }} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.reserve}%`, background: '#64748b' }} />
                </div>

                {[
                  { key: 'product', label: 'Product development & compliance', color: '#7c3aed' },
                  { key: 'pricing', label: 'Pricing research & management', color: '#2563eb' },
                  { key: 'distribution', label: 'Distribution & trade development', color: '#10b981' },
                  { key: 'comms', label: 'Marketing communications', color: '#f59e0b' },
                  { key: 'reserve', label: 'Compliance & contingency reserve', color: '#64748b' },
                ].map((cat) => {
                  const pct = Number(budget[cat.key] || 0);
                  const ghs = (5000000 * pct) / 100;
                  return (
                    <div key={cat.key} style={{ marginBottom: 8 }}>
                      <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                        <span><b style={{ color: cat.color }}>●</b> {cat.label}</span>
                        <b>{pct}% (GH₵{ghs.toLocaleString()})</b>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        disabled={readOnly}
                        value={pct}
                        onChange={(e) => patch({ g7: { ...st.g7, budget: { ...budget, [cat.key]: Number(e.target.value) } } })}
                        style={{ width: '100%' }}
                      />
                    </div>
                  );
                })}

                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8, fontSize: 13.5 }}>
                  <b>Total Allocated: {budgetTotal}% (GH₵{((5000000 * budgetTotal) / 100).toLocaleString()})</b>
                  <span style={{ color: budgetTotal === 100 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                    {budgetTotal === 100 ? '✓ Balanced (100%)' : budgetTotal > 100 ? `Over by ${budgetTotal - 100}%` : `${100 - budgetTotal}% unallocated`}
                  </span>
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(6)}>← Stage 6</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 7 Checked!', true); patch({ g7: { ...st.g7, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(7)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 8: IMPLEMENTATION & RACI ==================== */}
          {st.stage === 8 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <b>Q8b. 12-month implementation programme (interactive Gantt)</b>
                  {!readOnly && (
                    <button
                      type="button"
                      className="btn light"
                      onClick={() => tapChip({ g8: { ...st.g8, gantt: {} } })}
                    >
                      ↻ Clear Grid
                    </button>
                  )}
                </div>
                <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
                  Pick a colour below and click the month cells (M1–M12) to shade your 12-month schedule. Ensure commercial pilot launch begins after FDA/GSA/GRA regulatory approvals.
                </p>

                {/* Colour Palette Picker */}
                {!readOnly && (
                  <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700 }}>Shade Colour:</span>
                    {[
                      { name: 'Purple', hex: '#7c3aed' },
                      { name: 'Blue', hex: '#2563eb' },
                      { name: 'Emerald', hex: '#10b981' },
                      { name: 'Amber', hex: '#f59e0b' },
                      { name: 'Rose', hex: '#ec4899' },
                      { name: 'Teal', hex: '#06b6d4' },
                    ].map((c) => {
                      const activeColor = st.g8?.ganttColor || '#7c3aed';
                      const isSel = activeColor === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.name}
                          onClick={() => tapChip({ g8: { ...st.g8, ganttColor: c.hex } })}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 999,
                            border: isSel ? '3px solid var(--ink)' : '2px solid rgba(255,255,255,0.6)',
                            background: c.hex,
                            cursor: 'pointer',
                            transform: isSel ? 'scale(1.15)' : 'scale(1)',
                            boxShadow: isSel ? `0 0 0 2px ${c.hex}55` : 'none',
                            transition: 'transform 0.15s ease',
                          }}
                        />
                      );
                    })}
                    <label className="row" style={{ gap: 5, fontSize: 12, cursor: 'pointer', marginLeft: 4 }}>
                      <span>Custom:</span>
                      <input
                        type="color"
                        value={st.g8?.ganttColor?.startsWith('#') ? st.g8.ganttColor : '#7c3aed'}
                        onChange={(e) => patch({ g8: { ...st.g8, ganttColor: e.target.value } })}
                        style={{ width: 28, height: 24, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                      />
                    </label>
                    <button
                      type="button"
                      className={`sb-chip ${(st.g8?.ganttColor || '#7c3aed') === 'ERASE' ? 'is-active' : ''}`}
                      onClick={() => tapChip({ g8: { ...st.g8, ganttColor: 'ERASE' } })}
                    >
                      🧹 Eraser
                    </button>
                  </div>
                )}

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: 6 }}>Activity</th>
                        {Array.from({ length: 12 }, (_, i) => <th key={i} style={{ padding: 4, textAlign: 'center' }}>M{i + 1}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {G8_GANTT_ACTIVITIES.map((act) => {
                        const row = st.g8?.gantt?.[act.id] || {};
                        return (
                          <tr key={act.id}>
                            <td style={{ padding: '6px 8px', fontWeight: 600 }}>{act.name}</td>
                            {Array.from({ length: 12 }, (_, i) => {
                              const m = i + 1;
                              const cellColor = row[m] || '';
                              return (
                                <td key={i} style={{ padding: 2 }}>
                                  <button
                                    type="button"
                                    disabled={readOnly}
                                    aria-label={`${act.name} Month ${m}`}
                                    onClick={() => {
                                      const brush = st.g8?.ganttColor || '#7c3aed';
                                      const nextRow = { ...row };
                                      if (brush === 'ERASE' || cellColor === brush) {
                                        delete nextRow[m];
                                      } else {
                                        nextRow[m] = brush;
                                      }
                                      tapChip({
                                        g8: {
                                          ...st.g8,
                                          gantt: { ...(st.g8?.gantt || {}), [act.id]: nextRow },
                                        },
                                      });
                                    }}
                                    className="sb-gantt-cell"
                                    style={{
                                      width: '100%',
                                      border: 'none',
                                      cursor: readOnly ? 'default' : 'pointer',
                                      background: cellColor || undefined,
                                      transform: cellColor ? 'scale(0.98)' : undefined,
                                    }}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="sub">
                <b>Q8c. Assign primary organisational owners (RACI)</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G8_RACI.map((r) => (
                    <div key={r.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{r.activity}</div>
                      <ChipRow
                        seedKey={`${playerSeed}-${r.id}`}
                        options={[...G8_RACI.map((x) => x.expected), 'External PR agency', 'Warehouse security contractor']}
                        value={st.g8?.raci?.[r.id] || ''}
                        expected={r.expected}
                        checked={st.g8?.checked}
                        readOnly={readOnly}
                        onSelect={(val) => tapChip({ g8: { ...st.g8, raci: { ...(st.g8?.raci || {}), [r.id]: val } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(7)}>← Stage 7</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Stage 8 Checked!', true); patch({ g8: { ...st.g8, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(8)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 9: CURRENCY SHOCK & ANALYTICS ==================== */}
          {st.stage === 9 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub sb-shock-card" style={{ marginTop: 0 }}>
                <div className="sb-ticker-bar">
                  <span className="sb-ticker-track">
                    ⚡ BREAKING MARKET SHOCK: GHANAIAN CEDI DEPRECIATION INCREASES IMPORTED LANDED COSTS · RECALCULATE SELLING PRICE &amp; UNIT MARGINS IMMEDIATELY ⚡
                  </span>
                </div>
                <h4 style={{ margin: '4px 0 4px' }}>Dynamic Currency Shock Simulator (Per-Unit Economics)</h4>
                <p className="muted" style={{ margin: '0 0 12px', fontSize: 13 }}>
                  Baseline: Local cost GH₵6.00 + FX cost GH₵4.00 = GH₵10.00 landed cost; Net selling price GH₵15.00 → GH₵5.00 contribution.
                </p>

                <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 12 }}>
                  <div>
                    <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                      <span>FX Cost Increase (%)</span>
                      <b>+{st.g9?.fxIncreasePct ?? 15}%</b>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      step={5}
                      disabled={readOnly}
                      value={st.g9?.fxIncreasePct ?? 15}
                      onChange={(e) => patch({ g9: { ...st.g9, fxIncreasePct: Number(e.target.value) } })}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                      <span>Net Selling Price (GH₵)</span>
                      <b>GH₵{Number(st.g9?.sellingPrice ?? 15).toFixed(2)}</b>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={22}
                      step={0.5}
                      disabled={readOnly}
                      value={st.g9?.sellingPrice ?? 15}
                      onChange={(e) => patch({ g9: { ...st.g9, sellingPrice: Number(e.target.value) } })}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', marginBottom: 12 }}>
                  <div className="card" style={{ marginBottom: 0, padding: 10 }}>
                    <small className="muted">Revised Landed Cost</small>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>GH₵{shock.revisedLandedCost.toFixed(2)}</div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, padding: 10 }}>
                    <small className="muted">Contribution / Unit</small>
                    <div style={{ fontSize: 18, fontWeight: 800, color: shock.contribution >= 5 ? '#10b981' : '#f59e0b' }}>
                      GH₵{shock.contribution.toFixed(2)}
                    </div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, padding: 10 }}>
                    <small className="muted">Contribution Margin</small>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>{shock.marginPct}%</div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, padding: 10 }}>
                    <small className="muted">vs. GH₵5.00 Baseline</small>
                    <div style={{ fontSize: 18, fontWeight: 800, color: shock.changeFromBasePct >= 0 ? '#10b981' : '#ef4444' }}>
                      {shock.changeFromBasePct > 0 ? `+${shock.changeFromBasePct}%` : `${shock.changeFromBasePct}%`}
                    </div>
                  </div>
                </div>

                <ChipRow
                  options={[
                    { value: 'Selective price adjustment + local contract brewing', label: 'Selective price adjustment + local contract brewing / sorghum sourcing' },
                    { value: 'Absorb full loss indefinitely', label: 'Absorb full FX loss indefinitely' },
                    { value: 'Exit Ghana immediately', label: 'Exit Ghana immediately' },
                  ]}
                  value={st.g9?.shockDecision || ''}
                  expected="Selective price adjustment + local contract brewing"
                  checked={st.g9?.checked}
                  readOnly={readOnly}
                  onSelect={(val) => tapChip({ g9: { ...st.g9, shockDecision: val } })}
                />
              </div>

              {/* Q9b Marketing Analytics Challenge */}
              <div className="sub">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <b>Q9b. Marketing analytics challenge (Q1 → Q2 performance dataset)</b>
                  {onOpenCalculator && (
                    <button type="button" className="btn light" onClick={onOpenCalculator}>
                      🧮 Calculator
                    </button>
                  )}
                </div>
                <div style={{ overflowX: 'auto', marginBottom: 12 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: 6 }}>Performance Indicator</th>
                        <th style={{ textAlign: 'right', padding: 6 }}>Quarter 1</th>
                        <th style={{ textAlign: 'right', padding: 6 }}>Quarter 2</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Sheffield Brew sales volume', '100,000 units', '125,000 units'],
                        ['Total defined market volume', '5,000,000 units', '5,500,000 units'],
                        ['Sheffield Brew sales revenue', 'GH₵1,500,000', 'GH₵1,875,000'],
                        ['Total defined market sales value', 'GH₵65,000,000', 'GH₵71,500,000'],
                        ['Active trade customers at period end', '200', '230'],
                        ['Newly acquired trade customers', '50', '60'],
                        ['Customer acquisition expenditure', 'GH₵50,000', 'GH₵72,000'],
                      ].map(([k, q1, q2]) => (
                        <tr key={k} style={{ borderTop: '1px solid var(--line)' }}>
                          <td style={{ padding: 6 }}>{k}</td>
                          <td style={{ padding: 6, textAlign: 'right' }}>{q1}</td>
                          <td style={{ padding: 6, textAlign: 'right', fontWeight: 600 }}>{q2}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {G9_ANALYTICS_QUESTIONS.map((q) => {
                    const raw = st.g9?.analytics?.[q.id] ?? '';
                    const num = parseFloat(String(raw).replace(/,/g, ''));
                    const isOk = st.g9?.analyticsChecked && Number.isFinite(num) && Math.abs(num - q.expected) <= q.tol;
                    return (
                      <div key={q.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div style={{ flex: 1 }}>
                          <span style={{ fontSize: 13 }}>{st.g9?.analyticsChecked && (isOk ? '✅ ' : '❌ ')}{q.label}</span>
                          {st.g9?.analyticsChecked && <small className="muted" style={{ display: 'block', fontSize: 11.5 }}>{q.formula}</small>}
                        </div>
                        <input
                          type="text"
                          disabled={readOnly}
                          value={raw}
                          placeholder={q.unit === 'GH₵' ? 'e.g. 0.00' : 'e.g. 0.00%'}
                          onChange={(e) => patch({ g9: { ...st.g9, analytics: { ...(st.g9?.analytics || {}), [q.id]: e.target.value }, analyticsChecked: false } })}
                          style={{ width: 150, textAlign: 'right' }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q9e. Organisational learning</b>
                <p className="muted" style={{ margin: '4px 0 8px', fontSize: 13 }}>
                  Reconsidering the selected market entry mode because original assumptions about distribution access were incorrect represents which type of learning?
                </p>
                <ChipRow
                  options={[
                    { value: 'Single-loop learning', label: 'Single-loop learning (Operational tweak)' },
                    { value: 'Double-loop learning', label: 'Double-loop learning (Questioning underlying strategy)' },
                  ]}
                  value={st.g9?.learningType || ''}
                  expected="Double-loop learning"
                  checked={st.g9?.checked}
                  readOnly={readOnly}
                  onSelect={(val) => tapChip({ g9: { ...st.g9, learningType: val } })}
                />
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(8)}>← Stage 8</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && (
                    <button type="button" className="btn light" onClick={() => { triggerReward('Analytics Verified!', true); patch({ g9: { ...st.g9, analyticsChecked: true, checked: true } }); }}>
                      ✓ Verify Analytics
                    </button>
                  )}
                  <button type="button" className="sb-game-btn" onClick={() => completeAndNext(9)}>
                    🏆 Finish &amp; View Boardroom Report →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
