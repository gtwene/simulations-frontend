'use client';

import { useMemo, useState } from 'react';
import AdvocacyReportCharts from './AdvocacyReportCharts';
import DecisionScene3D from './DecisionScene3D';
import InteractiveBasket3D from './InteractiveBasket3D';
import {
  ADVOCACY_UNITS,
  ADVOCACY_STAGES,
  ADVOCACY_RECALLS,
  G1_RELATIONS,
  G2_STATEMENTS,
  G3_BUDGET_ITEMS,
  G4_CLAIMS,
  G5_RACI_ROWS,
  G7_RISKS,
  G12_REGULATORS,
  initialAdvocacyState,
  evaluateAdvocacyGame,
} from '../lib/advocacyGameData';

const CONFETTI_COLORS = ['#7c3aed', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#22d3ee'];
let sharedAdvAudioCtx = null;

function playAdvSfx(type, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAdvAudioCtx) sharedAdvAudioCtx = new AudioCtx();
    const ctx = sharedAdvAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const tone = (freq, start, dur, wave = 'triangle', gainVal = 0.08) => {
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
    if (type === 'click') tone(520, 0, 0.06, 'triangle', 0.05);
    else if (type === 'win') {
      tone(523.25, 0, 0.1, 'triangle', 0.09);
      tone(659.25, 0.08, 0.12, 'triangle', 0.09);
      tone(783.99, 0.16, 0.18, 'triangle', 0.1);
    } else if (type === 'levelup') {
      tone(440, 0, 0.08, 'triangle', 0.08);
      tone(554.37, 0.08, 0.08, 'triangle', 0.08);
      tone(659.25, 0.16, 0.09, 'triangle', 0.09);
      tone(880, 0.24, 0.22, 'triangle', 0.11);
    } else if (type === 'error') {
      tone(210, 0, 0.14, 'sawtooth', 0.05);
      tone(175, 0.1, 0.16, 'sawtooth', 0.05);
    }
  } catch {
    // ignore
  }
}

function getRankTitle(score) {
  if (score >= 80) return '🏆 Governance & Ethics Master';
  if (score >= 55) return '🚀 Corporate Affairs Director';
  if (score >= 25) return '🧭 Public Affairs Strategist';
  return '🎯 Responsibility Analyst';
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
        const isActive = value === opt;
        const isRight = Array.isArray(expected) ? expected.includes(opt) : expected === opt;
        let cls = 'sb-chip';
        if (checked && isActive && expected !== undefined) {
          cls += isRight ? ' is-correct' : ' is-wrong';
        } else if (isActive) {
          cls += ' is-active';
        }
        return (
          <button
            key={opt}
            type="button"
            disabled={readOnly}
            className={cls}
            onClick={() => onSelect(opt)}
          >
            {checked && isActive && expected !== undefined ? (isRight ? '✓ ' : '✗ ') : ''}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function NumField({ label, value, onChange, placeholder = '0.00', readOnly, checked, expected, tol = 0.25 }) {
  const parsed = parseFloat(String(value ?? '').replace(/,/g, '').replace(/%/g, ''));
  const hasVal = String(value ?? '').trim() !== '';
  const isRight = checked && expected !== undefined && Number.isFinite(parsed) && Math.abs(parsed - expected) <= tol;
  const isWrong = checked && expected !== undefined && (!hasVal || !Number.isFinite(parsed) || Math.abs(parsed - expected) > tol);

  return (
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
      <span style={{ fontSize: 13.5, flex: 1 }}>{label}</span>
      <div className="row" style={{ gap: 6, alignItems: 'center' }}>
        <input
          type="text"
          disabled={readOnly}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: 150,
            textAlign: 'right',
            fontWeight: 600,
            borderColor: isRight ? '#10b981' : isWrong ? '#ef4444' : undefined,
            background: isRight ? 'rgba(16,185,129,0.1)' : isWrong ? 'rgba(239,68,68,0.08)' : undefined,
          }}
        />
        {isRight && <span style={{ color: '#10b981', fontWeight: 800, fontSize: 13 }}>✓</span>}
        {isWrong && <span style={{ color: '#ef4444', fontWeight: 800, fontSize: 13 }}>✗</span>}
      </div>
    </div>
  );
}

function RecallBlock({ id, state, onUpdate, readOnly, onReward, soundOn, customOverride }) {
  const baseCfg = ADVOCACY_RECALLS[id];
  const cfg = customOverride ? { ...baseCfg, ...customOverride } : baseCfg;
  const rec = state || { input: '', hintsUsed: 0, submitted: false, score: 0 };
  const [shake, setShake] = useState(false);

  const checkAnswer = (overrideText) => {
    const raw = (overrideText !== undefined ? overrideText : rec.input || '').trim().toLowerCase();
    if (!raw) {
      setShake(true);
      playAdvSfx('error', soundOn);
      setTimeout(() => setShake(false), 380);
      return;
    }
    const isOk = cfg.accepted.some((acc) => raw === acc || raw.includes(acc));
    const pts = isOk ? Math.max(4, 10 - 2 * (rec.hintsUsed || 0)) : 0;
    if (!isOk) {
      setShake(true);
      playAdvSfx('error', soundOn);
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
    playAdvSfx('click', soundOn);
    onUpdate({ ...rec, hintsUsed: (rec.hintsUsed || 0) + 1 });
  };

  return (
    <div className={`sub sb-pop-in ${shake ? 'sb-shake' : ''}`} style={{ borderColor: rec.submitted ? (rec.isCorrect ? '#10b981' : '#f59e0b') : 'rgba(124,58,237,0.3)' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span className="tag" style={{ marginRight: 0 }}>⚡ Active recall challenge</span>
        <span className="tag gold" style={{ marginRight: 0 }}>
          {rec.submitted && rec.isCorrect ? `★ Earned ${rec.score}/10 XP` : `Reward: ${Math.max(4, 10 - 2 * (rec.hintsUsed || 0))}/10 XP`}
        </span>
      </div>
      {cfg.preamble && (
        <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>
          {cfg.preamble}
        </p>
      )}
      <p style={{ margin: '0 0 10px', fontWeight: 700 }}>{cfg.prompt}</p>
      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          disabled={readOnly}
          value={rec.input || ''}
          onChange={(e) => onUpdate({ ...rec, input: e.target.value, submitted: false })}
          onKeyDown={(e) => { if (e.key === 'Enter' && !readOnly) checkAnswer(); }}
          placeholder="Answer..."
          style={{ flex: 1, minWidth: 220 }}
        />
        {!readOnly && (
          <>
            <button type="button" className="sb-game-btn" onClick={() => checkAnswer()}>⚡ Verify answer</button>
            {rec.hintsUsed < 3 && (
              <button type="button" className="btn light" onClick={revealHint}>💡 Hint {rec.hintsUsed + 1}/3 (−2 XP)</button>
            )}
          </>
        )}
      </div>
      <div style={{ marginTop: 10 }}>
        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
          Explain the rationale behind your answer (from the Sheffield Brew case):
        </label>
        <textarea
          rows={2}
          disabled={readOnly}
          value={rec.rationale || ''}
          onChange={(e) => onUpdate({ ...rec, rationale: e.target.value })}
          placeholder="Explain why this framework fits Sheffield Brew’s Ghana case..."
          style={{ width: '100%' }}
        />
      </div>
      {rec.hintsUsed > 0 && (
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {cfg.hints.slice(0, rec.hintsUsed).map((h, i) => (
            <div key={i} className="sb-pop-in" style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(124,58,237,0.09)', border: '1px solid rgba(124,58,237,0.24)', fontSize: 13 }}>
              <b>{h.label}:</b>{' '}
              {h.text ? <span>{h.text}</span> : (
                <div className="row" style={{ gap: 6, marginTop: 6 }}>
                  {h.options.map((opt) => (
                    <button key={opt} type="button" disabled={readOnly} className={`sb-pill-btn ${rec.input === opt ? 'is-selected' : ''}`} onClick={() => checkAnswer(opt)}>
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

export default function AdvocacyDecisionGame({
  value,
  onChange,
  readOnly = false,
  onOpenCalculator,
  studentName = '',
  studentId = '',
  customConfig = null,
}) {
  const st = useMemo(() => ({ ...initialAdvocacyState(), ...(value || {}) }), [value]);
  const [stageAnim, setStageAnim] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [streak, setStreak] = useState(0);
  const [xpToast, setXpToast] = useState(null);
  const [confettiBurst, setConfettiBurst] = useState(0);

  const triggerReward = (label, celebrate = false) => {
    setStreak((s) => s + 1);
    setXpToast({ id: Date.now(), label });
    if (celebrate) {
      setConfettiBurst((c) => c + 1);
      playAdvSfx('win', soundOn);
    } else {
      playAdvSfx('click', soundOn);
    }
    setTimeout(() => setXpToast(null), 1300);
  };

  const patch = (updater) => {
    if (readOnly || !onChange) return;
    const next = typeof updater === 'function' ? updater(st) : { ...st, ...updater };
    onChange(next);
  };

  const tapChip = (updater) => {
    playAdvSfx('click', soundOn);
    patch(updater);
  };

  const goToStage = (n) => {
    playAdvSfx('click', soundOn);
    setStageAnim((k) => k + 1);
    patch({ stage: n, showDashboard: false });
  };

  const advance = (n) => {
    const completed = Array.from(new Set([...(st.completedStages || []), n]));
    setStageAnim((k) => k + 1);
    setConfettiBurst((c) => c + 1);
    playAdvSfx('levelup', soundOn);
    setXpToast({ id: Date.now(), label: n >= 21 ? '🏆 Mission Complete!' : `⚡ Game ${n} Saved!` });
    setTimeout(() => setXpToast(null), 1300);
    if (n >= 21) patch({ completedStages: completed, showDashboard: true });
    else patch({ completedStages: completed, stage: n + 1, showDashboard: false });
  };

  const evalRes = useMemo(() => evaluateAdvocacyGame(st), [st]);
  const baseStageMeta = ADVOCACY_STAGES.find((s) => s.id === st.stage) || ADVOCACY_STAGES[0];
  const stageOv = customConfig?.stageOverrides?.[baseStageMeta.id];
  const activeStageMeta = stageOv?.title ? { ...baseStageMeta, title: stageOv.title } : baseStageMeta;
  const recallOv = customConfig?.recallOverrides || {};
  const activeUnit = ADVOCACY_UNITS.find((u) => u.id === activeStageMeta.unit) || ADVOCACY_UNITS[0];
  const progressPct = Math.round(((st.completedStages?.length || 0) / 21) * 100);
  const violatedGates = evalRes.gates.filter((g) => g.violated);
  const playerSeed = `${studentId || studentName || 'baobab'}-a${st.attempts || 1}`;
  const g1Relations = useMemo(() => seededShuffle(G1_RELATIONS, `${playerSeed}-g1r`), [playerSeed]);
  const g2Statements = useMemo(() => seededShuffle(G2_STATEMENTS, `${playerSeed}-g2s`), [playerSeed]);
  const g4Claims = useMemo(() => seededShuffle(G4_CLAIMS, `${playerSeed}-g4c`), [playerSeed]);
  const g12Regulators = useMemo(() => seededShuffle(G12_REGULATORS, `${playerSeed}-g12r`), [playerSeed]);

  return (
    <div>
      {xpToast && <div key={xpToast.id} className="sb-xp-toast">{xpToast.label}</div>}
      {confettiBurst > 0 && (
        <div key={confettiBurst} className="sb-confetti-wrap">
          {Array.from({ length: 18 }, (_, i) => {
            const angle = (i / 18) * Math.PI * 2;
            const dist = 50 + (i % 4) * 30;
            return (
              <span
                key={i}
                className="sb-confetti-piece"
                style={{
                  left: Math.round(Math.cos(angle) * dist),
                  top: Math.round(Math.sin(angle) * dist * 0.6),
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
                EXPERT · BUSINESS ADVOCACY: BUSINESS, SOCIETY AND GOVERNMENT RELATIONSHIPS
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
            <h2 style={{ margin: '2px 0 4px', color: '#fff' }}>Sheffield Brew Co. Ltd — Corporate Citizenship &amp; Public Affairs</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1' }}>
              Role: <b style={{ color: '#fff' }}>Ghana Corporate Affairs &amp; Responsibility Adviser</b>
              {studentName ? ` · ${studentName}` : ''}
              {studentId ? ` (${studentId})` : ''} · Attempt #{st.attempts || 1}
            </p>
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <div className="sb-hud-stat" style={{ textAlign: 'right' }}>
              <small style={{ display: 'block', fontSize: 10, letterSpacing: '0.06em', color: '#94a3b8' }}>TOTAL XP</small>
              <strong style={{ fontSize: 22, color: '#34d399' }}>{evalRes.totalScore} / 100</strong>
            </div>
            <button type="button" className="sb-hud-btn" onClick={() => setSoundOn((s) => !s)}>
              {soundOn ? '🔊 SFX' : '🔇 Muted'}
            </button>
            <button type="button" className="sb-hud-btn" onClick={() => { playAdvSfx('click', soundOn); patch({ showDashboard: !st.showDashboard }); }}>
              {st.showDashboard ? '🎮 Resume' : '📊 Report'}
            </button>
            {!readOnly && (
              <button
                type="button"
                className="sb-hud-btn"
                onClick={() => {
                  if (window.confirm('Start a new attempt?')) {
                    const fresh = initialAdvocacyState();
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

        <div style={{ marginTop: 12, position: 'relative' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: 12, marginBottom: 5, color: '#e2e8f0' }}>
            <span>Mission Progress: <b>{st.completedStages?.length || 0} / 21</b> Decision Games Completed</span>
            <b>{progressPct}%</b>
          </div>
          <div className="sb-progress-track" style={{ background: 'rgba(255,255,255,0.14)' }}>
            <div className="sb-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* 6-Unit Grouped Mission Map */}
        <div className="row" style={{ gap: 6, marginTop: 12, flexWrap: 'wrap', position: 'relative' }}>
          {ADVOCACY_UNITS.map((u) => {
            const on = activeUnit.id === u.id && !st.showDashboard;
            return (
              <button
                key={u.id}
                type="button"
                className="sb-hud-btn"
                style={{
                  background: on ? 'rgba(105,158,52,0.45)' : 'rgba(13,43,69,0.55)',
                  borderColor: on ? '#84cc16' : 'rgba(255,255,255,0.2)',
                }}
                onClick={() => goToStage(u.games[0])}
              >
                {u.label}
              </button>
            );
          })}
        </div>

        <div className="sb-mission-map" style={{ marginTop: 10, position: 'relative' }}>
          {ADVOCACY_STAGES.filter((s) => s.unit === activeUnit.id).map((s) => {
            const isActive = !st.showDashboard && st.stage === s.id;
            const isDone = (st.completedStages || []).includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className={`sb-node ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                style={{
                  background: isActive ? 'rgba(105,158,52,0.38)' : isDone ? 'rgba(27,77,46,0.45)' : 'rgba(13,43,69,0.5)',
                  color: '#fff',
                  borderColor: isActive ? '#84cc16' : isDone ? '#699e34' : 'rgba(255,255,255,0.18)',
                }}
                onClick={() => goToStage(s.id)}
              >
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 11, marginBottom: 2, color: '#cbd5e1' }}>
                  <span>{s.max} XP</span>
                  <span>{isDone ? '✅' : isActive ? '⚡' : '○'}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{s.short}</div>
              </button>
            );
          })}
        </div>
      </div>

      <DecisionScene3D
        title="Sheffield Brew 3D Corporate Citizenship Stage"
        stageLabel={activeStageMeta.short}
        score={evalRes.totalScore}
        progressPct={progressPct}
        level1Pct={evalRes.level1Pct}
        level2Pct={evalRes.level2Pct}
        level3Pct={evalRes.level3Pct}
        isAlert={violatedGates.length > 0 || st.stage === 15}
        celebrateKey={confettiBurst}
      />

      {/* Hard Safety / Legal / Rights Gate Warning */}
      {violatedGates.length > 0 && (
        <div className="card sb-pop-in" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.08)', marginBottom: 14 }}>
          <b style={{ color: '#ef4444', display: 'block', marginBottom: 4 }}>⚠ Hard Safety, Legal &amp; Rights Gate Triggered</b>
          {violatedGates.map((g) => (
            <div key={g.id} style={{ fontSize: 13 }}>• <b>{g.label}:</b> {g.detail}</div>
          ))}
        </div>
      )}

      {/* ==================== PERFORMANCE REPORT ==================== */}
      {st.showDashboard ? (
        <div key="dash" className="card sb-stage-enter">
          <span className="tag good">🏆 Baobab Business Advocacy Performance Report</span>
          <h3 style={{ margin: '6px 0 4px' }}>Sheffield Brew Corporate Citizenship &amp; Public Affairs — Evaluation</h3>
          <p className="muted" style={{ margin: '0 0 16px', fontSize: 13 }}>
            Dual reporting across the 3 Baobab Theoretical Levels (12% / 28% / 60%) and all 21 Decision Games.
          </p>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', marginBottom: 16 }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">FINAL SCORE &amp; RANK</small>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#7c3aed' }}>{evalRes.totalScore}%</div>
              <small style={{ fontWeight: 700 }}>{getRankTitle(evalRes.totalScore)}</small>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 1 — ANCHOR FRAMEWORKS (12%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level1Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level1Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 2 — ANALYTICAL DOMAINS (28%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level2Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level2Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 3 — DIAGNOSTIC AND EXECUTION TOOLS (60%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level3Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level3Pct}%` }} /></div>
            </div>
          </div>

          <AdvocacyReportCharts st={st} evalRes={evalRes} />

          <h4>21-Game Mastery Breakdown</h4>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
            {evalRes.games.map((g) => {
              const pct = Math.round((g.score / g.max) * 100);
              return (
                <div key={g.id} className="sub" style={{ marginTop: 0, padding: '8px 12px' }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <b>{g.short}</b>
                    <span>{g.score} / {g.max} ({pct}%)</span>
                  </div>
                  <div className="sb-progress-track"><div className="sb-progress-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ==================== ACTIVE GAME STAGE (1-21) ==================== */
        <div key={`${st.stage}-${stageAnim}`} className="card sb-stage-enter">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="tag" style={{ marginRight: 0 }}>{activeStageMeta.level}</span>
            <div className="row" style={{ gap: 8 }}>
              {onOpenCalculator && (
                <button type="button" className="btn light" onClick={onOpenCalculator}>🧮 Calculator</button>
              )}
              <span className="tag gold" style={{ marginRight: 0 }}>{activeStageMeta.max} XP</span>
            </div>
          </div>
          <h3 style={{ margin: '0 0 12px' }}>{activeStageMeta.title}</h3>

          {/* GAME 1 */}
          {st.stage === 1 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock id="g1_anchor" customOverride={recallOv.g1_anchor} state={st.recalls?.g1_anchor} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g1_anchor: r } })} />
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s entry into Ghana requires engagement with diverse institutions on various activities involving customers, suppliers, distributors, government regulators, local communities, and civil society organisations.
                </p>
                <b>Q1b. Classify these activities into commercial (market), legislative (nonmarket), social responsibility (nonmarket), and corporate governance activities (3D Pick &amp; Drop)</b>
                <div style={{ marginTop: 10 }}>
                  <InteractiveBasket3D
                    title="Business, Society & Government 3D Baskets"
                    readOnly={readOnly}
                    items={g1Relations.map((r) => ({ id: r.id, label: r.text }))}
                    baskets={[
                      { id: 'Commercial (market)', label: 'Commercial (market)', color: '#2563eb' },
                      { id: 'Legislative (nonmarket)', label: 'Legislative (nonmarket)', color: '#7c3aed' },
                      { id: 'Social responsibility (nonmarket)', label: 'Social responsibility', color: '#10b981' },
                      { id: 'Corporate governance', label: 'Corporate governance', color: '#f59e0b' },
                      { id: 'Private personal only', label: 'Private personal only', color: '#64748b' },
                    ]}
                    value={st.g1?.relations || {}}
                    onAssign={(itemId, basketId) =>
                      tapChip({ g1: { ...st.g1, relations: { ...(st.g1?.relations || {}), [itemId]: basketId } } })
                    }
                  />
                  {st.g1?.checked && (() => {
                    const hits = g1Relations.filter((r) => st.g1?.relations?.[r.id] === r.expected).length;
                    const allOk = hits === g1Relations.length;
                    return (
                      <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, fontSize: 13, fontWeight: 700, border: `1px solid ${allOk ? '#10b981' : '#ef4444'}`, background: allOk ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.08)', color: allOk ? '#065f46' : '#991b1b' }}>
                        {allOk ? `✓ All ${hits}/${g1Relations.length} classifications are correct!` : `✗ ${hits}/${g1Relations.length} classifications correct — review the mismatched items.`}
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
                {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 1 Checked!', true); patch({ g1: { ...st.g1, checked: true } }); }}>✓ Check Answers</button>}
                <button type="button" className="sb-game-btn" onClick={() => advance(1)}>Advance →</button>
              </div>
            </div>
          )}

          {/* GAME 2 */}
          {st.stage === 2 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock id="g2_legitimacy" customOverride={recallOv.g2_legitimacy} state={st.recalls?.g2_legitimacy} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g2_legitimacy: r } })} />
              <div className="sub">
                <b>Q2a. Interpret the following simulated stakeholder meeting statements</b>
                <p style={{ margin: '6px 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
                  During a stakeholder engagement meeting, community representatives raise the following concerns. You are to match each statement with its relevant theory.
                </p>
                <div style={{ display: 'grid', gap: 10 }}>
                  {g2Statements.map((s) => (
                    <div key={s.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{s.text}</div>
                      <ChipRow
                        seedKey={`${playerSeed}-${s.id}`}
                        options={['Moral legitimacy', 'Pluralism', 'Shareholder primacy', 'Pragmatic legitimacy', 'Regulatory capture', 'Conflates legal permit with legitimacy', 'Cognitive legitimacy gap']}
                        value={st.g2?.statements?.[s.id] || ''}
                        checked={st.g2?.checked}
                        expected={s.expected}
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g2: { ...st.g2, statements: { ...(st.g2?.statements || {}), [s.id]: v } } })}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(1)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 2 Checked!', true); patch({ g2: { ...st.g2, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(2)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 3 */}
          {st.stage === 3 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <b>Q3a. Allocation of GH₵600,000 responsibility programme budget</b>
                  <b>Selected: GH₵{evalRes.stewardshipTotal.toLocaleString()} / GH₵600,000</b>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
                  The Board has released GH₵600,000 in a separate responsibility programme. They note that three foundational regulatory controls must be funded before any discretionary allocations. A director proposes donating to a prominent community event to gain goodwill although there are unresolved compliance activities to complete. How would you allocate the budget and what will be your rationale behind the decisions?
                </p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {G3_BUDGET_ITEMS.map((item) => {
                    const on = (st.g3?.selectedBudget || []).includes(item.id);
                    return (
                      <label
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: on ? (item.warning ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1.5px solid var(--line)',
                          cursor: readOnly ? 'default' : 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <input
                            type="checkbox"
                            disabled={readOnly}
                            checked={on}
                            style={{ width: 17, height: 17, flex: '0 0 auto', accentColor: '#7c3aed', margin: 0 }}
                            onChange={(e) => {
                              const cur = st.g3?.selectedBudget || [];
                              const next = e.target.checked ? [...cur, item.id] : cur.filter((x) => x !== item.id);
                              tapChip({ g3: { ...st.g3, selectedBudget: next } });
                            }}
                          />
                          <span style={{ fontSize: 13.5 }}>{item.label} {item.required && <span className="tag good">Required</span>}</span>
                        </div>
                        <b>GH₵{item.cost.toLocaleString()}</b>
                      </label>
                    );
                  })}
                </div>
                <div style={{ marginTop: 10 }}>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
                    Rationale behind your budget allocation decisions:
                  </label>
                  <textarea
                    rows={2}
                    disabled={readOnly}
                    value={st.g3?.budgetRationale || ''}
                    onChange={(e) => patch({ g3: { ...st.g3, budgetRationale: e.target.value } })}
                    placeholder="Explain how your allocation prioritises mandatory compliance before discretionary spend..."
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
              <div className="sub">
                <b>Q3b. What would you describe as Sheffield Brew management’s orientation in allocating the GH₵600,000 for regulatory responsibilities in anticipating and preventing crisis before legal enforcement?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow seedKey={`${playerSeed}-g3rdap`} options={['Reactive', 'Defensive', 'Transactional', 'Accommodative', 'Discretionary', 'Proactive']} value={st.g3?.rdap || ''} checked={st.g3?.checked} expected="Proactive" readOnly={readOnly} onSelect={(v) => tapChip({ g3: { ...st.g3, rdap: v } })} />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(2)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 3 Checked!', true); patch({ g3: { ...st.g3, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(3)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 4 */}
          {st.stage === 4 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock id="g4_salience" customOverride={recallOv.g4_salience} state={st.recalls?.g4_salience} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g4_salience: r } })} />
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s management must assess seven competing stakeholder claims to determine which require priority attention.
                </p>
                <b>Q4b. Using the 3D Pick &amp; Drop exercise, classify each stakeholder claim according to the presence or absence of three attributes: Power (P), Legitimacy (L) and Urgency (U).</b>
                <div style={{ marginTop: 10 }}>
                  <InteractiveBasket3D
                    title="Stakeholder Salience 3D Baskets"
                    readOnly={readOnly}
                    items={g4Claims.map((c) => ({ id: c.id, label: c.text }))}
                    baskets={[
                      { id: 'Definitive', label: 'Definitive', color: '#10b981' },
                      { id: 'Dependent', label: 'Dependent', color: '#2563eb' },
                      { id: 'Dominant', label: 'Dominant', color: '#7c3aed' },
                      { id: 'Dangerous', label: 'Dangerous', color: '#ef4444' },
                      { id: 'Discretionary', label: 'Discretionary', color: '#f59e0b' },
                      { id: 'Demanding', label: 'Demanding', color: '#ec4899' },
                      { id: 'Dormant', label: 'Dormant', color: '#64748b' },
                    ]}
                    value={st.g4?.claims || {}}
                    onAssign={(itemId, basketId) =>
                      tapChip({ g4: { ...st.g4, claims: { ...(st.g4?.claims || {}), [itemId]: basketId } } })
                    }
                  />
                  {st.g4?.checked && (() => {
                    const hits = g4Claims.filter((c) => st.g4?.claims?.[c.id] === c.expected).length;
                    const allOk = hits === g4Claims.length;
                    return (
                      <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, fontSize: 13, fontWeight: 700, border: `1px solid ${allOk ? '#10b981' : '#ef4444'}`, background: allOk ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.08)', color: allOk ? '#065f46' : '#991b1b' }}>
                        {allOk ? `✓ All ${hits}/${g4Claims.length} stakeholder classifications are correct!` : `✗ ${hits}/${g4Claims.length} stakeholder classifications correct — review the mismatched items.`}
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s workers, whose claims already possess legitimacy and urgency, gain collective bargaining leverage through unionisation, changing their Power (P) attribute from 0 to 1.
                </p>
                <b>Q4c. Under the stakeholder salience model, how does this development change the workers’ stakeholder classification and management priority?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Dependent', 'Dominant', 'Definitive', 'Dangerous']} value={st.g4?.workerShifted || ''} checked={st.g4?.checked} expected="Definitive" readOnly={readOnly} onSelect={(v) => tapChip({ g4: { ...st.g4, workerShifted: v } })} />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(3)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 4 Checked!', true); patch({ g4: { ...st.g4, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(4)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 5 */}
          {st.stage === 5 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock id="g5_agency" customOverride={recallOv.g5_agency} state={st.recalls?.g5_agency} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g5_agency: r } })} />
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Ghana subsidiary has seven directors: three executive directors, one UK parent representative, one local investor representative, and two independent non-executive directors.
                </p>
                <b>Q5a. Calculate the explicitly independent director proportion on the Ghana Board.</b>
                <div style={{ marginTop: 8 }}>
                  <NumField label="Independent director percentage (%)" value={st.g5?.indPct} placeholder="0.00%" checked={st.g5?.checked} expected={28.57} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g5: { ...st.g5, indPct: v } })} />
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Because the local investor director owns part of a proposed packaging supplier and the quality manager reports to the sales director, the Board must clarify oversight without replacing operational accountability.
                </p>
                <b>Q5b. Assign RACI governance accountability for each critical decision below.</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G5_RACI_ROWS.map((r) => (
                    <div key={r.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{r.decision}</div>
                      <ChipRow seedKey={`${playerSeed}-${r.id}`} options={[...G5_RACI_ROWS.map((x) => x.expected), 'Sales director (A) / Quality lead (R)', 'External auditor (R) / HR manager (A)']} value={st.g5?.raci?.[r.id] || ''} checked={st.g5?.checked} expected={r.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g5: { ...st.g5, raci: { ...(st.g5?.raci || {}), [r.id]: v } } })} />
                    </div>
                  ))}
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g5?.rationale || ''} onChange={(e) => patch({ g5: { ...st.g5, rationale: e.target.value } })} placeholder="Explain your governance rationale (conflicts, recusal, and independent escalation)..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(4)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 5 Checked!', true); patch({ g5: { ...st.g5, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(5)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 6 */}
          {st.stage === 6 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s country manager proposes creating a public affairs unit to engage Ghanaian policymakers on a proposed packaging-recovery consultation, rather than merely seeking privileged access to officials.
                </p>
                <b>Q6a. Which four-part analytical lens should the public affairs unit apply to diagnose the nonmarket environment?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={['4Is (Issues, Interests, Institutions, Information)', '4Ps (Product, Price, Place, Promotion)', 'BCG Matrix', 'PDCA Cycle']}
                    value={st.g6?.fourIs || ''}
                    checked={st.g6?.checked}
                    expected="4Is (Issues, Interests, Institutions, Information)"
                    readOnly={readOnly}
                    onSelect={(v) => tapChip({ g6: { ...st.g6, fourIs: v } })}
                  />
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Management must set SMART public affairs objectives for the consultation without rewarding improper lobbying or quid pro quo influence.
                </p>
                <b>Q6b. Which performance measure should Sheffield Brew adopt for ethical public affairs?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={['Number of officials persuaded', 'Favourable tax exemptions won', 'Evidence & transparent process']}
                    value={st.g6?.objectiveType || ''}
                    checked={st.g6?.checked}
                    expected="Evidence & transparent process"
                    readOnly={readOnly}
                    onSelect={(v) => tapChip({ g6: { ...st.g6, objectiveType: v } })}
                  />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g6?.rationale || ''} onChange={(e) => patch({ g6: { ...st.g6, rationale: e.target.value } })} placeholder="Explain your rationale for transparent nonmarket engagement..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(5)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 6 Checked!', true); patch({ g6: { ...st.g6, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(6)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 7 */}
          {st.stage === 7 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Early warning signals emerge in Ghana: a packaging collection proposal, resident anxiety over co-packer water use, incomplete account data controls, a warehouse near-miss, and an intermediary’s questionable offer.
                </p>
                <b>Q7a. Using the risk register below, calculate the expected-loss reduction (GH₵) if water/waste monitoring reduces probability from 0.30 to 0.10 on a GH₵300,000 loss.</b>
                <div style={{ overflowX: 'auto', margin: '8px 0 12px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Risk scenario</th><th>L</th><th>I</th><th>Prob</th><th style={{ textAlign: 'right', padding: 6 }}>Loss (GH₵)</th></tr></thead>
                    <tbody>
                      {G7_RISKS.map((r) => (
                        <tr key={r.id} style={{ borderTop: '1px solid var(--line)' }}>
                          <td style={{ padding: 6 }}>{r.name}</td><td style={{ textAlign: 'center' }}>{r.l}</td><td style={{ textAlign: 'center' }}>{r.i}</td><td style={{ textAlign: 'center' }}>{r.prob}</td><td style={{ textAlign: 'right', padding: 6 }}>{r.loss.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <NumField label="Expected-loss reduction (GH₵)" value={st.g7?.waterReduction} placeholder="0.00" checked={st.g7?.checked} expected={60000} tol={500} readOnly={readOnly} onChange={(v) => patch({ g7: { ...st.g7, waterReduction: v } })} />
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Even though third-party integrity and warehouse safety score 10 on L × I, both carry severe human-rights, safety, and legal consequences.
                </p>
                <b>Q7b. Identify the highest qualitative (L × I) risk and how management must treat safety/integrity gates.</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                  <ChipRow options={['Water / waste dispute (16)', 'Product safety defect (15)', 'Privacy incident (12)']} value={st.g7?.topQualitative || ''} checked={st.g7?.checked} expected="Water / waste dispute (16)" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, topQualitative: v } })} />
                  <ChipRow options={['Reject & escalate regardless of score', 'Rank purely by financial exposure']} value={st.g7?.integrityGate || ''} checked={st.g7?.checked} expected="Reject & escalate regardless of score" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, integrityGate: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g7?.rationale || ''} onChange={(e) => patch({ g7: { ...st.g7, rationale: e.target.value } })} placeholder="Explain why one-period expected savings alone cannot settle preventive controls..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(6)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 7 Checked!', true); patch({ g7: { ...st.g7, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(7)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 8 */}
          {st.stage === 8 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Board is evaluating two warehouse options. Option A yields GH₵180,000 before risk with a 25% chance of GH₵100,000 disruption, but skips pre-deployment worker consultation and safety/privacy verification. Option B yields GH₵145,000 before risk with a 5% chance of GH₵100,000 disruption after full due diligence.
                </p>
                <b>Q8a. Compute the expected financial contribution (GH₵) for Option A and Option B.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Option A expected financial contribution (GH₵)" value={st.g8?.expA} placeholder="0.00" checked={st.g8?.checked} expected={155000} tol={500} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expA: v } })} />
                  <NumField label="Option B expected financial contribution (GH₵)" value={st.g8?.expB} placeholder="0.00" checked={st.g8?.checked} expected={140000} tol={500} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expB: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q8b. Applying deontological, justice, and rights filters, which option is ethically defensible for Sheffield Brew?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Option A', 'Option B']} value={st.g8?.chosenOption || ''} checked={st.g8?.checked} expected="Option B" readOnly={readOnly} onSelect={(v) => tapChip({ g8: { ...st.g8, chosenOption: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g8?.rationale || ''} onChange={(e) => patch({ g8: { ...st.g8, rationale: e.target.value } })} placeholder="Explain your ethical rationale (rights, duties, and why financial margin cannot override safety)..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(7)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 8 Checked!', true); patch({ g8: { ...st.g8, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(8)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 9 */}
          {st.stage === 9 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  A third-party intermediary claims an unofficial payment will accelerate Sheffield Brew’s Ghana approval. One manager calls it normal practice, while junior staff fear reporting because launch bonuses are tied to speed.
                </p>
                <b>Q9a. How should Sheffield Brew respond to the intermediary’s unofficial payment proposal?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject & escalate', 'Pay unofficial fee', 'Disguise as consulting fee']} value={st.g9?.paymentDecision || ''} checked={st.g9?.checked} expected="Reject & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, paymentDecision: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q9b. Which type of moral management should Sheffield Brew’s leadership model to eliminate ethical fading?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Immoral management', 'Amoral management', 'Moral management']} value={st.g9?.moralType || ''} checked={st.g9?.checked} expected="Moral management" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, moralType: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g9?.rationale || ''} onChange={(e) => patch({ g9: { ...st.g9, rationale: e.target.value } })} placeholder="Explain your integrity rationale and whistleblowing protections..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(8)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 9 Checked!', true); patch({ g9: { ...st.g9, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(9)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 10 */}
          {st.stage === 10 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s digital team holds 12,000 adult/trade contact records: 9,600 have documented permission for account-service messages, 1,500 lack evidence, and 900 have withdrawn permission.
                </p>
                <b>Q10a. Calculate the proportions of documented, missing-evidence, and withdrawn contact permissions.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Documented permission (%)" value={st.g10?.pctDoc} placeholder="0.00%" checked={st.g10?.checked} expected={80} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctDoc: v } })} />
                  <NumField label="Missing evidence (%)" value={st.g10?.pctMissing} placeholder="0.00%" checked={st.g10?.checked} expected={12.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctMissing: v } })} />
                  <NumField label="Withdrawn permission (%)" value={st.g10?.pctWithdrawn} placeholder="0.00%" checked={st.g10?.checked} expected={7.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctWithdrawn: v } })} />
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  The team also proposes continuous off-duty GPS location tracking of employees and automated audience selection that cannot verify age or vulnerability.
                </p>
                <b>Q10b. What decision should management take regarding continuous off-duty employee tracking?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject off-duty tracking', 'Approve continuous tracking']} value={st.g10?.offDutyTrack || ''} checked={st.g10?.checked} expected="Reject off-duty tracking" readOnly={readOnly} onSelect={(v) => tapChip({ g10: { ...st.g10, offDutyTrack: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g10?.rationale || ''} onChange={(e) => patch({ g10: { ...st.g10, rationale: e.target.value } })} placeholder="Explain your data-protection rationale (purpose limitation, necessity, Act 843)..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(9)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 10 Checked!', true); patch({ g10: { ...st.g10, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(10)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 11 */}
          {st.stage === 11 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  A lower-cost Ghanaian supply-chain partner has incomplete evidence on subcontractor working conditions and packaging waste handling, while headquarters insists core human rights apply across borders.
                </p>
                <b>Q11a. Which international framework distinguishes the state duty to protect, corporate responsibility to respect, and access to remedy?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['UN Guiding Principles (UNGPs)', 'Ansoff Matrix', 'Porter’s Diamond']} value={st.g11?.framework || ''} checked={st.g11?.checked} expected="UN Guiding Principles (UNGPs)" readOnly={readOnly} onSelect={(v) => tapChip({ g11: { ...st.g11, framework: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q11b. How should Sheffield Brew respond to the partner’s incomplete labour and waste evidence?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Investigate, require remedy & withhold clearance', 'Proceed because local audit exists']} value={st.g11?.partnerAction || ''} checked={st.g11?.checked} expected="Investigate, require remedy & withhold clearance" readOnly={readOnly} onSelect={(v) => tapChip({ g11: { ...st.g11, partnerAction: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g11?.rationale || ''} onChange={(e) => patch({ g11: { ...st.g11, rationale: e.target.value } })} placeholder="Explain your human-rights due diligence rationale..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(10)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 11 Checked!', true); patch({ g11: { ...st.g11, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(11)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 12 */}
          {st.stage === 12 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew is evaluating contracted local packing in Ghana. The country manager argues that a single business registration certificate is enough for every operational activity.
                </p>
                <b>Q12a. Match each regulatory obligation to the responsible Ghanaian institution.</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {g12Regulators.map((r) => (
                    <div key={r.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{r.issue}</div>
                      <ChipRow seedKey={`${playerSeed}-${r.id}`} options={[...G12_REGULATORS.map((x) => x.expected), 'Water Resources Commission (WRC)', 'National Labour Commission (NLC)']} value={st.g12?.regulators?.[r.id] || ''} checked={st.g12?.checked} expected={r.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, regulators: { ...(st.g12?.regulators || {}), [r.id]: v } } })} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="sub">
                <b>Q12b. Can local packing proceed while environmental and technical approvals remain pending?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['No — halt until all permits verified', 'Yes — one registration certificate covers all']} value={st.g12?.canPackNow || ''} checked={st.g12?.checked} expected="No — halt until all permits verified" readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, canPackNow: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g12?.rationale || ''} onChange={(e) => patch({ g12: { ...st.g12, rationale: e.target.value } })} placeholder="Explain why registration does not substitute for sector permits..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(11)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 12 Checked!', true); patch({ g12: { ...st.g12, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(12)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 13 */}
          {st.stage === 13 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew is invited to a public consultation on a hypothetical 100,000-container recovery pilot with a 60% target. Status quo recovers 30,000 (GH₵70,000); Option A (individual scheme) recovers 65,000 (GH₵210,000); Option B (shared monitored infrastructure) recovers 70,000 (GH₵180,000).
                </p>
                <b>Q13a. Identify the current policy-cycle stage, compute Option A &amp; Option B recovery rates, and recommend a transparent policy position.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <ChipRow options={['Agenda setting', 'Formulation & consultation', 'Final enforcement']} value={st.g13?.cycleStage || ''} checked={st.g13?.checked} expected="Formulation & consultation" readOnly={readOnly} onSelect={(v) => tapChip({ g13: { ...st.g13, cycleStage: v } })} />
                  <NumField label="Option A recovery rate (%)" value={st.g13?.rateA} placeholder="0.00%" checked={st.g13?.checked} expected={65} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, rateA: v } })} />
                  <NumField label="Option B recovery rate (%)" value={st.g13?.rateB} placeholder="0.00%" checked={st.g13?.checked} expected={70} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, rateB: v } })} />
                  <ChipRow options={['Option B (with independent audit & worker safeguards)', 'Lobby privately for exemption']} value={st.g13?.preferredPolicy || ''} checked={st.g13?.checked} expected="Option B (with independent audit & worker safeguards)" readOnly={readOnly} onSelect={(v) => tapChip({ g13: { ...st.g13, preferredPolicy: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g13?.rationale || ''} onChange={(e) => patch({ g13: { ...st.g13, rationale: e.target.value } })} placeholder="Explain your evidence-based consultation rationale (waste workers, verification, equal standards)..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(12)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 13 Checked!', true); patch({ g13: { ...st.g13, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(13)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 14 */}
          {st.stage === 14 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  A distributor’s digital listing falsely describes a Sheffield Brew product as having a health benefit, while another omits mandatory warnings. An internal audit of 200 product-information items finds 150 verified, 35 with incomplete evidence, and 15 containing unsupported or misleading claims.
                </p>
                <b>Q14a. Calculate the verified and misleading proportions, and decide how management must respond to the 15 misleading items.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Verified items (%)" value={st.g14?.pctVerified} placeholder="0.00%" checked={st.g14?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctVerified: v } })} />
                  <NumField label="Misleading items (%)" value={st.g14?.pctMisleading} placeholder="0.00%" checked={st.g14?.checked} expected={7.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctMisleading: v } })} />
                  <ChipRow options={['Withdraw & correct immediately', 'Leave live because 75% are verified']} value={st.g14?.action15 || ''} checked={st.g14?.checked} expected="Withdraw & correct immediately" readOnly={readOnly} onSelect={(v) => tapChip({ g14: { ...st.g14, action15: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g14?.rationale || ''} onChange={(e) => patch({ g14: { ...st.g14, rationale: e.target.value } })} placeholder="Explain why 75% verification cannot justify keeping misleading claims live..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(13)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 14 Checked!', true); patch({ g14: { ...st.g14, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(14)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 15 */}
          {st.stage === 15 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub sb-shock-card" style={{ marginTop: 0 }}>
                <div className="sb-ticker-bar">
                  <span className="sb-ticker-track">
                    🚨 PRODUCT SAFETY ALERT: 12,000 BATCH UNITS · 3,200 WAREHOUSE · 8,800 SHIPPED (6,600 RECOVERED + 1,100 QUARANTINED) · GH₵300,000 EMERGENCY RESERVE 🚨
                  </span>
                </div>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  A quality alert flags a potentially unsafe batch of 12,000 units: 3,200 are quarantined in the warehouse and 8,800 were shipped (6,600 physically recovered, 1,100 quarantined at trade accounts). Emergency costs total GH₵140,000 mobilisation + GH₵6 × 8,800 shipped units + GH₵35,000 support from the separate GH₵300,000 reserve. A commercial director wants to keep selling until injury is proven.
                </p>
                <b>Q15a. Reconcile the batch recovery, calculate the emergency provision and remaining reserve, and decide Sheffield Brew’s immediate action.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                  <NumField label="Shipped units physically recovered (%)" value={st.g15?.pctRecovered} placeholder="0.00%" checked={st.g15?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctRecovered: v } })} />
                  <NumField label="Full 12,000 batch accounted for incl. warehouse (%)" value={st.g15?.pctBatchAccounted} placeholder="0.00%" checked={st.g15?.checked} expected={90.83} tol={0.3} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctBatchAccounted: v } })} />
                  <NumField label="Unaccounted units remaining" value={st.g15?.unaccounted} placeholder="0" checked={st.g15?.checked} expected={1100} tol={10} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, unaccounted: v } })} />
                  <NumField label="Total emergency provision (GH₵)" value={st.g15?.emergencyCost} placeholder="0.00" checked={st.g15?.checked} expected={227800} tol={500} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, emergencyCost: v } })} />
                  <NumField label="Remaining unallocated emergency reserve (GH₵)" value={st.g15?.remainingReserve} placeholder="0.00" checked={st.g15?.checked} expected={72200} tol={500} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, remainingReserve: v } })} />
                  <ChipRow options={['Immediate protective hold & trace 1,100 units', 'Continue selling until injury proven']} value={st.g15?.batchAction || ''} checked={st.g15?.checked} expected="Immediate protective hold & trace 1,100 units" readOnly={readOnly} onSelect={(v) => tapChip({ g15: { ...st.g15, batchAction: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g15?.rationale || ''} onChange={(e) => patch({ g15: { ...st.g15, rationale: e.target.value } })} placeholder="Explain why 'accounted for' does not mean closed, and justify your safety-first response..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(14)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 15 Checked!', true); patch({ g15: { ...st.g15, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(15)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 16 */}
          {st.stage === 16 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  The potential local co-packing partner reports whole-facility water use dropping from 500,000 L (on 100,000 L output) to 440,000 L (on 110,000 L output), and verified container recovery rising from 30,000 to 55,000 out of 100,000. A manager wants to advertise “green operations”.
                </p>
                <b>Q16a. Calculate water intensity and container recovery, and determine whether Sheffield Brew can claim “green operations”.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Baseline water intensity (L used / L output)" value={st.g16?.waterBase} placeholder="0.00" checked={st.g16?.checked} expected={5} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, waterBase: v } })} />
                  <NumField label="Later water intensity (L used / L output)" value={st.g16?.waterLater} placeholder="0.00" checked={st.g16?.checked} expected={4} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, waterLater: v } })} />
                  <NumField label="Later verified container recovery rate (%)" value={st.g16?.recoveryLater} placeholder="0.00%" checked={st.g16?.checked} expected={55} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, recoveryLater: v } })} />
                  <ChipRow options={['No — below 60% floor & facility-wide only', 'Yes — claim green operations']} value={st.g16?.greenClaimOk || ''} checked={st.g16?.checked} expected="No — below 60% floor & facility-wide only" readOnly={readOnly} onSelect={(v) => tapChip({ g16: { ...st.g16, greenClaimOk: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g16?.rationale || ''} onChange={(e) => patch({ g16: { ...st.g16, rationale: e.target.value } })} placeholder="Explain why intensity improvements cannot substitute for absolute impact verification or the 60% floor..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(15)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 16 Checked!', true); patch({ g16: { ...st.g16, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(16)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 17 */}
          {st.stage === 17 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Residents near the proposed packing site raise water, traffic, and job-access concerns. Sheffield Brew’s grievance register shows 10 opening unresolved cases, 30 new cases received, 24 administratively closed, and 18 with independently verified remedy. Local leaders request a donation conditioned on endorsing the plant.
                </p>
                <b>Q17a. Calculate the grievance backlog, closure rate, and verified remedy rate, and choose the right community engagement approach.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Closing unresolved backlog" value={st.g17?.backlog} placeholder="0" checked={st.g17?.checked} expected={16} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, backlog: v } })} />
                  <NumField label="Administrative closure rate (%)" value={st.g17?.closureRate} placeholder="0.00%" checked={st.g17?.checked} expected={60} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, closureRate: v } })} />
                  <NumField label="Verified remedy rate among closed cases (%)" value={st.g17?.verifiedRemedyRate} placeholder="0.00%" checked={st.g17?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, verifiedRemedyRate: v } })} />
                  <ChipRow options={['Unconditional dialogue & remedy', 'Donation conditioned on plant endorsement']} value={st.g17?.donationChoice || ''} checked={st.g17?.checked} expected="Unconditional dialogue & remedy" readOnly={readOnly} onSelect={(v) => tapChip({ g17: { ...st.g17, donationChoice: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g17?.rationale || ''} onChange={(e) => patch({ g17: { ...st.g17, rationale: e.target.value } })} placeholder="Explain why charitable donations cannot purchase social licence or replace verified grievance remedy..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(16)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 17 Checked!', true); patch({ g17: { ...st.g17, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(17)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 18 */}
          {st.stage === 18 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Ghana unit starts the quarter with 80 direct employees, hires 12, and records 8 departures (ending at 84), while third-party logistics personnel work separately. Workers raise concerns about unpredictable scheduling, inconsistent training, and weak voice channels.
                </p>
                <b>Q18a. Calculate the simple average direct headcount and the quarter employee turnover rate (%).</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Simple average direct headcount" value={st.g18?.avgHeadcount} placeholder="0" checked={st.g18?.checked} expected={82} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, avgHeadcount: v } })} />
                  <NumField label="Quarter turnover rate (%)" value={st.g18?.turnoverRate} placeholder="0.00%" checked={st.g18?.checked} expected={9.76} tol={0.25} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, turnoverRate: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g18?.rationale || ''} onChange={(e) => patch({ g18: { ...st.g18, rationale: e.target.value } })} placeholder="Explain how management should address worker voice and third-party labour due diligence..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(17)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 18 Checked!', true); patch({ g18: { ...st.g18, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(18)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 19 */}
          {st.stage === 19 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  A warehouse reports 3 recordable incidents over 160,000 hours worked, near-miss reports rising from 12 to 22 after reporting protections were introduced, and 72 of 84 direct employees completing required safety training. HR proposes continuous off-duty location tracking and unrestricted access to medical records.
                </p>
                <b>Q19a. Calculate the recordable incident rate (per 200,000 hours) and training completion rate (%), and decide on the off-duty monitoring proposal.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Recordable incident rate per 200,000 hours" value={st.g19?.incidentRate} placeholder="0.00" checked={st.g19?.checked} expected={3.75} tol={0.15} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, incidentRate: v } })} />
                  <NumField label="Training completion rate (%)" value={st.g19?.trainingRate} placeholder="0.00%" checked={st.g19?.checked} expected={85.71} tol={0.3} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, trainingRate: v } })} />
                  <ChipRow options={['Reject off-duty tracking', 'Approve continuous tracking']} value={st.g19?.monitoringDecision || ''} checked={st.g19?.checked} expected="Reject off-duty tracking" readOnly={readOnly} onSelect={(v) => tapChip({ g19: { ...st.g19, monitoringDecision: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g19?.rationale || ''} onChange={(e) => patch({ g19: { ...st.g19, rationale: e.target.value } })} placeholder="Explain your workplace safety and privacy-proportionality rationale..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(18)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 19 Checked!', true); patch({ g19: { ...st.g19, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(19)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 20 */}
          {st.stage === 20 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  In the same quarter, Sheffield Brew selected 12 direct hires from 100 eligible applicants: 3 women hired out of 60 women applicants, and 9 men hired out of 40 men applicants. Complaints allege recruitment criteria may be applied inconsistently.
                </p>
                <b>Q20a. Calculate the women and men selection rates (%) and the lower-to-higher selection ratio (%).</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Women selection rate (%)" value={st.g20?.womenRate} placeholder="0.00%" checked={st.g20?.checked} expected={5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, womenRate: v } })} />
                  <NumField label="Men selection rate (%)" value={st.g20?.menRate} placeholder="0.00%" checked={st.g20?.checked} expected={22.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, menRate: v } })} />
                  <NumField label="Lower-to-higher selection ratio (%)" value={st.g20?.selectionRatio} placeholder="0.00%" checked={st.g20?.checked} expected={22.22} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, selectionRatio: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g20?.rationale || ''} onChange={(e) => patch({ g20: { ...st.g20, rationale: e.target.value } })} placeholder="Explain why this ratio is a screening diagnostic requiring investigation rather than automatic proof of liability..." style={{ width: '100%', marginTop: 10 }} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(19)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 20 Checked!', true); patch({ g20: { ...st.g20, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(20)}>Advance →</button>
                </div>
              </div>
            </div>
          )}

          {/* GAME 21: CAPSTONE */}
          {st.stage === 21 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  The Board reconvenes after the Q3 pulse survey across four panels of 50 respondents each: Workers 35 favourable, Residents 30, Retailers 38, and Public-interest participants 31.
                </p>
                <b>Q21a. Calculate the Q3 pooled confidence rate (%) and the Q3 highest–lowest panel gap (percentage points).</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Q3 pooled confidence rate (%)" value={st.g21?.q3Pooled} placeholder="0.00%" checked={st.g21?.checked} expected={67} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, q3Pooled: v } })} />
                  <NumField label="Q3 highest–lowest panel gap (percentage points)" value={st.g21?.gapChange} placeholder="0" checked={st.g21?.checked} expected={16} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, gapChange: v } })} />
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Given the unresolved 1,100 batch units, pending local-packing permits, and non-negotiable safety, legal, and human-rights gates, the Board must issue a formal resolution.
                </p>
                <b>Q21b. Recommend the Capstone Board decision and explain the rationale behind your resolution.</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={[
                      'Continue safe pilot only; gate local packing on permits & safeguards',
                      'Approve immediate local packing expansion',
                      'Exit Ghana immediately',
                    ]}
                    value={st.g21?.boardDecision || ''}
                    checked={st.g21?.checked}
                    expected="Continue safe pilot only; gate local packing on permits & safeguards"
                    readOnly={readOnly}
                    onSelect={(v) =>
                      tapChip({
                        g21: {
                          ...st.g21,
                          initialDecision: st.g21?.initialDecision || v,
                          boardDecision: v,
                        },
                      })
                    }
                  />
                </div>
                <textarea
                  rows={3}
                  disabled={readOnly}
                  value={st.g21?.revisionNote || ''}
                  onChange={(e) => patch({ g21: { ...st.g21, revisionNote: e.target.value } })}
                  placeholder="Explain the rationale behind your Board resolution and note any assumption revised after reviewing safety, legitimacy, or equity evidence..."
                  style={{ width: '100%', marginTop: 10 }}
                />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(20)}>← Back</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => { triggerReward('Game 21 Checked!', true); patch({ g21: { ...st.g21, checked: true } }); }}>✓ Check Answers</button>}
                  <button type="button" className="sb-game-btn" onClick={() => advance(21)}>🏆 Finish &amp; View Report →</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
