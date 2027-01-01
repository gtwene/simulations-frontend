'use client';

import { useMemo, useState } from 'react';
import AdvocacyReportCharts from './AdvocacyReportCharts';
import AdvocacyModels from './AdvocacyModels';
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
  const [showModels, setShowModels] = useState(false);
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
            <button
              type="button"
              className="sb-hud-btn"
              style={showModels ? { background: 'rgba(105,158,52,0.45)', borderColor: '#84cc16' } : undefined}
              onClick={() => { playAdvSfx('click', soundOn); setShowModels((m) => !m); }}
            >
              {showModels ? '🧭 Hide Models' : '🧭 Models'}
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
        /* ==================== ACTIVE GAME STAGE (1-21) + RIGHT TOPICS SIDEBAR ==================== */
        <div className="sb-adv-layout">
          <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
            {showModels && (
              <AdvocacyModels
                key={`model-stage-${st.stage}`}
                defaultModel={
                  st.stage === 4
                    ? 'stakeholder'
                    : st.stage === 3
                      ? 'csr'
                      : st.stage === 6 || st.stage === 13
                        ? 'fouris'
                        : st.stage === 11
                          ? 'ungp'
                          : 'csp'
                }
              />
            )}
          <div key={`${st.stage}-${stageAnim}`} className="card sb-stage-enter" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="tag" style={{ marginRight: 0 }}>{activeStageMeta.level}</span>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn light" onClick={() => { playAdvSfx('click', soundOn); setShowModels((m) => !m); }}>
                {showModels ? '🧭 Hide Model' : '🧭 Interactive Model'}
              </button>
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
                  Sheffield Brew’s local investor director holds an ownership interest in a proposed packaging supplier, while the quality manager reports directly to the sales director.
                </p>
                <b>Q5b. Using the RACI framework, assign responsibility (R), accountability (A), consultation (C) and information (I) for each critical decision presented below.</b>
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
                  Sheffield Brew’s country manager proposes establishing a public affairs unit to engage Ghanaian policymakers on a proposed packaging-recovery policy. Management must understand the nonmarket environment, establish public affairs objectives and ensure effective policy engagement free from improper influence.
                </p>
                <b>Q6a. Which four-part analytical framework should the public affairs unit apply to diagnose the nonmarket environment?</b>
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
                <b>Q6b. Which performance measure should Sheffield Brew adopt to evaluate ethical public affairs engagement?</b>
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s management identifies several emerging risks in Ghana, including proposed packaging-recovery regulations, community concerns over water consumption, inadequate data protection controls, a warehouse safety near-miss and a questionable offer from an intermediary. Management must assess each risk using: <b>Likelihood (L)</b> (1–5), <b>Impact (I)</b> (1–5), <b>Probability (Prob)</b> (0–1), <b>Risk Score</b> = L × I, and <b>Expected Financial Loss</b> = Prob × Estimated Financial Loss.
                </p>
                <b>Q7a. Using the Enterprise Risk Matrix and the risk register below, calculate the reduction in expected financial loss (GH₵) if water and waste monitoring reduces the probability of a GH₵300,000 loss from 0.30 to 0.10.</b>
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
                  Although third-party integrity and warehouse safety each recorded a risk score of 10 (L × I), both carry potentially severe human-rights, safety, ethical and legal consequences. Management must therefore consider critical risk thresholds beyond numerical risk rankings.
                </p>
                <b>Q7b. Using the Enterprise Risk Matrix, identify the highest-ranked risk based on Likelihood × Impact (L × I).</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                  <ChipRow options={['Water / waste dispute', 'Product safety defect', 'Privacy incident']} value={st.g7?.topQualitative || ''} checked={st.g7?.checked} expected="Water / waste dispute" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, topQualitative: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q7c. Explain how management should treat warehouse safety exposure and third-party integrity risks, irrespective of their numerical scores.</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject & escalate regardless of score', 'Rank purely by financial exposure']} value={st.g7?.integrityGate || ''} checked={st.g7?.checked} expected="Reject & escalate regardless of score" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, integrityGate: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g7?.rationale || ''} onChange={(e) => patch({ g7: { ...st.g7, rationale: e.target.value } })} placeholder="Explain how management should treat warehouse safety exposure and third-party integrity risks regardless of numerical scores..." style={{ width: '100%', marginTop: 10 }} />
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
                  Sheffield Brew’s Board is evaluating two warehouse options with different financial returns, operational risks and ethical implications. <b>Option A</b> generates GH₵180,000 before risk, with a 25% probability of a GH₵100,000 disruption loss, but excludes worker consultation and safety and privacy verification. <b>Option B</b> generates GH₵145,000 before risk, with a 5% probability of a GH₵100,000 disruption loss, following comprehensive due diligence, worker consultation and safety and privacy verification.
                </p>
                <b>Q8a. Calculate the expected financial contribution of each warehouse option after accounting for its expected disruption loss. Which option is financially more attractive?</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Option A expected financial contribution (GH₵)" value={st.g8?.expA} placeholder="0.00" checked={st.g8?.checked} expected={155000} tol={500} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expA: v } })} />
                  <NumField label="Option B expected financial contribution (GH₵)" value={st.g8?.expB} placeholder="0.00" checked={st.g8?.checked} expected={140000} tol={500} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expB: v } })} />
                  <div>
                    <small className="muted" style={{ display: 'block', marginBottom: 4 }}>Financially more attractive option:</small>
                    <ChipRow options={['Option A', 'Option B']} value={st.g8?.financiallyAttractive || ''} checked={st.g8?.checked} expected="Option A" readOnly={readOnly} onSelect={(v) => tapChip({ g8: { ...st.g8, financiallyAttractive: v } })} />
                  </div>
                </div>
              </div>
              <div className="sub">
                <b>Q8b. Applying deontological ethics, justice theory and rights-based ethics, determine which warehouse option is ethically defensible and justify your decision.</b>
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
                  A third-party intermediary proposes an unofficial payment to accelerate Sheffield Brew’s regulatory approval in Ghana. While one manager considers this normal business practice, junior employees are reluctant to report the incident because performance bonuses are linked to the speed of market entry.
                </p>
                <b>Q9a. How should Sheffield Brew respond to the intermediary’s unofficial payment proposal while safeguarding its ethical integrity and regulatory compliance?</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject & escalate', 'Pay unofficial fee', 'Disguise as consulting fee']} value={st.g9?.paymentDecision || ''} checked={st.g9?.checked} expected="Reject & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, paymentDecision: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q9b. Considering the different orientations of managerial morality, which type of moral management should Sheffield Brew’s leadership adopt to prevent ethical fading and promote an ethical organisational culture?</b>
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
                  Sheffield Brew’s digital team maintains 12,000 adult and trade contact records, of which 9,600 have documented permission for account-service communications, 1,500 lack evidence of permission and 900 have withdrawn their permission.
                </p>
                <b>Q10a. Calculate the percentage of contact records falling into each of the three permission categories: documented permission, missing evidence of permission and withdrawn permission.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Documented permission (%)" value={st.g10?.pctDoc} placeholder="0.00%" checked={st.g10?.checked} expected={80} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctDoc: v } })} />
                  <NumField label="Missing evidence (%)" value={st.g10?.pctMissing} placeholder="0.00%" checked={st.g10?.checked} expected={12.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctMissing: v } })} />
                  <NumField label="Withdrawn permission (%)" value={st.g10?.pctWithdrawn} placeholder="0.00%" checked={st.g10?.checked} expected={7.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctWithdrawn: v } })} />
                </div>
              </div>
              <div className="sub">
                <p style={{ margin: '0 0 6px', fontSize: 13.5, lineHeight: 1.55 }}>
                  The team also proposes continuous off-duty GPS tracking of employees and automated audience selection without adequate age and vulnerability verification.
                </p>
                <b>Q10b. Applying the principles of privacy, proportionality and employee rights, determine whether management should approve, modify or reject continuous off-duty GPS tracking of employees. Justify your decision.</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject off-duty tracking', 'Modify with strict limits', 'Approve continuous tracking']} value={st.g10?.offDutyTrack || ''} checked={st.g10?.checked} expected="Reject off-duty tracking" readOnly={readOnly} onSelect={(v) => tapChip({ g10: { ...st.g10, offDutyTrack: v } })} />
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
                  Following its assessment of prospective supply-chain partners, Sheffield Brew is considering contracted local packaging operations in Ghana. The country manager argues that a single business registration certificate is sufficient to commence all operational activities. However, the Board recognises that different government and regulatory institutions oversee specific aspects of business operations, product safety, environmental protection, taxation, data privacy and corporate governance.
                </p>
                <b>Q12a. Match each of the following regulatory obligations to its corresponding Ghanaian regulatory institution:</b>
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
                <b>Q12b. Considering Sheffield Brew’s regulatory obligations, should management authorise local packaging operations while the required environmental and technical approvals remain pending? Justify your decision.</b>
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew has been invited to participate in a government-led public consultation on a proposed packaging-recovery pilot involving 100,000 beverage containers, with a recovery target of 60%.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Policy alternative</th><th style={{ textAlign: 'right', padding: 6 }}>Containers recovered</th><th style={{ textAlign: 'right', padding: 6 }}>Estimated cost</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Status quo – Existing recovery arrangements</td><td style={{ textAlign: 'right', padding: 6 }}>30,000</td><td style={{ textAlign: 'right', padding: 6 }}>GH₵70,000</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Option A – Individual company recovery scheme</td><td style={{ textAlign: 'right', padding: 6 }}>65,000</td><td style={{ textAlign: 'right', padding: 6 }}>GH₵210,000</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Option B – Shared and monitored recovery infrastructure</td><td style={{ textAlign: 'right', padding: 6 }}>70,000</td><td style={{ textAlign: 'right', padding: 6 }}>GH₵180,000</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q13a. Identify the current stage of the Public Policy Cycle, calculate the container recovery rates for Options A and B, and recommend which policy alternative Sheffield Brew should advocate for, considering recovery effectiveness, cost efficiency and the proposed 60% recovery target. Justify your recommendation.</b>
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew discovers that one distributor’s digital product listing falsely attributes health benefits to its beverage, while another omits mandatory health warnings. An internal audit of 200 product-information items reveals the following:
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Information category</th><th style={{ textAlign: 'right', padding: 6 }}>Number of items</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Verified and accurate information</td><td style={{ textAlign: 'right', padding: 6 }}>150</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Information with incomplete supporting evidence</td><td style={{ textAlign: 'right', padding: 6 }}>35</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 6 }}>Unsupported or misleading claims</td><td style={{ textAlign: 'right', padding: 6 }}>15</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)', fontWeight: 700 }}><td style={{ padding: 6 }}>Total</td><td style={{ textAlign: 'right', padding: 6 }}>200</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q14a. Calculate the percentage of product-information items in each category and determine what corrective actions Sheffield Brew should take regarding the 15 unsupported or misleading claims. Justify your decision.</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="Verified and accurate information (%)" value={st.g14?.pctVerified} placeholder="0.00%" checked={st.g14?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctVerified: v } })} />
                  <NumField label="Incomplete supporting evidence (%)" value={st.g14?.pctIncomplete} placeholder="0.00%" checked={st.g14?.checked} expected={17.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctIncomplete: v } })} />
                  <NumField label="Unsupported or misleading claims (%)" value={st.g14?.pctMisleading} placeholder="0.00%" checked={st.g14?.checked} expected={7.5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctMisleading: v } })} />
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew receives a quality alert identifying a potentially unsafe production batch of 12,000 units. Despite the potential safety threat, the commercial director proposes continuing sales until evidence of consumer injury is established. Sheffield Brew maintains a separate emergency reserve of GH₵300,000.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, marginBottom: 10 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Product status</th><th style={{ textAlign: 'right', padding: 5 }}>Units</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Total affected production batch</td><td style={{ textAlign: 'right', padding: 5 }}>12,000</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Quarantined at Sheffield Brew’s warehouse</td><td style={{ textAlign: 'right', padding: 5 }}>3,200</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Shipped to trade accounts</td><td style={{ textAlign: 'right', padding: 5 }}>8,800</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Physically recovered from shipped units</td><td style={{ textAlign: 'right', padding: 5 }}>6,600</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Quarantined at trade accounts</td><td style={{ textAlign: 'right', padding: 5 }}>1,100</td></tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Emergency expenditure</th><th style={{ textAlign: 'right', padding: 5 }}>Estimated cost</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Emergency mobilisation</td><td style={{ textAlign: 'right', padding: 5 }}>GH₵140,000</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Product recall and logistics</td><td style={{ textAlign: 'right', padding: 5 }}>GH₵6 per shipped unit</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Consumer and stakeholder support</td><td style={{ textAlign: 'right', padding: 5 }}>GH₵35,000</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q15a. Calculate the following and determine the immediate action Sheffield Brew should take regarding the affected batch:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                  <NumField label="1. Affected product units yet to be accounted for" value={st.g15?.unaccounted} placeholder="0" checked={st.g15?.checked} expected={1100} tol={10} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, unaccounted: v } })} />
                  <NumField label="2. Physical recovery rate of shipped products (%)" value={st.g15?.pctRecovered} placeholder="0.00%" checked={st.g15?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctRecovered: v } })} />
                  <NumField label="3. Proportion of entire batch secured via recovery & quarantine (%)" value={st.g15?.pctBatchAccounted} placeholder="0.00%" checked={st.g15?.checked} expected={90.83} tol={0.3} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctBatchAccounted: v } })} />
                  <NumField label="4. Total emergency financial provision required (GH₵)" value={st.g15?.emergencyCost} placeholder="0.00" checked={st.g15?.checked} expected={227800} tol={500} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, emergencyCost: v } })} />
                  <NumField label="5. Remaining emergency reserve after proposed expenditure (GH₵)" value={st.g15?.remainingReserve} placeholder="0.00" checked={st.g15?.checked} expected={72200} tol={500} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, remainingReserve: v } })} />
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Residents near Sheffield Brew’s proposed packaging facility have raised concerns regarding water consumption, traffic congestion and access to local employment opportunities. Meanwhile, local community leaders have requested a financial donation in exchange for publicly endorsing the proposed facility.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Grievance indicator</th><th style={{ textAlign: 'right', padding: 5 }}>Number of cases</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Opening unresolved grievances</td><td style={{ textAlign: 'right', padding: 5 }}>10</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>New grievances received</td><td style={{ textAlign: 'right', padding: 5 }}>30</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)', fontWeight: 700 }}><td style={{ padding: 5 }}>Total grievances requiring resolution</td><td style={{ textAlign: 'right', padding: 5 }}>40</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Administratively closed grievances</td><td style={{ textAlign: 'right', padding: 5 }}>24</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Grievances with independently verified remedies</td><td style={{ textAlign: 'right', padding: 5 }}>18</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q17a. Using the grievance register, calculate the following:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="1. Closing grievance backlog" value={st.g17?.backlog} placeholder="0" checked={st.g17?.checked} expected={16} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, backlog: v } })} />
                  <NumField label="2. Grievance closure rate (% of total requiring resolution)" value={st.g17?.closureRate} placeholder="0.00%" checked={st.g17?.checked} expected={60} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, closureRate: v } })} />
                  <NumField label="3. Verified remedy rate (% of total requiring resolution)" value={st.g17?.verifiedRemedyTotalRate} placeholder="0.00%" checked={st.g17?.checked} expected={45} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, verifiedRemedyTotalRate: v } })} />
                  <NumField label="4. Administratively closed grievances with verified remedies (%)" value={st.g17?.verifiedRemedyRate} placeholder="0.00%" checked={st.g17?.checked} expected={75} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, verifiedRemedyRate: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q17b. Considering corporate citizenship, stakeholder engagement and social legitimacy, determine the most appropriate community engagement approach, including its response to the conditional donation request. Justify your decision.</b>
                <div style={{ marginTop: 8 }}>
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Ghanaian subsidiary is reviewing its workforce performance following employee concerns about unpredictable work schedules, inconsistent training opportunities and inadequate channels for expressing workplace grievances. Third-party logistics personnel are excluded from the direct employee headcount.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Workforce indicator</th><th style={{ textAlign: 'right', padding: 5 }}>Number of employees</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Employees at the beginning of the quarter</td><td style={{ textAlign: 'right', padding: 5 }}>80</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>New employees recruited</td><td style={{ textAlign: 'right', padding: 5 }}>12</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Employee departures</td><td style={{ textAlign: 'right', padding: 5 }}>8</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Employees at the end of the quarter</td><td style={{ textAlign: 'right', padding: 5 }}>84</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q18a. Using the workforce data, calculate:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="1. Average direct employee headcount (opening & closing)" value={st.g18?.avgHeadcount} placeholder="0" checked={st.g18?.checked} expected={82} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, avgHeadcount: v } })} />
                  <NumField label="2. Quarterly employee turnover rate (%)" value={st.g18?.turnoverRate} placeholder="0.00%" checked={st.g18?.checked} expected={9.76} tol={0.25} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, turnoverRate: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q18b. Based on the identified workplace concerns, recommend appropriate employee engagement, voice and retention strategies that Sheffield Brew should adopt.</b>
                <textarea rows={3} disabled={readOnly} value={st.g18?.rationale || ''} onChange={(e) => patch({ g18: { ...st.g18, rationale: e.target.value } })} placeholder="Recommend employee engagement, voice, scheduling, training, and retention strategies..." style={{ width: '100%', marginTop: 8 }} />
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s management is reviewing occupational health and safety performance at its Ghanaian warehouse. Following the introduction of employee reporting protections, reported near-miss incidents have increased. Meanwhile, HR proposes continuous off-duty GPS tracking of employees and unrestricted management access to employee medical records.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Performance indicator</th><th style={{ textAlign: 'right', padding: 5 }}>Recorded figures</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Recordable safety incidents</td><td style={{ textAlign: 'right', padding: 5 }}>3</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Total hours worked</td><td style={{ textAlign: 'right', padding: 5 }}>160,000</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Near-miss reports before reporting protections</td><td style={{ textAlign: 'right', padding: 5 }}>12</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Near-miss reports after reporting protections</td><td style={{ textAlign: 'right', padding: 5 }}>22</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Total direct employees requiring safety training</td><td style={{ textAlign: 'right', padding: 5 }}>84</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Employees completing required safety training</td><td style={{ textAlign: 'right', padding: 5 }}>72</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q19a. Using the occupational health and safety data, calculate the following:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="1. Recordable Incident Rate per 200,000 hours worked" value={st.g19?.incidentRate} placeholder="0.00" checked={st.g19?.checked} expected={3.75} tol={0.15} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, incidentRate: v } })} />
                  <NumField label="2. Employee safety training completion rate (%)" value={st.g19?.trainingRate} placeholder="0.00%" checked={st.g19?.checked} expected={85.71} tol={0.3} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, trainingRate: v } })} />
                  <NumField label="3. Percentage increase in reported near-miss incidents (%)" value={st.g19?.nearMissIncrease} placeholder="0.00%" checked={st.g19?.checked} expected={83.33} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, nearMissIncrease: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q19b. Interpret the increase in near-miss reporting and determine whether management should approve, modify or reject continuous off-duty GPS tracking and unrestricted access to employee medical records. Justify your decision.</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow options={['Reject off-duty tracking', 'Modify with strict limits', 'Approve continuous tracking']} value={st.g19?.monitoringDecision || ''} checked={st.g19?.checked} expected="Reject off-duty tracking" readOnly={readOnly} onSelect={(v) => tapChip({ g19: { ...st.g19, monitoringDecision: v } })} />
                </div>
                <textarea rows={2} disabled={readOnly} value={st.g19?.rationale || ''} onChange={(e) => patch({ g19: { ...st.g19, rationale: e.target.value } })} placeholder="Interpret the near-miss reporting increase and explain your workplace safety, privacy, and proportionality rationale..." style={{ width: '100%', marginTop: 10 }} />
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Ghanaian subsidiary recruited 12 direct employees from 100 eligible applicants during the quarter. Complaints emerged alleging that selection criteria may have been applied inconsistently, potentially disadvantaging female applicants.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Gender</th><th style={{ textAlign: 'right', padding: 5 }}>Eligible applicants</th><th style={{ textAlign: 'right', padding: 5 }}>Applicants recruited</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Women</td><td style={{ textAlign: 'right', padding: 5 }}>60</td><td style={{ textAlign: 'right', padding: 5 }}>3</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Men</td><td style={{ textAlign: 'right', padding: 5 }}>40</td><td style={{ textAlign: 'right', padding: 5 }}>9</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)', fontWeight: 700 }}><td style={{ padding: 5 }}>Total</td><td style={{ textAlign: 'right', padding: 5 }}>100</td><td style={{ textAlign: 'right', padding: 5 }}>12</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q20a. Using the recruitment data, calculate the following:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="1. Female applicant selection rate (%)" value={st.g20?.womenRate} placeholder="0.00%" checked={st.g20?.checked} expected={5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, womenRate: v } })} />
                  <NumField label="2. Male applicant selection rate (%)" value={st.g20?.menRate} placeholder="0.00%" checked={st.g20?.checked} expected={22.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, menRate: v } })} />
                  <NumField label="3. Overall applicant selection rate (%)" value={st.g20?.overallRate} placeholder="0.00%" checked={st.g20?.checked} expected={12} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, overallRate: v } })} />
                  <NumField label="4. Adverse Impact Ratio (%)" value={st.g20?.selectionRatio} placeholder="0.00%" checked={st.g20?.checked} expected={22.22} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, selectionRatio: v } })} />
                </div>
              </div>
              <div className="sub">
                <b>Q20b. Applying the Four-Fifths Rule (80% Rule) as a diagnostic benchmark, interpret the Adverse Impact Ratio, determine whether it warrants further investigation, and recommend corrective measures (including affirmative action where appropriate).</b>
                <textarea rows={3} disabled={readOnly} value={st.g20?.rationale || ''} onChange={(e) => patch({ g20: { ...st.g20, rationale: e.target.value } })} placeholder="Interpret the Adverse Impact Ratio under the 80% rule and recommend corrective/affirmative action measures..." style={{ width: '100%', marginTop: 8 }} />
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
                <p style={{ margin: '0 0 8px', fontSize: 13.5, lineHeight: 1.55 }}>
                  Sheffield Brew’s Board reconvenes to assess the company’s readiness for the next phase of its Ghanaian market entry. Despite progress in stakeholder engagement, 1,100 unaccounted-for units from the potentially unsafe product batch and outstanding regulatory approvals for local packaging operations remain. Safety, legal compliance and human rights remain non-negotiable conditions.
                </p>
                <div style={{ overflowX: 'auto', margin: '0 0 10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Stakeholder group</th><th style={{ textAlign: 'right', padding: 5 }}>Total respondents</th><th style={{ textAlign: 'right', padding: 5 }}>Favourable responses</th></tr></thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Employees</td><td style={{ textAlign: 'right', padding: 5 }}>50</td><td style={{ textAlign: 'right', padding: 5 }}>35</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Local residents</td><td style={{ textAlign: 'right', padding: 5 }}>50</td><td style={{ textAlign: 'right', padding: 5 }}>30</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Retailers</td><td style={{ textAlign: 'right', padding: 5 }}>50</td><td style={{ textAlign: 'right', padding: 5 }}>38</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Public-interest stakeholders</td><td style={{ textAlign: 'right', padding: 5 }}>50</td><td style={{ textAlign: 'right', padding: 5 }}>31</td></tr>
                      <tr style={{ borderTop: '1px solid var(--line)', fontWeight: 700 }}><td style={{ padding: 5 }}>Total</td><td style={{ textAlign: 'right', padding: 5 }}>200</td><td style={{ textAlign: 'right', padding: 5 }}>134</td></tr>
                    </tbody>
                  </table>
                </div>
                <b>Q21a. Using the Q3 stakeholder confidence survey, calculate the following:</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <NumField label="1a. Employees confidence rate (%)" value={st.g21?.empConf} placeholder="0.00%" checked={st.g21?.checked} expected={70} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, empConf: v } })} />
                  <NumField label="1b. Local residents confidence rate (%)" value={st.g21?.resConf} placeholder="0.00%" checked={st.g21?.checked} expected={60} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, resConf: v } })} />
                  <NumField label="1c. Retailers confidence rate (%)" value={st.g21?.retConf} placeholder="0.00%" checked={st.g21?.checked} expected={76} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, retConf: v } })} />
                  <NumField label="1d. Public-interest stakeholders confidence rate (%)" value={st.g21?.pubConf} placeholder="0.00%" checked={st.g21?.checked} expected={62} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, pubConf: v } })} />
                  <NumField label="2. Overall pooled stakeholder confidence rate (%)" value={st.g21?.q3Pooled} placeholder="0.00%" checked={st.g21?.checked} expected={67} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, q3Pooled: v } })} />
                  <NumField label="3. Highest–lowest group confidence gap (percentage points)" value={st.g21?.gapChange} placeholder="0" checked={st.g21?.checked} expected={16} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, gapChange: v } })} />
                  <div>
                    <small className="muted" style={{ display: 'block', marginBottom: 4 }}>4. Stakeholder group requiring the greatest attention:</small>
                    <ChipRow options={['Employees', 'Local residents', 'Retailers', 'Public-interest stakeholders']} value={st.g21?.lowestGroup || ''} checked={st.g21?.checked} expected="Local residents" readOnly={readOnly} onSelect={(v) => tapChip({ g21: { ...st.g21, lowestGroup: v } })} />
                  </div>
                </div>
              </div>
              <div className="sub">
                <b>Q21b. Drawing on the theoretical frameworks, diagnostic tools and decisions applied throughout the simulation, recommend which resolution Sheffield Brew’s Board should adopt and justify your strategic control measures, KPIs, corrective actions and oversight mechanisms.</b>
                <div style={{ marginTop: 8 }}>
                  <ChipRow
                    options={[
                      'Approve full operational expansion.',
                      'Approve conditional continuation subject to specified corrective actions and verified compliance.',
                      'Suspend proposed expansion until critical outstanding issues are resolved.',
                      'Withdraw from the Ghanaian market.',
                    ]}
                    value={st.g21?.boardDecision || ''}
                    checked={st.g21?.checked}
                    expected={[
                      'Approve conditional continuation subject to specified corrective actions and verified compliance.',
                      'Suspend proposed expansion until critical outstanding issues are resolved.',
                    ]}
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
          </div>

          <aside className="card sb-topics-sidebar" style={{ marginBottom: 0 }} aria-label="Simulation Topics">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <b style={{ fontSize: 13.5 }}>Topics &amp; Units</b>
              <span className="muted" style={{ fontSize: 11.5 }}>{st.completedStages?.length || 0}/21</span>
            </div>
            <div className="sb-topics-dots">
              {ADVOCACY_STAGES.map((s) => {
                const isActive = st.stage === s.id;
                const isDone = (st.completedStages || []).includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    title={s.title}
                    className={`sb-topic-dot ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                    onClick={() => goToStage(s.id)}
                  >
                    {s.id}
                  </button>
                );
              })}
            </div>

            {ADVOCACY_UNITS.map((u) => (
              <div key={u.id}>
                <div className="sb-unit-divider">{u.label}</div>
                {ADVOCACY_STAGES.filter((s) => s.unit === u.id).map((s) => {
                  const isActive = st.stage === s.id;
                  const isDone = (st.completedStages || []).includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`sb-topic-item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                      onClick={() => goToStage(s.id)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.short}</span>
                      <span style={{ fontSize: 11, opacity: 0.85, flexShrink: 0 }}>
                        {isDone ? '✓' : `${s.max} XP`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}
