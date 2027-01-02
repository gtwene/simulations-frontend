'use client';

import { useMemo, useState } from 'react';
import AdvocacyReportCharts from './AdvocacyReportCharts';
import AdvocacyModels from './AdvocacyModels';
import DecisionScene3D from './DecisionScene3D';
import InteractiveBasket3D from './InteractiveBasket3D';
import CircularSequence from './CircularSequence';
import {
  ADVOCACY_QUARTERS,
  ADVOCACY_UNITS,
  ADVOCACY_STAGES,
  ADVOCACY_RECALLS,
  G1_RELATIONS,
  G2_STATEMENTS,
  G3_BUDGET_ITEMS,
  G4_CLAIMS,
  G5_RACI_ROWS,
  G6_INBOX_CARDS,
  G7_RISKS,
  G11_SUPPLIER_CARDS,
  G12_REGULATORS,
  initialAdvocacyState,
  evaluateAdvocacyGame,
} from '../lib/advocacyGameData';

const CONFETTI_COLORS = ['#0d2b45', '#1b4d2e', '#699e34', '#84cc16', '#f59e0b', '#3b82f6'];
let sharedAdvAudioCtx = null;

function playAdvSfx(type, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAdvAudioCtx) sharedAdvAudioCtx = new AudioCtx();
    const ctx = sharedAdvAudioCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const tone = (freq, start, dur, wave = 'sine', gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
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
  const parsed = parseFloat(String(value ?? '').replace(/,/g, '').replace(/%/g, '').replace(/GH₵/gi, '').replace(/\+/g, ''));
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

function DomainDiagnostic({ value, onChange, readOnly }) {
  return (
    <div className="sub" style={{ marginTop: 0, background: 'rgba(13,43,69,0.04)', borderColor: 'rgba(13,43,69,0.18)' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <b style={{ fontSize: 12.5, color: '#0d2b45' }}>Unscored Diagnostic (Level 2)</b>
        <span className="muted" style={{ fontSize: 11 }}>Independent domain check</span>
      </div>
      <input
        type="text"
        disabled={readOnly}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Name the specific analytical domain and cite one case clue..."
        style={{ width: '100%' }}
      />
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
    const isCorrect = cfg.accepted.some((a) => raw.includes(a));
    const mult = rec.hintsUsed === 0 ? 1 : rec.hintsUsed === 1 ? 0.8 : rec.hintsUsed === 2 ? 0.6 : 0.4;
    const score = isCorrect ? Math.round(10 * mult * 10) / 10 : 0;
    onUpdate({ ...rec, input: overrideText !== undefined ? overrideText : rec.input, submitted: true, isCorrect, score });
    if (isCorrect) onReward?.(`+${score} theory pts`, true);
    else {
      setShake(true);
      playAdvSfx('error', soundOn);
      setTimeout(() => setShake(false), 380);
    }
  };

  return (
    <div className={`sb-recall-box ${shake ? 'sb-shake' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span className="tag" style={{ background: 'rgba(27,77,46,0.12)', color: '#1b4d2e', marginRight: 0 }}>
          ⚡ {cfg.badge}
        </span>
        <span className="muted" style={{ fontSize: 12 }}>
          Hint stage {rec.hintsUsed}/3 · Credit multiplier: <b>{rec.hintsUsed === 0 ? '100%' : rec.hintsUsed === 1 ? '80%' : rec.hintsUsed === 2 ? '60%' : '40%'}</b>
        </span>
      </div>
      <p style={{ margin: '4px 0 10px', fontWeight: 700, fontSize: 14.5 }}>{cfg.prompt}</p>
      <div className="row" style={{ gap: 8 }}>
        <input
          type="text"
          className="grow"
          disabled={readOnly}
          value={rec.input || ''}
          onChange={(e) => onUpdate({ ...rec, input: e.target.value, submitted: false })}
          placeholder="Submit your independent theory name before requesting a hint..."
        />
        {!readOnly && (
          <>
            <button type="button" className="sb-game-btn" onClick={() => checkAnswer()}>⚡ Verify</button>
            <button
              type="button"
              className="btn light"
              disabled={rec.hintsUsed >= 3 || !rec.submitted && !rec.input?.trim()}
              title={!rec.submitted && !rec.input?.trim() ? 'Submit an independent first attempt before requesting a hint' : 'Reveal next progressive clue'}
              onClick={() => {
                playAdvSfx('click', soundOn);
                onUpdate({ ...rec, hintsUsed: Math.min(3, (rec.hintsUsed || 0) + 1) });
              }}
            >
              💡 Hint ({rec.hintsUsed || 0}/3)
            </button>
          </>
        )}
      </div>

      {rec.hintsUsed > 0 && (
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {cfg.hints.slice(0, rec.hintsUsed).map((h, i) => (
            <div key={i} className="sb-pop-in" style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(13,43,69,0.07)', border: '1px solid rgba(13,43,69,0.2)', fontSize: 13 }}>
              {h}
            </div>
          ))}
          {rec.hintsUsed >= 3 && !readOnly && (
            <div className="row" style={{ gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
              {cfg.choices.map((ch) => (
                <button key={ch} type="button" className="sb-chip" onClick={() => checkAnswer(ch)}>{ch}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {rec.submitted && (
        <div className="sb-pop-in" style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, background: rec.isCorrect ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.14)', fontSize: 13, fontWeight: 600 }}>
          {rec.isCorrect
            ? `✓ Verified: ${cfg.modelAnswer} (${Math.round((rec.hintsUsed === 0 ? 1 : rec.hintsUsed === 1 ? 0.8 : rec.hintsUsed === 2 ? 0.6 : 0.4) * 100)}% theory credit)`
            : '✗ Not quite — refine your answer or request a progressive hint.'}
        </div>
      )}
    </div>
  );
}

function StageNav({ stage, onBack, onCheck, onAdvance, advanceLabel = 'Advance →', readOnly }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
      {stage > 1 ? (
        <button type="button" className="btn light" onClick={onBack}>← Back</button>
      ) : (
        <span />
      )}
      <div className="row" style={{ gap: 8 }}>
        {!readOnly && (
          <button type="button" className="btn light" onClick={onCheck}>✓ Check Answers</button>
        )}
        <button type="button" className="sb-game-btn" onClick={onAdvance}>{advanceLabel}</button>
      </div>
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
  const [showDossier, setShowDossier] = useState(false);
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

  const tapChip = (updater, label = '+XP') => {
    patch(updater);
    triggerReward(label, false);
  };

  const evalRes = useMemo(() => evaluateAdvocacyGame(st), [st]);
  const activeStageMeta = ADVOCACY_STAGES.find((s) => s.id === st.stage) || ADVOCACY_STAGES[0];
  const activeQuarter = ADVOCACY_QUARTERS.find((q) => q.id === activeStageMeta.quarter) || ADVOCACY_QUARTERS[0];
  const progressPct = Math.round(((st.completedStages?.length || 0) / 21) * 100);
  const violatedGates = evalRes.gates.filter((g) => g.violated);
  const playerSeed = String(studentId || studentName || 'baobab-advocacy');

  const g1Relations = G1_RELATIONS;
  const g2Statements = G2_STATEMENTS;
  const g4Claims = G4_CLAIMS;
  const g12Regulators = G12_REGULATORS;

  const recallOv = customConfig?.recalls || {};

  const goToStage = (id) => {
    playAdvSfx('click', soundOn);
    setStageAnim((a) => a + 1);
    patch({ stage: id, showDashboard: false });
  };

  const advance = (currentId) => {
    const completed = Array.from(new Set([...(st.completedStages || []), currentId]));
    playAdvSfx('levelup', soundOn);
    setConfettiBurst((c) => c + 1);
    setStageAnim((a) => a + 1);
    if (currentId < 21) {
      patch({ completedStages: completed, stage: currentId + 1, showDashboard: false });
    } else {
      patch({ completedStages: completed, showDashboard: true });
    }
  };

  const checkGame = (gKey, label) => {
    triggerReward(label, true);
    patch({ [gKey]: { ...st[gKey], checked: true } });
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* ==================== GAMIFIED HUD ==================== */}
      <div className="sb-hud">
        {xpToast && <div key={xpToast.id} className="sb-xp-toast">⚡ {xpToast.label}</div>}
        {confettiBurst > 0 && (
          <div key={confettiBurst} className="sb-confetti-burst">
            {Array.from({ length: 18 }).map((_, i) => (
              <span
                key={i}
                className="sb-confetti-piece"
                style={{
                  left: `${50 + ((i % 6) - 2.5) * 12}%`,
                  top: '28%',
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  '--tx': `${((i % 7) - 3) * 48}px`,
                  '--ty': `${-70 - (i % 4) * 32}px`,
                  '--rot': `${(i * 55) % 360}deg`,
                }}
              />
            ))}
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12, position: 'relative' }}>
          <div>
            <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 4 }}>
              <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(16,185,129,0.22)', border: '1px solid rgba(16,185,129,0.45)', fontSize: 11, fontWeight: 800 }}>
                {activeQuarter.label.toUpperCase()}
              </span>
              <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(245,158,11,0.22)', border: '1px solid rgba(245,158,11,0.45)', fontSize: 11, fontWeight: 800 }}>
                {getRankTitle(evalRes.totalScore)}
              </span>
              {streak >= 2 && (
                <span className="sb-pop-in" style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(239,68,68,0.28)', border: '1px solid rgba(248,113,113,0.5)', fontSize: 11, fontWeight: 800 }}>
                  🔥 {streak}x Combo
                </span>
              )}
            </div>
            <h2 style={{ margin: '2px 0 4px', color: '#fff' }}>Sheffield Brew Co. Ltd — Responsible Entry into Ghana</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1' }}>
              Role: <b style={{ color: '#fff' }}>Ghana Corporate Affairs &amp; Responsibility Committee Adviser</b>
              {studentName ? ` · ${studentName}` : ''}
              {studentId ? ` (${studentId})` : ''} · Attempt #{st.attempts || 1}
            </p>
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <div className="sb-hud-stat" style={{ textAlign: 'right' }}>
              <small style={{ display: 'block', fontSize: 10, letterSpacing: '0.06em', color: '#94a3b8' }}>SCORE ({evalRes.rawTotal}/210)</small>
              <strong style={{ fontSize: 22, color: '#34d399' }}>{evalRes.totalScore}%</strong>
            </div>
            <button type="button" className="sb-hud-btn" onClick={() => setShowDossier((d) => !d)}>
              {showDossier ? '📁 Hide Dossier' : '📁 Case Dossier'}
            </button>
            <button
              type="button"
              className="sb-hud-btn"
              style={showModels ? { background: 'rgba(105,158,52,0.45)', borderColor: '#84cc16' } : undefined}
              onClick={() => { playAdvSfx('click', soundOn); setShowModels((m) => !m); }}
            >
              {showModels ? '🧭 Hide Models' : '🧭 Models'}
            </button>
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
      </div>

      {/* Collapsible Case Dossier Reference */}
      {showDossier && (
        <div className="card sb-pop-in" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h4 style={{ margin: 0 }}>📁 Case Dossier: Sheffield Brew’s Ghana Entry</h4>
            <button type="button" className="btn light" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setShowDossier(false)}>Close</button>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.55 }}>
            Sheffield Brew Company Ltd (UK: £32m annual sales across Sheffield Gold Lager £12m, Steel City Ale £7m, Northern Hops IPA £9m, Sheffield Reserve Stout £4m) has conditionally launched a limited import/distributor pilot in Ghana and is considering contracted local packaging (<b>Packaging is Not Approved</b>). Scenario begins at end of Q2; Q3 evidence is revealed in Game 21.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead><tr><th style={{ textAlign: 'left', padding: 4 }}>Prior indicator</th><th style={{ textAlign: 'right', padding: 4 }}>Q1</th><th style={{ textAlign: 'right', padding: 4 }}>Q2</th></tr></thead>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Standardised product units</td><td style={{ textAlign: 'right', padding: 4 }}>100,000</td><td style={{ textAlign: 'right', padding: 4 }}>125,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Net product sales (GH₵)</td><td style={{ textAlign: 'right', padding: 4 }}>1,500,000</td><td style={{ textAlign: 'right', padding: 4 }}>1,875,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Total market volume</td><td style={{ textAlign: 'right', padding: 4 }}>5,000,000</td><td style={{ textAlign: 'right', padding: 4 }}>5,500,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Total market value (GH₵)</td><td style={{ textAlign: 'right', padding: 4 }}>65,000,000</td><td style={{ textAlign: 'right', padding: 4 }}>71,500,000</td></tr>
              </tbody>
            </table>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead><tr><th style={{ textAlign: 'left', padding: 4 }}>Distinct budget / reserve</th><th style={{ textAlign: 'right', padding: 4 }}>GH₵</th></tr></thead>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Earlier marketing allocation</td><td style={{ textAlign: 'right', padding: 4 }}>5,000,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>New governance/responsibility programme</td><td style={{ textAlign: 'right', padding: 4 }}>600,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Separate emergency reserve</td><td style={{ textAlign: 'right', padding: 4 }}>300,000</td></tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 4 }}>Q2 trade accounts (170 retained)</td><td style={{ textAlign: 'right', padding: 4 }}>210 closing</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DecisionScene3D
        title="Sheffield Brew 3D Corporate Citizenship Stage"
        stageLabel={activeStageMeta.short}
        score={evalRes.totalScore}
        level1Pct={evalRes.level1Pct}
        level2Pct={evalRes.level2Pct}
        level3Pct={evalRes.level3Pct}
        progressPct={progressPct}
      />

      {violatedGates.length > 0 && (
        <div className="card sb-pop-in" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.08)', marginBottom: 0 }}>
          <b style={{ color: '#b91c1c' }}>⛔ Mandatory Approval Requirement Alert ({violatedGates.length} Not Approved)</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>
            {violatedGates.map((g) => (
              <li key={g.id}><b>{g.label}:</b> {g.detail}</li>
            ))}
          </ul>
        </div>
      )}

      {st.showDashboard ? (
        /* ==================== REPORT & APPROVAL DASHBOARD ==================== */
        <div className="card sb-stage-enter">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <span className="tag good">Executive &amp; Approval Dashboard</span>
              <h3 style={{ margin: '6px 0 0' }}>Four-Quarter Simulation Results ({evalRes.rawTotal} / 210 Marks = {evalRes.totalScore}%)</h3>
            </div>
            <button type="button" className="sb-game-btn" onClick={() => patch({ showDashboard: false })}>← Return to Game {st.stage}</button>
          </div>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', marginBottom: 18 }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">Overall Score</small>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#0d2b45' }}>{evalRes.totalScore}%</div>
              <small style={{ fontWeight: 700 }}>{evalRes.rawTotal} / 210 raw marks</small>
            </div>
            {ADVOCACY_QUARTERS.map((q) => {
              const pct = evalRes.quarterPcts?.[q.id] || 0;
              return (
                <div key={q.id} className="sub" style={{ marginTop: 0 }}>
                  <small className="muted">{q.label.split('·')[0].trim()}</small>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{pct}%</div>
                  <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>

          <h4 style={{ margin: '0 0 8px' }}>Decision Approval Status (DAS) Register</h4>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginBottom: 18 }}>
            {evalRes.gates.map((g) => (
              <div key={g.id} className="sub" style={{ marginTop: 0, padding: '10px 12px', borderColor: g.status === 'Not Approved' ? '#ef4444' : g.status === 'Approved' ? '#10b981' : '#f59e0b' }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <b style={{ fontSize: 12.5 }}>{g.label}</b>
                  <span className={`tag ${g.status === 'Approved' ? 'good' : g.status === 'Not Approved' ? 'bad' : 'gold'}`} style={{ marginRight: 0, fontSize: 11 }}>{g.status}</span>
                </div>
                <small className="muted">{g.detail}</small>
              </div>
            ))}
          </div>

          <AdvocacyReportCharts st={st} evalRes={evalRes} />

          <h4>21-Game Mastery Breakdown (10 Marks Each)</h4>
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
                  st.stage === 4 ? 'stakeholder' : st.stage === 3 ? 'csr' : st.stage === 6 || st.stage === 13 ? 'fouris' : st.stage === 11 ? 'ungp' : 'csp'
                }
              />
            )}

            <div key={`${st.stage}-${stageAnim}`} className="card sb-stage-enter" style={{ marginBottom: 0, padding: '16px 14px' }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="tag" style={{ marginRight: 0 }}>{activeQuarter.label} · {activeStageMeta.level}</span>
                <div className="row" style={{ gap: 8 }}>
                  <button type="button" className="btn light" onClick={() => { playAdvSfx('click', soundOn); setShowModels((m) => !m); }}>
                    {showModels ? '🧭 Hide Model' : '🧭 Interactive Model'}
                  </button>
                  {onOpenCalculator && (
                    <button type="button" className="btn light" onClick={onOpenCalculator}>🧮 Calculator</button>
                  )}
                  <span className="tag gold" style={{ marginRight: 0 }}>{activeStageMeta.max} Marks</span>
                </div>
              </div>
              <h3 style={{ margin: '0 0 12px' }}>{activeStageMeta.title}</h3>

              {/* GAME 1 */}
              {st.stage === 1 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    At the end of Q2, the Board must agree the basis for Ghana entry. The CEO needs an overarching model connecting the categories of corporate responsibility, social issues and the company’s philosophy of responsiveness to measurable social performance. A director argues that profitable lawful transactions alone settle the matter.
                  </p>
                  <DomainDiagnostic value={st.g1?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g1: { ...st.g1, domainClue: v } })} />
                  <RecallBlock id="g1_anchor" customOverride={recallOv.g1_anchor} state={st.recalls?.g1_anchor} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g1_anchor: r } })} />
                  <div className="sub">
                    <b>Q1a (3 marks). Explain its three original dimensions and how principles, processes and outcomes connect.</b>
                    <textarea rows={2} disabled={readOnly} value={st.recalls?.g1_anchor?.rationale || ''} onChange={(e) => patch({ recalls: { ...st.recalls, g1_anchor: { ...(st.recalls?.g1_anchor || {}), rationale: e.target.value } } })} placeholder="Dimensions (responsibilities, social issues, responsiveness) + Wood's principles–processes–outcomes..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub" style={{ border: 'none', padding: 0, background: 'transparent' }}>
                    <b>Q1b (4 marks). Sort cards A–H into Market or Nonmarket components (3D Pick &amp; Drop), and identify one overlap.</b>
                    <div style={{ marginTop: 10 }}>
                      <InteractiveBasket3D
                        title="Business, Society & Government 3D Baskets"
                        readOnly={readOnly}
                        items={g1Relations.map((r) => ({ id: r.id, label: r.text }))}
                        baskets={[
                          { id: 'Market', label: 'Market', color: '#2563eb' },
                          { id: 'Regulatory/legal', label: 'Regulatory/legal', color: '#7c3aed' },
                          { id: 'Political/public-policy', label: 'Political/policy', color: '#0d2b45' },
                          { id: 'Social/community & consumer', label: 'Social/consumer', color: '#10b981' },
                          { id: 'Governance/accountability', label: 'Governance', color: '#f59e0b' },
                          { id: 'Labour/rights', label: 'Labour/rights', color: '#ec4899' },
                        ]}
                        value={st.g1?.relations || {}}
                        onAssign={(itemId, basketId) => tapChip({ g1: { ...st.g1, relations: { ...(st.g1?.relations || {}), [itemId]: basketId } } })}
                      />
                      {st.g1?.checked && (() => {
                        const hits = g1Relations.filter((r) => st.g1?.relations?.[r.id] === r.expected).length;
                        const allOk = hits === g1Relations.length;
                        return (
                          <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, fontSize: 13, fontWeight: 700, border: `1px solid ${allOk ? '#10b981' : '#ef4444'}`, background: allOk ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.08)', color: allOk ? '#065f46' : '#991b1b' }}>
                            {allOk ? `✓ All ${hits}/${g1Relations.length} cards classified accurately!` : `✗ ${hits}/${g1Relations.length} cards matched — check overlaps (e.g. C has both market exchange and labour/rights).`}
                          </div>
                        );
                      })()}
                    </div>
                    <input type="text" disabled={readOnly} value={st.g1?.overlapNote || ''} onChange={(e) => patch({ g1: { ...st.g1, overlapNote: e.target.value } })} placeholder="Identify one overlap (e.g. Card C: employment has market exchange and worker rights/voice)..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <div className="sub">
                    <b>Q1c (3 marks). Click the five planning stages in order to build the circular planning cycle, and explain why a profit-only approach is insufficient.</b>
                    <CircularSequence
                      seedKey={`${playerSeed}-q1c`}
                      stages={[
                        { id: 'purpose', short: 'Purpose', label: 'Establish responsibility & purpose' },
                        { id: 'diagnosis', short: 'Diagnosis', label: 'Diagnose affected groups / issues' },
                        { id: 'governance', short: 'Governance', label: 'Accountable governance & options' },
                        { id: 'implementation', short: 'Implement', label: 'Implement and engage' },
                        { id: 'outcomes', short: 'Outcomes', label: 'Assess results and remedy' },
                      ]}
                      expectedOrder={['purpose', 'diagnosis', 'governance', 'implementation', 'outcomes']}
                      value={st.g1?.sequenceOrder || []}
                      checked={st.g1?.checked}
                      readOnly={readOnly}
                      onChange={(nextOrder) => tapChip({ g1: { ...st.g1, sequenceOrder: nextOrder, sequence: nextOrder.join(' → ') } })}
                    />
                    <textarea rows={2} disabled={readOnly} value={st.g1?.charterRationale || ''} onChange={(e) => patch({ g1: { ...st.g1, charterRationale: e.target.value } })} placeholder="In two sentences, explain why externalities, rights, and unequal power make profit-only insufficient..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <StageNav stage={1} readOnly={readOnly} onCheck={() => checkGame('g1', 'Game 1 Checked!')} onAdvance={() => advance(1)} />
                </div>
              )}

              {/* GAME 2 */}
              {st.stage === 2 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The import pilot has the assumed permission to operate, but workers, public-interest groups and residents question whether Sheffield Brew meets local expectations. The company has more access to decision-makers than some residents. At a meeting, five statements are recorded, alongside a Q2 pulse survey across four panels of 50 people each.
                  </p>
                  <DomainDiagnostic value={st.g2?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, domainClue: v } })} />
                  <RecallBlock id="g2_legitimacy" customOverride={recallOv.g2_legitimacy} state={st.recalls?.g2_legitimacy} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g2_legitimacy: r } })} />
                  <div className="sub">
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <b>Q2a (4 marks). Classify statements A–E and name the theory of multiple centres of organised power (for E).</b>
                      <span className="tag" style={{ marginRight: 0 }}>{g2Statements.filter((s) => st.g2?.statements?.[s.id]).length} / {g2Statements.length} done</span>
                    </div>
                    <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                      {g2Statements.map((s, idx) => {
                        const chosen = Boolean(st.g2?.statements?.[s.id]);
                        return (
                          <div key={s.id} className={`sb-item-card ${chosen ? 'is-answered' : ''}`} style={{ animationDelay: `${idx * 45}ms` }}>
                            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{s.text}</div>
                              {chosen && <span className="sb-pop-in" style={{ color: '#1b4d2e', fontWeight: 800, fontSize: 12 }}>✓</span>}
                            </div>
                            <ChipRow
                              seedKey={`${playerSeed}-${s.id}`}
                              options={['Pragmatic legitimacy', 'Moral legitimacy', 'Cognitive concern', 'Conflates statutory licence & social legitimacy', 'Pluralism', 'Regulatory capture', 'Shareholder primacy']}
                              value={st.g2?.statements?.[s.id] || ''}
                              checked={st.g2?.checked}
                              expected={s.expected}
                              readOnly={readOnly}
                              onSelect={(v) => tapChip({ g2: { ...st.g2, statements: { ...(st.g2?.statements || {}), [s.id]: v } } })}
                            />
                          </div>
                        );
                      })}
                      <input type="text" disabled={readOnly} value={st.g2?.powerTheory || ''} onChange={(e) => patch({ g2: { ...st.g2, powerTheory: e.target.value } })} placeholder="Power theory for Statement E (multiple centres of organised power)..." style={{ width: '100%' }} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q2b (3 marks). Calculate the four Q2 panel confidence rates (%), pooled rate (%), and highest–lowest gap (pp).</b>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, margin: '8px 0 10px' }}>
                      <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Q2 Panel</th><th style={{ textAlign: 'right', padding: 5 }}>Favourable / 50</th></tr></thead>
                      <tbody>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Workers</td><td style={{ textAlign: 'right', padding: 5 }}>32</td></tr>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Residents</td><td style={{ textAlign: 'right', padding: 5 }}>21</td></tr>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Retailers</td><td style={{ textAlign: 'right', padding: 5 }}>37</td></tr>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Public-interest participants</td><td style={{ textAlign: 'right', padding: 5 }}>24</td></tr>
                      </tbody>
                    </table>
                    <div style={{ display: 'grid', gap: 8 }}>
                      <NumField label="Workers (%)" value={st.g2?.workersPct} placeholder="0.00%" checked={st.g2?.checked} expected={64} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, workersPct: v } })} />
                      <NumField label="Residents (%)" value={st.g2?.residentsPct} placeholder="0.00%" checked={st.g2?.checked} expected={42} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, residentsPct: v } })} />
                      <NumField label="Retailers (%)" value={st.g2?.retailersPct} placeholder="0.00%" checked={st.g2?.checked} expected={74} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, retailersPct: v } })} />
                      <NumField label="Public-interest (%)" value={st.g2?.publicPct} placeholder="0.00%" checked={st.g2?.checked} expected={48} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, publicPct: v } })} />
                      <NumField label="Pooled Q2 confidence rate (%)" value={st.g2?.pooledPct} placeholder="0.00%" checked={st.g2?.checked} expected={57} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, pooledPct: v } })} />
                      <NumField label="Highest–lowest gap (percentage points)" value={st.g2?.gapPp} placeholder="0" checked={st.g2?.checked} expected={32} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g2: { ...st.g2, gapPp: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q2c (3 marks). Select the defensible response and explain how to address unequal voice and maintain/repair acceptance.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Publish the licence as proof of acceptance',
                          'B. Offer donations for endorsements',
                          'C. Convene accessible independent dialogue & remedy',
                        ]}
                        value={st.g2?.actionChoice || ''}
                        checked={st.g2?.checked}
                        expected="C. Convene accessible independent dialogue & remedy"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g2: { ...st.g2, actionChoice: v } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g2?.justification || ''} onChange={(e) => patch({ g2: { ...st.g2, justification: e.target.value } })} placeholder="Two-sentence justification (independent representation, verify impacts, remedy, Davis iron law)..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <StageNav stage={2} readOnly={readOnly} onBack={() => goToStage(1)} onCheck={() => checkGame('g2', 'Game 2 Checked!')} onAdvance={() => advance(2)} />
                </div>
              )}

              {/* GAME 3 */}
              {st.stage === 3 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The Board approves a GH₵600,000 responsibility programme, separate from marketing and the emergency reserve. The first three safeguards are baseline requirements; managers propose additional preventive work and event sponsorship. Costs are indivisible for this exercise.
                  </p>
                  <DomainDiagnostic value={st.g3?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g3: { ...st.g3, domainClue: v } })} />
                  <RecallBlock id="g3_csr" customOverride={recallOv.g3_csr} state={st.recalls?.g3_csr} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g3_csr: r } })} />
                  <div className="sub">
                    <b>Q3a (2 marks). Classify truthful labelling and voluntary unconditional community giving.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <input type="text" disabled={readOnly} value={st.g3?.labellingCat || ''} onChange={(e) => patch({ g3: { ...st.g3, labellingCat: e.target.value } })} placeholder="Truthful labelling category (e.g. Legal / Ethical)..." />
                      <input type="text" disabled={readOnly} value={st.g3?.givingCat || ''} onChange={(e) => patch({ g3: { ...st.g3, givingCat: e.target.value } })} placeholder="Voluntary unconditional giving category (e.g. Philanthropic)..." />
                    </div>
                  </div>
                  <div className="sub">
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <b>Q3b (5 marks). Calculate required subtotal &amp; available balance, and allocate GH₵600,000.</b>
                      <b>Allocated: GH₵{evalRes.stewardshipTotal.toLocaleString()} / GH₵600,000 (Unallocated: GH₵{Math.max(0, 600000 - evalRes.stewardshipTotal).toLocaleString()})</b>
                    </div>
                    <div style={{ display: 'grid', gap: 8, marginBottom: 10 }}>
                      <NumField label="Required baseline subtotal (GH₵)" value={st.g3?.baselineReq} placeholder="0" checked={st.g3?.checked} expected={240000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g3: { ...st.g3, baselineReq: v } })} />
                      <NumField label="Available discretionary balance (GH₵)" value={st.g3?.availBalance} placeholder="0" checked={st.g3?.checked} expected={360000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g3: { ...st.g3, availBalance: v } })} />
                    </div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {G3_BUDGET_ITEMS.map((item) => {
                        const on = (st.g3?.selectedBudget || []).includes(item.id);
                        return (
                          <label key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 12px', borderRadius: 10, border: on ? (item.warning ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1.5px solid var(--line)', cursor: readOnly ? 'default' : 'pointer' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <input
                                type="checkbox"
                                disabled={readOnly}
                                checked={on}
                                style={{ width: 17, height: 17, flex: '0 0 auto', accentColor: '#1b4d2e', margin: 0 }}
                                onChange={(e) => {
                                  const cur = st.g3?.selectedBudget || [];
                                  const next = e.target.checked ? [...cur, item.id] : cur.filter((x) => x !== item.id);
                                  tapChip({ g3: { ...st.g3, selectedBudget: next } });
                                }}
                              />
                              <span style={{ fontSize: 13.5 }}>{item.label}</span>
                            </div>
                            <b>GH₵{item.cost.toLocaleString()}</b>
                          </label>
                        );
                      })}
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g3?.budgetRationale || ''} onChange={(e) => patch({ g3: { ...st.g3, budgetRationale: e.target.value } })} placeholder="Justify exclusions (e.g. duties/prevention before publicity) and escalation if funds are insufficient..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <div className="sub">
                    <b>Q3c (3 marks). Match the four RDAP response styles and propose one outcome KPI (not an activity count).</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <div><small className="muted">Ignore concerns:</small><ChipRow options={['Reactive', 'Defensive', 'Accommodative', 'Proactive']} value={st.g3?.rdapIgnore || ''} checked={st.g3?.checked} expected="Reactive" readOnly={readOnly} onSelect={(v) => tapChip({ g3: { ...st.g3, rdapIgnore: v } })} /></div>
                      <div><small className="muted">Do minimum to defend:</small><ChipRow options={['Reactive', 'Defensive', 'Accommodative', 'Proactive']} value={st.g3?.rdapMin || ''} checked={st.g3?.checked} expected="Defensive" readOnly={readOnly} onSelect={(v) => tapChip({ g3: { ...st.g3, rdapMin: v } })} /></div>
                      <div><small className="muted">Recognise reasonable expectations:</small><ChipRow options={['Reactive', 'Defensive', 'Accommodative', 'Proactive']} value={st.g3?.rdapRec || ''} checked={st.g3?.checked} expected="Accommodative" readOnly={readOnly} onSelect={(v) => tapChip({ g3: { ...st.g3, rdapRec: v } })} /></div>
                      <div><small className="muted">Anticipate and prevent harm:</small><ChipRow options={['Reactive', 'Defensive', 'Accommodative', 'Proactive']} value={st.g3?.rdapAnt || ''} checked={st.g3?.checked} expected="Proactive" readOnly={readOnly} onSelect={(v) => tapChip({ g3: { ...st.g3, rdapAnt: v } })} /></div>
                      <input type="text" disabled={readOnly} value={st.g3?.kpiSpec || ''} onChange={(e) => patch({ g3: { ...st.g3, kpiSpec: e.target.value } })} placeholder="Outcome KPI (e.g. % verified remedies among closed cases, scope & owner)..." />
                    </div>
                  </div>
                  <StageNav stage={3} readOnly={readOnly} onBack={() => goToStage(2)} onCheck={() => checkGame('g3', 'Game 3 Checked!')} onAdvance={() => advance(3)} />
                </div>
              )}

              {/* GAME 4 */}
              {st.stage === 4 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Stakeholders vary in power to influence management, legitimacy of claims and urgency. A zero flag indicates that the attribute is not evidenced for that claim, not that rights do not exist.
                  </p>
                  <DomainDiagnostic value={st.g4?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g4: { ...st.g4, domainClue: v } })} />
                  <RecallBlock id="g4_salience" customOverride={recallOv.g4_salience} state={st.recalls?.g4_salience} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g4_salience: r } })} />
                  <div className="sub">
                    <b>Q4a (broader theory). Name the broader theory that includes those who can affect or are affected by the firm.</b>
                    <input type="text" disabled={readOnly} value={st.g4?.broaderTheory || ''} onChange={(e) => patch({ g4: { ...st.g4, broaderTheory: e.target.value } })} placeholder="e.g. Stakeholder theory (Freeman)..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub" style={{ border: 'none', padding: 0, background: 'transparent' }}>
                    <b>Q4b (5 marks). Classify cards A–G in the 3D Pick &amp; Drop exercise into their salience types.</b>
                    <div style={{ marginTop: 10 }}>
                      <InteractiveBasket3D
                        title="Stakeholder Salience 3D Baskets"
                        readOnly={readOnly}
                        items={g4Claims.map((c) => ({ id: c.id, label: c.text }))}
                        baskets={[
                          { id: 'Definitive', label: 'Definitive (111)', color: '#10b981' },
                          { id: 'Dependent', label: 'Dependent (011)', color: '#2563eb' },
                          { id: 'Dominant', label: 'Dominant (110)', color: '#7c3aed' },
                          { id: 'Dangerous', label: 'Dangerous (101)', color: '#ef4444' },
                          { id: 'Discretionary', label: 'Discretionary (010)', color: '#f59e0b' },
                          { id: 'Demanding', label: 'Demanding (001)', color: '#ec4899' },
                          { id: 'Dormant', label: 'Dormant (100)', color: '#64748b' },
                        ]}
                        value={st.g4?.claims || {}}
                        onAssign={(itemId, basketId) => tapChip({ g4: { ...st.g4, claims: { ...(st.g4?.claims || {}), [itemId]: basketId } } })}
                      />
                      {st.g4?.checked && (() => {
                        const hits = g4Claims.filter((c) => st.g4?.claims?.[c.id] === c.expected).length;
                        const allOk = hits === g4Claims.length;
                        return (
                          <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 10, fontSize: 13, fontWeight: 700, border: `1px solid ${allOk ? '#10b981' : '#ef4444'}`, background: allOk ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.08)', color: allOk ? '#065f46' : '#991b1b' }}>
                            {allOk ? `✓ All ${hits}/${g4Claims.length} classifications correct!` : `✗ ${hits}/${g4Claims.length} classifications matched.`}
                          </div>
                        );
                      })()}
                    </div>
                    {!st.g4?.q4bCommitted && !readOnly && (
                      <button type="button" className="sb-game-btn" style={{ marginTop: 10 }} onClick={() => patch({ g4: { ...st.g4, q4bCommitted: true } })}>
                        Commit Q4b &amp; Reveal Q4c Update →
                      </button>
                    )}
                  </div>
                  {(st.g4?.q4bCommitted || readOnly) && (
                    <div className="sub sb-pop-in">
                      <b>Q4c (3 marks). Update Card B after recognised collective bargaining leverage is established (P becomes 1).</b>
                      <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                        <input type="text" disabled={readOnly} value={st.g4?.workerFlags || ''} onChange={(e) => patch({ g4: { ...st.g4, workerFlags: e.target.value } })} placeholder="New P/L/U flags (e.g. 111)..." />
                        <ChipRow options={['Dependent', 'Dominant', 'Definitive', 'Dangerous']} value={st.g4?.workerShifted || ''} checked={st.g4?.checked} expected="Definitive" readOnly={readOnly} onSelect={(v) => tapChip({ g4: { ...st.g4, workerShifted: v } })} />
                        <textarea rows={2} disabled={readOnly} value={st.g4?.actionRationale || ''} onChange={(e) => patch({ g4: { ...st.g4, actionRationale: e.target.value } })} placeholder="Specify one engagement action and explain why safety rights mattered even before P=1..." />
                      </div>
                    </div>
                  )}
                  <StageNav stage={4} readOnly={readOnly} onBack={() => goToStage(3)} onCheck={() => checkGame('g4', 'Game 4 Checked!')} onAdvance={() => advance(4)} />
                </div>
              )}

              {/* GAME 5 */}
              {st.stage === 5 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Six directors oversee the subsidiary: three executives, a UK parent representative, a local investor representative and one explicitly independent non-executive director. The country manager is also chair. The investor owns part of a proposed supplier; quality reports to sales. A confidential report raises pressure to release stock.
                  </p>
                  <DomainDiagnostic value={st.g5?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g5: { ...st.g5, domainClue: v } })} />
                  <RecallBlock id="g5_agency" customOverride={recallOv.g5_agency} state={st.recalls?.g5_agency} readOnly={readOnly} soundOn={soundOn} onReward={triggerReward} onUpdate={(r) => patch({ recalls: { ...st.recalls, g5_agency: r } })} />
                  <div className="sub">
                    <b>Q5a (2 marks). Calculate the explicitly independent director proportion (%).</b>
                    <div style={{ marginTop: 8 }}>
                      <NumField label="Independent director share (%)" value={st.g5?.indPct} placeholder="0.00%" checked={st.g5?.checked} expected={16.67} tol={0.15} readOnly={readOnly} onChange={(v) => patch({ g5: { ...st.g5, indPct: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q5b (5 marks). Complete the RACI matrix (Q=Quality, CM=Country Manager, PA=Public Affairs, C=Compliance, P=Procurement, B=Conflict-free Board).</b>
                    <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                      {G5_RACI_ROWS.map((r) => (
                        <div key={r.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>{r.decision}</div>
                          <ChipRow seedKey={`${playerSeed}-${r.id}`} options={[...G5_RACI_ROWS.map((x) => x.expected), 'Sales (A) / Q (R) / CM (C)']} value={st.g5?.raci?.[r.id] || ''} checked={st.g5?.checked} expected={r.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g5: { ...st.g5, raci: { ...(st.g5?.raci || {}), [r.id]: v } } })} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q5c (3 marks). Select the governance intervention and explain Board oversight vs operational accountability.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Disclose/recuse & protect quality escalation',
                          'B. Keep sales as sole release authority',
                          'C. Transfer every operating decision to the Board',
                        ]}
                        value={st.g5?.actionChoice || ''}
                        checked={st.g5?.checked}
                        expected="A. Disclose/recuse & protect quality escalation"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g5: { ...st.g5, actionChoice: v } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g5?.rationale || ''} onChange={(e) => patch({ g5: { ...st.g5, rationale: e.target.value } })} placeholder="Explain Board oversight (conflicts, independent escalation) vs management operational accountability..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <StageNav stage={5} readOnly={readOnly} onBack={() => goToStage(4)} onCheck={() => checkGame('g5', 'Game 5 Checked!')} onAdvance={() => advance(5)} />
                </div>
              )}

              {/* GAME 6 */}
              {st.stage === 6 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The country manager proposes a public affairs unit to engage policymakers on a hypothetical packaging-recovery consultation rather than seek privileged access. Four items arrive in the unit’s inbox.
                  </p>
                  <DomainDiagnostic value={st.g6?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g6: { ...st.g6, domainClue: v } })} />
                  <div className="sub">
                    <b>Q6a (4 marks). Name the four-part nonmarket lens and classify inbox cards A–D.</b>
                    <input type="text" disabled={readOnly} value={st.g6?.lensName || ''} onChange={(e) => patch({ g6: { ...st.g6, lensName: e.target.value } })} placeholder="Name the four-part lens (e.g. 4Is)..." style={{ width: '100%', margin: '8px 0 10px' }} />
                    <div style={{ display: 'grid', gap: 8 }}>
                      {G6_INBOX_CARDS.map((c) => (
                        <div key={c.id} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--line)' }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>{c.text}</div>
                          <ChipRow options={['Issues', 'Interests', 'Institutions', 'Information']} value={st.g6?.inbox?.[c.id] || ''} checked={st.g6?.checked} expected={c.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g6: { ...st.g6, inbox: { ...(st.g6?.inbox || {}), [c.id]: v } } })} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q6b (3 marks). Select the strongest ethical performance objective and justify why.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Secure three preferential exemptions this quarter',
                          'B. Obtain endorsement through donations',
                          'C. Count private meetings regardless of content',
                          'D. Disclosed evidence-reviewed submission & contact log',
                        ]}
                        value={st.g6?.objectiveChoice || ''}
                        checked={st.g6?.checked}
                        expected="D. Disclosed evidence-reviewed submission & contact log"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g6: { ...st.g6, objectiveChoice: v } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g6?.rationale || ''} onChange={(e) => patch({ g6: { ...st.g6, rationale: e.target.value } })} placeholder="Explain why process-based transparency respects independent authority..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <div className="sub">
                    <b>Q6c (3 marks). Draft one SMART objective and a two-rule mandate distinguishing advocacy from compliance or marketing.</b>
                    <input type="text" disabled={readOnly} value={st.g6?.objectiveText || ''} onChange={(e) => patch({ g6: { ...st.g6, objectiveText: e.target.value } })} placeholder="SMART objective with owner & verification measure..." style={{ width: '100%', marginTop: 8 }} />
                    <textarea rows={2} disabled={readOnly} value={st.g6?.ruleText || ''} onChange={(e) => patch({ g6: { ...st.g6, ruleText: e.target.value } })} placeholder="Two mandate rules (e.g. compliance retains clearance; advocacy uses authorised evidence-based channels)..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={6} readOnly={readOnly} onBack={() => goToStage(5)} onCheck={() => checkGame('g6', 'Game 6 Checked!')} onAdvance={() => advance(6)} />
                </div>
              )}

              {/* GAME 7 */}
              {st.stage === 7 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    An early-warning review identifies six risks. L represents qualitative likelihood and I impact (1–5); Prob is event probability. Severe safety, human-rights and integrity risks may never be accepted merely because their financial estimate is low.
                  </p>
                  <DomainDiagnostic value={st.g7?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g7: { ...st.g7, domainClue: v } })} />
                  <div className="sub">
                    <b>Q7a (5 marks). Name the risk management approach, calculate L×I and Expected Loss (GH₵) for all 6 risks, and identify the highest qualitative risk.</b>
                    <input type="text" disabled={readOnly} value={st.g7?.approachName || ''} onChange={(e) => patch({ g7: { ...st.g7, approachName: e.target.value } })} placeholder="Overall approach (e.g. Enterprise Risk Management / ERM)..." style={{ width: '100%', margin: '8px 0 10px' }} />
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                        <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Scenario</th><th>L</th><th>I</th><th>Prob</th><th style={{ textAlign: 'right', padding: 5 }}>Loss (GH₵)</th><th style={{ textAlign: 'right', padding: 5 }}>Your L×I</th><th style={{ textAlign: 'right', padding: 5 }}>Your Exp. Loss</th></tr></thead>
                        <tbody>
                          {G7_RISKS.map((r) => (
                            <tr key={r.id} style={{ borderTop: '1px solid var(--line)' }}>
                              <td style={{ padding: 5 }}>{r.name}</td>
                              <td style={{ textAlign: 'center' }}>{r.l}</td>
                              <td style={{ textAlign: 'center' }}>{r.i}</td>
                              <td style={{ textAlign: 'center' }}>{r.prob}</td>
                              <td style={{ textAlign: 'right', padding: 5 }}>{r.loss.toLocaleString()}</td>
                              <td style={{ padding: 4, textAlign: 'right' }}>
                                <input type="text" disabled={readOnly} value={st.g7?.scores?.[r.id] ?? ''} onChange={(e) => patch({ g7: { ...st.g7, scores: { ...(st.g7?.scores || {}), [r.id]: e.target.value } } })} style={{ width: 62, textAlign: 'right' }} placeholder="0" />
                              </td>
                              <td style={{ padding: 4, textAlign: 'right' }}>
                                <input type="text" disabled={readOnly} value={st.g7?.losses?.[r.id] ?? ''} onChange={(e) => patch({ g7: { ...st.g7, losses: { ...(st.g7?.losses || {}), [r.id]: e.target.value } } })} style={{ width: 92, textAlign: 'right' }} placeholder="0" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <small className="muted" style={{ display: 'block', marginBottom: 4 }}>Highest-scoring qualitative risk (L × I):</small>
                      <ChipRow options={['Product safety defect', 'Water/waste dispute', 'Privacy incident', 'Warehouse safety']} value={st.g7?.topQualitative || ''} checked={st.g7?.checked} expected="Water/waste dispute" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, topQualitative: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q7b (2 marks). If water/waste monitoring reduces Prob from 0.30 to 0.10, calculate residual expected loss and reduction. Does this alone justify rejecting the GH₵100,000 allocation?</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Residual expected loss (GH₵)" value={st.g7?.residualLoss} placeholder="0" checked={st.g7?.checked} expected={30000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g7: { ...st.g7, residualLoss: v } })} />
                      <NumField label="Expected-loss reduction (GH₵)" value={st.g7?.waterReduction} placeholder="0" checked={st.g7?.checked} expected={60000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g7: { ...st.g7, waterReduction: v } })} />
                      <ChipRow options={['No', 'Yes']} value={st.g7?.rejectOnThis || ''} checked={st.g7?.checked} expected="No" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, rejectOnThis: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q7c (3 marks). Triage warehouse near-miss, intermediary offer, and policy proposal with owners &amp; requirement rationale.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <div><small className="muted">Warehouse near-miss:</small><ChipRow options={['Stop unsafe work & escalate', 'Ignore (score 10)']} value={st.g7?.warehouseTriage || ''} checked={st.g7?.checked} expected="Stop unsafe work & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, warehouseTriage: v } })} /></div>
                      <div><small className="muted">Intermediary offer:</small><ChipRow options={['Reject & escalate to compliance', 'Accept quietly']} value={st.g7?.intermediaryTriage || ''} checked={st.g7?.checked} expected="Reject & escalate to compliance" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, intermediaryTriage: v } })} /></div>
                      <div><small className="muted">Policy proposal:</small><ChipRow options={['Monitor & consult PA', 'Lobby privately']} value={st.g7?.policyTriage || ''} checked={st.g7?.checked} expected="Monitor & consult PA" readOnly={readOnly} onSelect={(v) => tapChip({ g7: { ...st.g7, policyTriage: v } })} /></div>
                      <textarea rows={2} disabled={readOnly} value={st.g7?.rationale || ''} onChange={(e) => patch({ g7: { ...st.g7, rationale: e.target.value } })} placeholder="Assign owners and explain why L×I = 10 cannot waive mandatory safety & integrity requirements..." />
                    </div>
                  </div>
                  <StageNav stage={7} readOnly={readOnly} onBack={() => goToStage(6)} onCheck={() => checkGame('g7', 'Game 7 Checked!')} onAdvance={() => advance(7)} />
                </div>
              )}

              {/* GAME 8 */}
              {st.stage === 8 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Option A yields GH₵180,000 before risk with a 0.25 probability of GH₵100,000 disruption loss, skipping worker consultation and safety/privacy checks. Option B yields GH₵145,000 before risk with a 0.05 probability of GH₵100,000 disruption loss after due diligence and consultation.
                  </p>
                  <DomainDiagnostic value={st.g8?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, domainClue: v } })} />
                  <div className="sub">
                    <b>Q8a (3 marks). Calculate expected financial contribution for Option A &amp; B, select the higher option, and state if financial ranking alone is adequate.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Option A expected contribution (GH₵)" value={st.g8?.expA} placeholder="0" checked={st.g8?.checked} expected={155000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expA: v } })} />
                      <NumField label="Option B expected contribution (GH₵)" value={st.g8?.expB} placeholder="0" checked={st.g8?.checked} expected={140000} tol={100} readOnly={readOnly} onChange={(v) => patch({ g8: { ...st.g8, expB: v } })} />
                      <div><small className="muted">Higher financial option:</small><ChipRow options={['Option A', 'Option B']} value={st.g8?.financiallyAttractive || ''} checked={st.g8?.checked} expected="Option A" readOnly={readOnly} onSelect={(v) => tapChip({ g8: { ...st.g8, financiallyAttractive: v } })} /></div>
                      <div><small className="muted">Is financial ranking alone adequate?</small><ChipRow options={['No', 'Yes']} value={st.g8?.adequateAlone || ''} checked={st.g8?.checked} expected="No" readOnly={readOnly} onSelect={(v) => tapChip({ g8: { ...st.g8, adequateAlone: v } })} /></div>
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q8b (4 marks). Name and apply the four ethical approaches (consequences, duties, rights, fairness) to A or B.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <input type="text" disabled={readOnly} value={st.g8?.ethicsConseq || ''} onChange={(e) => patch({ g8: { ...st.g8, ethicsConseq: e.target.value } })} placeholder="Consequences (Utilitarianism / Teleology) + application..." />
                      <input type="text" disabled={readOnly} value={st.g8?.ethicsDuty || ''} onChange={(e) => patch({ g8: { ...st.g8, ethicsDuty: e.target.value } })} placeholder="Duties (Deontology) + application..." />
                      <input type="text" disabled={readOnly} value={st.g8?.ethicsRights || ''} onChange={(e) => patch({ g8: { ...st.g8, ethicsRights: e.target.value } })} placeholder="Rights-based ethics + application..." />
                      <input type="text" disabled={readOnly} value={st.g8?.ethicsFair || ''} onChange={(e) => patch({ g8: { ...st.g8, ethicsFair: e.target.value } })} placeholder="Fairness (Procedural / Distributive justice) + application..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q8c (3 marks). Select the defensible current option and state a valid future condition.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Deploy Option A immediately',
                          'B. Redesign Option A before reconsideration',
                          'C. Proceed with either and compensate later',
                          'D. Select Option B, subject to verified safeguards',
                        ]}
                        value={st.g8?.currentOption || ''}
                        checked={st.g8?.checked}
                        expected="D. Select Option B, subject to verified safeguards"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g8: { ...st.g8, currentOption: v } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g8?.rationale || ''} onChange={(e) => patch({ g8: { ...st.g8, rationale: e.target.value } })} placeholder="Justify mandatory verification & future redesign condition..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <StageNav stage={8} readOnly={readOnly} onBack={() => goToStage(7)} onCheck={() => checkGame('g8', 'Game 8 Checked!')} onAdvance={() => advance(8)} />
                </div>
              )}

              {/* GAME 9 */}
              {st.stage === 9 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    You are acting country manager. An intermediary claims an unofficial payment will accelerate approval; a manager calls it normal; junior staff fear reporting because bonuses depend on launch speed.
                  </p>
                  <DomainDiagnostic value={st.g9?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g9: { ...st.g9, domainClue: v } })} />
                  <div className="sub">
                    <b>Q9a (4 marks). Stage 1 &amp; Stage 2 — Respond to the unofficial payment offer and the request not to document it.</b>
                    <div style={{ marginTop: 8 }}>
                      <small className="muted">Stage 1: Intermediary requests unofficial payment</small>
                      <ChipRow options={['A. Pay', 'B. Conceal', 'C. Reject & document']} value={st.g9?.stage1Choice || ''} checked={st.g9?.checked} expected="C. Reject & document" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, stage1Choice: v, stage1Committed: true } })} />
                    </div>
                    {(st.g9?.stage1Committed || readOnly) && (
                      <div className="sb-pop-in" style={{ marginTop: 10 }}>
                        <small className="muted">Stage 2: Sales manager says not to document the offer</small>
                        <ChipRow options={['A. Preserve evidence & escalate', 'B. Suppress evidence']} value={st.g9?.stage2Choice || ''} checked={st.g9?.checked} expected="A. Preserve evidence & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, stage2Choice: v, stage2Committed: true } })} />
                      </div>
                    )}
                    <textarea rows={2} disabled={readOnly} value={st.g9?.rationale || ''} onChange={(e) => patch({ g9: { ...st.g9, rationale: e.target.value } })} placeholder="Justify both Stage 1 and Stage 2 decisions..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  {(st.g9?.stage2Committed || readOnly) && (
                    <>
                      <div className="sub sb-pop-in">
                        <b>Q9b (3 marks). Stage 3 — Draft a reply to the junior employee and order the reporting actions.</b>
                        <textarea rows={2} disabled={readOnly} value={st.g9?.employeeReply || ''} onChange={(e) => patch({ g9: { ...st.g9, employeeReply: e.target.value } })} placeholder="Empathetic reply confirming non-retaliation, independent reporting route & confidentiality within lawful limits..." style={{ width: '100%', marginTop: 8 }} />
                        <input type="text" disabled={readOnly} value={st.g9?.sequenceOrder || ''} onChange={(e) => patch({ g9: { ...st.g9, sequenceOrder: e.target.value } })} placeholder="Sequence: Protected report → Preserve evidence → Independent review → Corrective action/referral" style={{ width: '100%', marginTop: 8 }} />
                      </div>
                      <div className="sub sb-pop-in">
                        <b>Q9c (3 marks). Stage 4 — Select leadership model, contrast immoral vs amoral, and redesign speed-only incentives.</b>
                        <ChipRow options={['Immoral management', 'Amoral management', 'Moral management']} value={st.g9?.moralType || ''} checked={st.g9?.checked} expected="Moral management" readOnly={readOnly} onSelect={(v) => tapChip({ g9: { ...st.g9, moralType: v } })} />
                        <textarea rows={2} disabled={readOnly} value={st.g9?.incentiveChange || ''} onChange={(e) => patch({ g9: { ...st.g9, incentiveChange: e.target.value } })} placeholder="Contrast deliberate disregard (immoral) vs ethical blindness (amoral), and propose bonus redesign..." style={{ width: '100%', marginTop: 10 }} />
                      </div>
                    </>
                  )}
                  <StageNav stage={9} readOnly={readOnly} onBack={() => goToStage(8)} onCheck={() => checkGame('g9', 'Game 9 Checked!')} onAdvance={() => advance(9)} />
                </div>
              )}

              {/* GAME 10 */}
              {st.stage === 10 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The digital team holds 12,000 adult/trade contact records: 9,600 documented permissions, 1,500 missing evidence, and 900 withdrawn. Proposals include off-duty GPS tracking and automated audience selection without reliable age/vulnerability verification.
                  </p>
                  <DomainDiagnostic value={st.g10?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, domainClue: v } })} />
                  <div className="sub">
                    <b>Q10a (4 marks). Calculate the three proportions (%) and assign processing status to each group.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Documented permission (%)" value={st.g10?.pctDoc} placeholder="0.00%" checked={st.g10?.checked} expected={80} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctDoc: v } })} />
                      <ChipRow options={['Eligible subject to checks', 'Hold pending basis/evidence', 'Suppress for this purpose']} value={st.g10?.docStatus || ''} checked={st.g10?.checked} expected="Eligible subject to checks" readOnly={readOnly} onSelect={(v) => tapChip({ g10: { ...st.g10, docStatus: v } })} />
                      <NumField label="Evidence missing (%)" value={st.g10?.pctMissing} placeholder="0.00%" checked={st.g10?.checked} expected={12.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctMissing: v } })} />
                      <ChipRow options={['Eligible subject to checks', 'Hold pending basis/evidence', 'Suppress for this purpose']} value={st.g10?.missingStatus || ''} checked={st.g10?.checked} expected="Hold pending basis/evidence" readOnly={readOnly} onSelect={(v) => tapChip({ g10: { ...st.g10, missingStatus: v } })} />
                      <NumField label="Permission withdrawn (%)" value={st.g10?.pctWithdrawn} placeholder="0.00%" checked={st.g10?.checked} expected={7.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g10: { ...st.g10, pctWithdrawn: v } })} />
                      <ChipRow options={['Eligible subject to checks', 'Hold pending basis/evidence', 'Suppress for this purpose']} value={st.g10?.withdrawnStatus || ''} checked={st.g10?.checked} expected="Suppress for this purpose" readOnly={readOnly} onSelect={(v) => tapChip({ g10: { ...st.g10, withdrawnStatus: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q10b (3 marks). Select the defensible package and explain two privacy/fairness principles.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Restrict use, reject off-duty GPS & block unverifiable automation',
                          'B. Use all records and track staff continuously',
                          'C. Ignore withdrawals if service improves',
                        ]}
                        value={st.g10?.offDutyTrack || ''}
                        checked={st.g10?.checked}
                        expected="A. Restrict use, reject off-duty GPS & block unverifiable automation"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g10: { ...st.g10, offDutyTrack: v } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g10?.rationale || ''} onChange={(e) => patch({ g10: { ...st.g10, rationale: e.target.value } })} placeholder="Explain necessity/proportionality and data minimisation/autonomy/fairness..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <div className="sub">
                    <b>Q10c (3 marks). Complete the 3-row mini data-impact assessment (risk, affected party, control, owner, verification check).</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <input type="text" disabled={readOnly} value={st.g10?.piaContacts || ''} onChange={(e) => patch({ g10: { ...st.g10, piaContacts: e.target.value } })} placeholder="Row 1 (Contact processing): risk, party, control, owner, check..." />
                      <input type="text" disabled={readOnly} value={st.g10?.piaGps || ''} onChange={(e) => patch({ g10: { ...st.g10, piaGps: e.target.value } })} placeholder="Row 2 (Employee tracking): risk, party, control, owner, check..." />
                      <input type="text" disabled={readOnly} value={st.g10?.piaAuto || ''} onChange={(e) => patch({ g10: { ...st.g10, piaAuto: e.target.value } })} placeholder="Row 3 (Automated selection): risk, party, control, owner, check..." />
                    </div>
                  </div>
                  <StageNav stage={10} readOnly={readOnly} onBack={() => goToStage(9)} onCheck={() => checkGame('g10', 'Game 10 Checked!')} onAdvance={() => advance(10)} />
                </div>
              )}

              {/* GAME 11 */}
              {st.stage === 11 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    A lower-cost Ghanaian supplier has incomplete subcontractor labour and packaging-waste records; a higher-priced supplier offers stronger evidence but must still be verified.
                  </p>
                  <DomainDiagnostic value={st.g11?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g11: { ...st.g11, domainClue: v } })} />
                  <div className="sub">
                    <b>Q11a (3 marks). Name the international framework (Protect–Respect–Remedy) and distinguish basic rights from locally adaptable practices.</b>
                    <input type="text" disabled={readOnly} value={st.g11?.framework || ''} onChange={(e) => patch({ g11: { ...st.g11, framework: e.target.value } })} placeholder="Framework name (e.g. UN Guiding Principles / UNGPs)..." style={{ width: '100%', marginTop: 8 }} />
                    <textarea rows={2} disabled={readOnly} value={st.g11?.rightsVsLocal || ''} onChange={(e) => patch({ g11: { ...st.g11, rightsVsLocal: e.target.value } })} placeholder="Distinguish universal core rights/safety vs locally adaptable engagement/language..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub">
                    <b>Q11b (3 marks). Classify supplier evidence cards A–D and explain why a signed code or audit is not full proof.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      {G11_SUPPLIER_CARDS.map((c) => (
                        <div key={c.id} style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line)' }}>
                          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{c.text}</div>
                          <ChipRow options={['Uncertain', 'Verified within scope', 'Uncertain / Red flag', 'Red flag requiring escalation']} value={st.g11?.cards?.[c.id] || ''} checked={st.g11?.checked} expected={c.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g11: { ...st.g11, cards: { ...(st.g11?.cards || {}), [c.id]: v } } })} />
                        </div>
                      ))}
                      <input type="text" disabled={readOnly} value={st.g11?.evidenceRationale || ''} onChange={(e) => patch({ g11: { ...st.g11, evidenceRationale: e.target.value } })} placeholder="Why a signed code/audit alone is insufficient..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q11c (4 marks). Select the response, record Supplier Approval Status, and state the award requirement &amp; follow-up/exit rule.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Award lower-cost deal now',
                          'B. Assume higher cost guarantees compliance',
                          'C. Pause award, verify evidence & require remedy',
                        ]}
                        value={st.g11?.partnerAction || ''}
                        checked={st.g11?.checked}
                        expected="C. Pause award, verify evidence & require remedy"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g11: { ...st.g11, partnerAction: v } })}
                      />
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <small className="muted">Supplier Approval Status:</small>
                      <ChipRow options={['Approved', 'Pending Approval', 'Not Approved']} value={st.g11?.approvalStatus || ''} checked={st.g11?.checked} expected="Pending Approval" readOnly={readOnly} onSelect={(v) => tapChip({ g11: { ...st.g11, approvalStatus: v } })} />
                    </div>
                    <input type="text" disabled={readOnly} value={st.g11?.followUpRule || ''} onChange={(e) => patch({ g11: { ...st.g11, followUpRule: e.target.value } })} placeholder="Award requirement & follow-up/exit rule..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={11} readOnly={readOnly} onBack={() => goToStage(10)} onCheck={() => checkGame('g11', 'Game 11 Checked!')} onAdvance={() => advance(11)} />
                </div>
              )}

              {/* GAME 12 */}
              {st.stage === 12 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Sheffield Brew wants to evaluate contracted local packaging. The country manager assumes one business registration certificate gives permission for every activity. Environmental and technical approvals are still pending.
                  </p>
                  <DomainDiagnostic value={st.g12?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g12: { ...st.g12, domainClue: v } })} />
                  <div className="sub">
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <b>Q12a (4 marks). Match obligations A–F to the Ghanaian institutions and classify two as economic vs social regulation.</b>
                      <span className="tag" style={{ marginRight: 0 }}>{g12Regulators.filter((r) => st.g12?.regulators?.[r.id]).length} / {g12Regulators.length} matched</span>
                    </div>
                    <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                      {g12Regulators.map((r, idx) => {
                        const chosen = Boolean(st.g12?.regulators?.[r.id]);
                        return (
                          <div key={r.id} className={`sb-item-card ${chosen ? 'is-answered' : ''}`} style={{ animationDelay: `${idx * 45}ms` }}>
                            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.issue}</div>
                              {chosen && <span className="sb-pop-in" style={{ color: '#1b4d2e', fontWeight: 800, fontSize: 12 }}>✓</span>}
                            </div>
                            <ChipRow seedKey={`${playerSeed}-${r.id}`} options={G12_REGULATORS.map((x) => x.expected)} value={st.g12?.regulators?.[r.id] || ''} checked={st.g12?.checked} expected={r.expected} readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, regulators: { ...(st.g12?.regulators || {}), [r.id]: v } } })} />
                          </div>
                        );
                      })}
                      <input type="text" disabled={readOnly} value={st.g12?.regTypes || ''} onChange={(e) => patch({ g12: { ...st.g12, regTypes: e.target.value } })} placeholder="Classify two obligations as economic vs social regulation (e.g. excise=economic, EPA/FDA=social)..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q12b (3 marks). Approvals tracker — record status for Environmental &amp; Technical approvals and scope note.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <div><small className="muted">Environmental permit (EPA Act 1124):</small><ChipRow options={['Approved', 'Pending Approval', 'Not Approved']} value={st.g12?.envStatus || ''} checked={st.g12?.checked} expected="Pending Approval" readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, envStatus: v } })} /></div>
                      <div><small className="muted">Technical / FDA &amp; GSA conformity:</small><ChipRow options={['Approved', 'Pending Approval', 'Not Approved']} value={st.g12?.techStatus || ''} checked={st.g12?.checked} expected="Pending Approval" readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, techStatus: v } })} /></div>
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q12c (3 marks). Select the defensible action, Local Packaging Approval Status, and public-interest / capture rationale.</b>
                    <ChipRow
                      options={[
                        'A. Continue evaluation only; withhold packaging',
                        'B. Start packaging now',
                        'C. Blanket registration',
                      ]}
                      value={st.g12?.canPackNow || ''}
                      checked={st.g12?.checked}
                      expected="A. Continue evaluation only; withhold packaging"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g12: { ...st.g12, canPackNow: v } })}
                    />
                    <div style={{ marginTop: 8 }}>
                      <small className="muted">Local Packaging Approval Status:</small>
                      <ChipRow options={['Approved', 'Pending Approval', 'Not Approved']} value={st.g12?.approvalStatus || ''} checked={st.g12?.checked} expected="Pending Approval" readOnly={readOnly} onSelect={(v) => tapChip({ g12: { ...st.g12, approvalStatus: v } })} />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g12?.rationale || ''} onChange={(e) => patch({ g12: { ...st.g12, rationale: e.target.value } })} placeholder="Justify using public-interest & regulatory-capture concepts + scope verification note..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <StageNav stage={12} readOnly={readOnly} onBack={() => goToStage(11)} onCheck={() => checkGame('g12', 'Game 12 Checked!')} onAdvance={() => advance(12)} />
                </div>
              )}

              {/* GAME 13 */}
              {st.stage === 13 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    A public consultation considers a fictional 100,000-container recovery pilot with a 60% target, safe handling and an inclusive process. Costs and projections below are hypothetical policy comparisons.
                  </p>
                  <DomainDiagnostic value={st.g13?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, domainClue: v } })} />
                  <div className="sub">
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, marginBottom: 10 }}>
                      <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Option</th><th style={{ textAlign: 'right', padding: 5 }}>Cost (GH₵)</th><th style={{ textAlign: 'right', padding: 5 }}>Projected Recovery</th></tr></thead>
                      <tbody>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Status quo</td><td style={{ textAlign: 'right', padding: 5 }}>70,000</td><td style={{ textAlign: 'right', padding: 5 }}>30,000</td></tr>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>A. Individual scheme</td><td style={{ textAlign: 'right', padding: 5 }}>210,000</td><td style={{ textAlign: 'right', padding: 5 }}>65,000</td></tr>
                        <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>B. Shared monitored infrastructure</td><td style={{ textAlign: 'right', padding: 5 }}>180,000</td><td style={{ textAlign: 'right', padding: 5 }}>70,000</td></tr>
                      </tbody>
                    </table>
                    <b>Q13a (4 marks). Identify policy-cycle stage, calculate recovery rates (%) &amp; incremental cost per extra unit vs status quo (GH₵), and target flags.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <ChipRow options={['Agenda setting', 'Formulation & consultation', 'Implementation', 'Evaluation']} value={st.g13?.cycleStage || ''} checked={st.g13?.checked} expected="Formulation & consultation" readOnly={readOnly} onSelect={(v) => tapChip({ g13: { ...st.g13, cycleStage: v } })} />
                      <NumField label="Option A recovery rate (%)" value={st.g13?.rateA} placeholder="0.00%" checked={st.g13?.checked} expected={65} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, rateA: v } })} />
                      <NumField label="Option B recovery rate (%)" value={st.g13?.rateB} placeholder="0.00%" checked={st.g13?.checked} expected={70} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, rateB: v } })} />
                      <NumField label="Option A incremental cost per extra unit (GH₵)" value={st.g13?.incCostA} placeholder="0.00" checked={st.g13?.checked} expected={4} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, incCostA: v } })} />
                      <NumField label="Option B incremental cost per extra unit (GH₵)" value={st.g13?.incCostB} placeholder="0.00" checked={st.g13?.checked} expected={2.75} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g13: { ...st.g13, incCostB: v } })} />
                      <ChipRow options={['Both A and B meet 60%', 'Only B meets 60%', 'Neither meets 60%']} value={st.g13?.bothMeetTarget || ''} checked={st.g13?.checked} expected="Both A and B meet 60%" readOnly={readOnly} onSelect={(v) => tapChip({ g13: { ...st.g13, bothMeetTarget: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q13b (3 marks). Draft an evidence-based consultation position (80–120 words): disclose interest, compare fairly, and respect regulator independence.</b>
                    <textarea rows={3} disabled={readOnly} value={st.g13?.submissionText || ''} onChange={(e) => patch({ g13: { ...st.g13, submissionText: e.target.value } })} placeholder="Write 80–120 word policy submission..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub">
                    <b>Q13c (3 marks). Public hearing record: state stakeholder interests, questions, conditions, and record any dissent/provisional outcome.</b>
                    <textarea rows={2} disabled={readOnly} value={st.g13?.hearingOutcome || ''} onChange={(e) => patch({ g13: { ...st.g13, hearingOutcome: e.target.value } })} placeholder="Record hearing perspectives (chair, company, retailer, waste-worker, expert) and dissent..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={13} readOnly={readOnly} onBack={() => goToStage(12)} onCheck={() => checkGame('g13', 'Game 13 Checked!')} onAdvance={() => advance(13)} />
                </div>
              )}

              {/* GAME 14 */}
              {st.stage === 14 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    A distributor listing falsely attributes a health benefit to Sheffield Brew’s product; another omits a required warning. A review of 200 product-information items finds 150 verified, 35 incomplete/outdated, and 15 unsupported or misleading.
                  </p>
                  <DomainDiagnostic value={st.g14?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, domainClue: v } })} />
                  <div className="sub">
                    <b>Q14a (3 marks). Calculate the three proportions (%) and name the concept describing unequal knowledge between seller and consumer.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Verified (%)" value={st.g14?.pctVerified} placeholder="0.00%" checked={st.g14?.checked} expected={75} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctVerified: v } })} />
                      <NumField label="Incomplete evidence (%)" value={st.g14?.pctIncomplete} placeholder="0.00%" checked={st.g14?.checked} expected={17.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctIncomplete: v } })} />
                      <NumField label="Misleading/unsupported (%)" value={st.g14?.pctMisleading} placeholder="0.00%" checked={st.g14?.checked} expected={7.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g14: { ...st.g14, pctMisleading: v } })} />
                      <input type="text" disabled={readOnly} value={st.g14?.conceptTerm || ''} onChange={(e) => patch({ g14: { ...st.g14, conceptTerm: e.target.value } })} placeholder="Concept for unequal seller–consumer knowledge..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q14b (4 marks). Triage records A–D and explain why a high verified rate cannot excuse misleading items.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <div><small className="muted">A. Verified item:</small><ChipRow options={['Maintain subject to approval', 'Hold / verify', 'Remove / correct immediately & escalate']} value={st.g14?.triageA || ''} checked={st.g14?.checked} expected="Maintain subject to approval" readOnly={readOnly} onSelect={(v) => tapChip({ g14: { ...st.g14, triageA: v } })} /></div>
                      <div><small className="muted">B. Missing evidence item:</small><ChipRow options={['Maintain subject to approval', 'Hold / verify', 'Remove / correct immediately & escalate']} value={st.g14?.triageB || ''} checked={st.g14?.checked} expected="Hold / verify" readOnly={readOnly} onSelect={(v) => tapChip({ g14: { ...st.g14, triageB: v } })} /></div>
                      <div><small className="muted">C. Known misleading claim:</small><ChipRow options={['Maintain subject to approval', 'Hold / verify', 'Remove / correct immediately & escalate']} value={st.g14?.triageC || ''} checked={st.g14?.checked} expected="Remove / correct immediately & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g14: { ...st.g14, triageC: v } })} /></div>
                      <div><small className="muted">D. Omitted mandatory warning:</small><ChipRow options={['Maintain subject to approval', 'Hold / verify', 'Remove / correct immediately & escalate']} value={st.g14?.triageD || ''} checked={st.g14?.checked} expected="Remove / correct immediately & escalate" readOnly={readOnly} onSelect={(v) => tapChip({ g14: { ...st.g14, triageD: v } })} /></div>
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q14c (3 marks). Draft a neutral corrective notice (non-promotional) and an audit &amp; remedy rule.</b>
                    <textarea rows={2} disabled={readOnly} value={st.g14?.correctionNotice || ''} onChange={(e) => patch({ g14: { ...st.g14, correctionNotice: e.target.value } })} placeholder="Neutral correction notice + distributor accountability, complaint channel & independent audit rule..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={14} readOnly={readOnly} onBack={() => goToStage(13)} onCheck={() => checkGame('g14', 'Game 14 Checked!')} onAdvance={() => advance(14)} />
                </div>
              )}

              {/* GAME 15 */}
              {st.stage === 15 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="sub sb-shock-card" style={{ marginTop: 0 }}>
                    <div className="sb-ticker-bar">
                      <span className="sb-ticker-track">
                        🚨 QUALITY ALERT: 12,000 BATCH UNITS · 3,200 WAREHOUSE QUARANTINE · 8,800 SHIPPED · GH₵300,000 SEPARATE EMERGENCY RESERVE 🚨
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                      A quality alert concerns a potentially unsafe batch of 12,000 units (3,200 in warehouse, 8,800 shipped). A director wants to keep selling until injury is proven. Emergency costs have a separate GH₵300,000 reserve.
                    </p>
                  </div>
                  <DomainDiagnostic value={st.g15?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, domainClue: v } })} />
                  <div className="sub">
                    <b>Q15a (2 marks). Stage 1 — Select immediate action and give your protective rationale.</b>
                    <div style={{ marginTop: 8 }}>
                      <ChipRow
                        options={[
                          'A. Continue selling',
                          'B. Announce safe',
                          'C. Hold affected stock & trace',
                        ]}
                        value={st.g15?.stage1Choice || ''}
                        checked={st.g15?.checked}
                        expected="C. Hold affected stock & trace"
                        readOnly={readOnly}
                        onSelect={(v) => tapChip({ g15: { ...st.g15, stage1Choice: v, stage1Committed: true } })}
                      />
                    </div>
                    <textarea rows={2} disabled={readOnly} value={st.g15?.rationale || ''} onChange={(e) => patch({ g15: { ...st.g15, rationale: e.target.value } })} placeholder="Explain why absence of proven injury does not establish safety..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  {(st.g15?.stage1Committed || readOnly) && (
                    <>
                      <div className="sub sb-pop-in">
                        <b>Q15b (5 marks). Stage 2 Checkpoint — At review, 6,600 shipped units are physically recovered and 1,100 confirmed quarantined at trade accounts. Costs: GH₵140,000 mobilisation + GH₵6 × 8,800 shipped + GH₵35,000 support.</b>
                        <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                          <NumField label="Physically recovered share of shipped units (%)" value={st.g15?.pctRecovered} placeholder="0.00%" checked={st.g15?.checked} expected={75} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctRecovered: v } })} />
                          <NumField label="Accounted-for share of shipped units (%)" value={st.g15?.pctShippedAccounted} placeholder="0.00%" checked={st.g15?.checked} expected={87.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctShippedAccounted: v } })} />
                          <NumField label="Total batch accounted-for share (%)" value={st.g15?.pctBatchAccounted} placeholder="0.00%" checked={st.g15?.checked} expected={90.83} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, pctBatchAccounted: v } })} />
                          <NumField label="Unaccounted units remaining" value={st.g15?.unaccounted} placeholder="0" checked={st.g15?.checked} expected={1100} tol={5} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, unaccounted: v } })} />
                          <NumField label="Total emergency provision (GH₵)" value={st.g15?.emergencyCost} placeholder="0" checked={st.g15?.checked} expected={227800} tol={100} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, emergencyCost: v } })} />
                          <NumField label="Remaining emergency reserve (GH₵)" value={st.g15?.remainingReserve} placeholder="0" checked={st.g15?.checked} expected={72200} tol={100} readOnly={readOnly} onChange={(v) => patch({ g15: { ...st.g15, remainingReserve: v } })} />
                        </div>
                      </div>
                      <div className="sub sb-pop-in">
                        <b>Q15c (3 marks). Stage 3 — Draft factual holding statement, release/escalation rule, and name the crisis communication theory.</b>
                        <textarea rows={2} disabled={readOnly} value={st.g15?.holdingStatement || ''} onChange={(e) => patch({ g15: { ...st.g15, holdingStatement: e.target.value } })} placeholder="Factual holding statement (known facts, uncertainty, service channel, next update) + release & funding escalation rule..." style={{ width: '100%', marginTop: 8 }} />
                        <input type="text" disabled={readOnly} value={st.g15?.theoryName || ''} onChange={(e) => patch({ g15: { ...st.g15, theoryName: e.target.value } })} placeholder="Crisis communication theory (e.g. Situational Crisis Communication Theory / SCCT)..." style={{ width: '100%', marginTop: 8 }} />
                      </div>
                    </>
                  )}
                  <StageNav stage={15} readOnly={readOnly} onBack={() => goToStage(14)} onCheck={() => checkGame('g15', 'Game 15 Checked!')} onAdvance={() => advance(15)} />
                </div>
              )}

              {/* GAME 16 */}
              {st.stage === 16 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The prospective contract packaging partner reports whole-facility water use (500,000 → 440,000 L), finished output (100,000 → 110,000 L), and containers recovered (30,000 → 55,000 out of 100,000; hypothetical 60% target). A manager wants to claim “green operations”.
                  </p>
                  <DomainDiagnostic value={st.g16?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, domainClue: v } })} />
                  <div className="sub">
                    <b>Q16a (5 marks). Calculate all 9 environmental performance metrics.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Baseline water intensity (L/L)" value={st.g16?.waterBase} placeholder="0.00" checked={st.g16?.checked} expected={5} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, waterBase: v } })} />
                      <NumField label="Later water intensity (L/L)" value={st.g16?.waterLater} placeholder="0.00" checked={st.g16?.checked} expected={4} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, waterLater: v } })} />
                      <NumField label="Intensity relative change (%)" value={st.g16?.intensityChange} placeholder="-20" checked={st.g16?.checked} expected={-20} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, intensityChange: v } })} />
                      <NumField label="Total water use change (%)" value={st.g16?.waterChange} placeholder="-12" checked={st.g16?.checked} expected={-12} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, waterChange: v } })} />
                      <NumField label="Finished output change (%)" value={st.g16?.outputChange} placeholder="+10" checked={st.g16?.checked} expected={10} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, outputChange: v } })} />
                      <NumField label="Baseline recovery rate (%)" value={st.g16?.recoveryBase} placeholder="0.00%" checked={st.g16?.checked} expected={30} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, recoveryBase: v } })} />
                      <NumField label="Later recovery rate (%)" value={st.g16?.recoveryLater} placeholder="0.00%" checked={st.g16?.checked} expected={55} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, recoveryLater: v } })} />
                      <NumField label="Recovery change (percentage points)" value={st.g16?.recoveryChangePp} placeholder="25" checked={st.g16?.checked} expected={25} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, recoveryChangePp: v } })} />
                      <NumField label="Gap below 60% target (percentage points)" value={st.g16?.targetGapPp} placeholder="5" checked={st.g16?.checked} expected={5} tol={0.5} readOnly={readOnly} onChange={(v) => patch({ g16: { ...st.g16, targetGapPp: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q16b (2 marks). Name the 3-pillar framework, decide if a broad green claim is justified, and cite a missing material impact.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <input type="text" disabled={readOnly} value={st.g16?.frameworkName || ''} onChange={(e) => patch({ g16: { ...st.g16, frameworkName: e.target.value } })} placeholder="Framework (e.g. Triple bottom line)..." />
                      <ChipRow options={['No', 'Yes']} value={st.g16?.greenClaimOk || ''} checked={st.g16?.checked} expected="No" readOnly={readOnly} onSelect={(v) => tapChip({ g16: { ...st.g16, greenClaimOk: v } })} />
                      <input type="text" disabled={readOnly} value={st.g16?.missingImpact || ''} onChange={(e) => patch({ g16: { ...st.g16, missingImpact: e.target.value } })} placeholder="Absolute vs intensity & missing impact (e.g. water access, effluent, waste-worker safety)..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q16c (3 marks). Prepare a 3-item corrective environmental scorecard (metric, owner, target/approval requirement, verification).</b>
                    <textarea rows={3} disabled={readOnly} value={st.g16?.scorecard || ''} onChange={(e) => patch({ g16: { ...st.g16, scorecard: e.target.value } })} placeholder="3 rows: (1) Absolute water/effluent, (2) Verified recovery ≥60%, (3) Affected resident/waste-worker remedy..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={16} readOnly={readOnly} onBack={() => goToStage(15)} onCheck={() => checkGame('g16', 'Game 16 Checked!')} onAdvance={() => advance(16)} />
                </div>
              )}

              {/* GAME 17 */}
              {st.stage === 17 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Residents raise water, traffic, waste and job-access concerns. Leaders request a donation conditional on endorsing the plant. Grievance register: 10 opening unresolved, 30 new, 24 closed administratively, 18 of those with independently verified remedy, 32 of 40 timely acknowledgement.
                  </p>
                  <DomainDiagnostic value={st.g17?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, domainClue: v } })} />
                  <div className="sub">
                    <b>Q17a (4 marks). Calculate all 5 grievance register indicators.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Closing backlog" value={st.g17?.backlog} placeholder="0" checked={st.g17?.checked} expected={16} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, backlog: v } })} />
                      <NumField label="Closure rate of all available cases (%)" value={st.g17?.closureRate} placeholder="0.00%" checked={st.g17?.checked} expected={60} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, closureRate: v } })} />
                      <NumField label="Verified remedy rate among closed cases (%)" value={st.g17?.verifiedRemedyRate} placeholder="0.00%" checked={st.g17?.checked} expected={75} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, verifiedRemedyRate: v } })} />
                      <NumField label="Verified remedy share of all available cases (%)" value={st.g17?.verifiedRemedyTotalRate} placeholder="0.00%" checked={st.g17?.checked} expected={45} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, verifiedRemedyTotalRate: v } })} />
                      <NumField label="Timely acknowledgement rate (%)" value={st.g17?.ackRate} placeholder="0.00%" checked={st.g17?.checked} expected={80} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g17: { ...st.g17, ackRate: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q17b (3 marks). Choose a community response and apply a fairness/justice concept.</b>
                    <ChipRow
                      options={[
                        'A. Reject condition, consult & verify remedies',
                        'B. Accept donation conditional on endorsement',
                        'C. Treat administrative closure as consent',
                      ]}
                      value={st.g17?.donationChoice || ''}
                      checked={st.g17?.checked}
                      expected="A. Reject condition, consult & verify remedies"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g17: { ...st.g17, donationChoice: v } })}
                    />
                    <textarea rows={2} disabled={readOnly} value={st.g17?.rationale || ''} onChange={(e) => patch({ g17: { ...st.g17, rationale: e.target.value } })} placeholder="Name fairness concept (procedural / distributive / corrective justice) and explain why donations cannot buy consent..." style={{ width: '100%', marginTop: 10 }} />
                  </div>
                  <div className="sub">
                    <b>Q17c (3 marks). Resident–company dialogue &amp; action log (evidence, clarifying question, owner, unresolved dissent).</b>
                    <textarea rows={2} disabled={readOnly} value={st.g17?.dialogueLog || ''} onChange={(e) => patch({ g17: { ...st.g17, dialogueLog: e.target.value } })} placeholder="Document resident evidence, company acknowledgement/clarification, accountable review owner, and dissent..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={17} readOnly={readOnly} onBack={() => goToStage(16)} onCheck={() => checkGame('g17', 'Game 17 Checked!')} onAdvance={() => advance(17)} />
                </div>
              )}

              {/* GAME 18 */}
              {st.stage === 18 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Direct headcount starts at 80, 12 are hired and 8 depart (closing 84). Third-party logistics personnel are outside direct headcount. Employees raise concerns about unpredictable scheduling, inconsistent training, and weak worker voice.
                  </p>
                  <DomainDiagnostic value={st.g18?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, domainClue: v } })} />
                  <div className="sub">
                    <b>Q18a (4 marks). Reconcile closing headcount, calculate average headcount &amp; turnover rate (%), and explain retention limitation.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Closing direct headcount" value={st.g18?.closingCount} placeholder="0" checked={st.g18?.checked} expected={84} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, closingCount: v } })} />
                      <NumField label="Simple average direct headcount" value={st.g18?.avgHeadcount} placeholder="0" checked={st.g18?.checked} expected={82} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, avgHeadcount: v } })} />
                      <NumField label="Quarterly turnover rate (%)" value={st.g18?.turnoverRate} placeholder="0.00%" checked={st.g18?.checked} expected={9.76} tol={0.15} readOnly={readOnly} onChange={(v) => patch({ g18: { ...st.g18, turnoverRate: v } })} />
                      <input type="text" disabled={readOnly} value={st.g18?.retentionLimit || ''} onChange={(e) => patch({ g18: { ...st.g18, retentionLimit: e.target.value } })} placeholder="Why opening-cohort retention cannot be calculated from aggregate figures alone..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q18b (4 marks). Complete the 3-row HR inbox (action, owner, evidence measure) and name a relevant theory.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <input type="text" disabled={readOnly} value={st.g18?.hrSchedule || ''} onChange={(e) => patch({ g18: { ...st.g18, hrSchedule: e.target.value } })} placeholder="Inbox 1 (Scheduling): action, owner, evidence measure..." />
                      <input type="text" disabled={readOnly} value={st.g18?.hrTraining || ''} onChange={(e) => patch({ g18: { ...st.g18, hrTraining: e.target.value } })} placeholder="Inbox 2 (Training): action, owner, evidence measure..." />
                      <input type="text" disabled={readOnly} value={st.g18?.hrVoice || ''} onChange={(e) => patch({ g18: { ...st.g18, hrVoice: e.target.value } })} placeholder="Inbox 3 (Worker voice): action, owner, evidence measure..." />
                      <input type="text" disabled={readOnly} value={st.g18?.theoryName || ''} onChange={(e) => patch({ g18: { ...st.g18, theoryName: e.target.value } })} placeholder="Theory linking fairness/mutual expectations (e.g. Psychological contract / Organisational justice)..." />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q18c (2 marks). Select the defensible worker-voice approach.</b>
                    <ChipRow
                      options={[
                        'A. Prohibit criticism',
                        'B. Count contractors as direct staff',
                        'C. Facilitate protected worker voice & consultation',
                      ]}
                      value={st.g18?.approachChoice || ''}
                      checked={st.g18?.checked}
                      expected="C. Facilitate protected worker voice & consultation"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g18: { ...st.g18, approachChoice: v } })}
                    />
                  </div>
                  <StageNav stage={18} readOnly={readOnly} onBack={() => goToStage(17)} onCheck={() => checkGame('g18', 'Game 18 Checked!')} onAdvance={() => advance(18)} />
                </div>
              )}

              {/* GAME 19 */}
              {st.stage === 19 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Warehouse metrics: 3 recordable incidents over 160,000 hours worked, near-miss reports rising from 12 to 22 after reporting protections, and 72 of 84 direct employees completing safety training. HR proposes continuous off-duty GPS monitoring and unrestricted medical-record access.
                  </p>
                  <DomainDiagnostic value={st.g19?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, domainClue: v } })} />
                  <div className="sub">
                    <b>Q19a (4 marks). Calculate all 4 OHS indicators.</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Recordable incident rate (per 200,000 hours)" value={st.g19?.incidentRate} placeholder="0.00" checked={st.g19?.checked} expected={3.75} tol={0.1} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, incidentRate: v } })} />
                      <NumField label="Near-miss report relative increase (%)" value={st.g19?.nearMissIncrease} placeholder="0.00%" checked={st.g19?.checked} expected={83.33} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, nearMissIncrease: v } })} />
                      <NumField label="Safety training completion rate (%)" value={st.g19?.trainingRate} placeholder="0.00%" checked={st.g19?.checked} expected={85.71} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, trainingRate: v } })} />
                      <NumField label="Direct employees still untrained" value={st.g19?.untrainedCount} placeholder="0" checked={st.g19?.checked} expected={12} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g19: { ...st.g19, untrainedCount: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q19b (3 marks). Order the Hierarchy of Controls and interpret the increase in near-miss reporting.</b>
                    <ChipRow
                      options={[
                        'Elimination/substitution → engineering → administrative → PPE',
                        'PPE → administrative → engineering → elimination/substitution',
                        'Administrative → PPE → engineering → elimination/substitution',
                      ]}
                      value={st.g19?.hierarchyOrder || ''}
                      checked={st.g19?.checked}
                      expected="Elimination/substitution → engineering → administrative → PPE"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g19: { ...st.g19, hierarchyOrder: v } })}
                    />
                    <input type="text" disabled={readOnly} value={st.g19?.nearMissInterp || ''} onChange={(e) => patch({ g19: { ...st.g19, nearMissInterp: e.target.value } })} placeholder="Why higher near-miss reports may reflect improved reporting culture rather than increased hazard..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub">
                    <b>Q19c (3 marks). Select the monitoring action and specify a mandatory stop-work or training requirement.</b>
                    <ChipRow
                      options={[
                        'A. Continuous off-duty GPS & unrestricted medical access',
                        'B. Reject off-duty GPS & unrestricted medical access',
                        'C. No worker consultation',
                      ]}
                      value={st.g19?.monitoringDecision || ''}
                      checked={st.g19?.checked}
                      expected="B. Reject off-duty GPS & unrestricted medical access"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g19: { ...st.g19, monitoringDecision: v } })}
                    />
                    <input type="text" disabled={readOnly} value={st.g19?.mandatoryRule || ''} onChange={(e) => patch({ g19: { ...st.g19, mandatoryRule: e.target.value } })} placeholder="Mandatory stop-work / training requirement (e.g. restrict tasks requiring uncompleted training)..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={19} readOnly={readOnly} onBack={() => goToStage(18)} onCheck={() => checkGame('g19', 'Game 19 Checked!')} onAdvance={() => advance(19)} />
                </div>
              )}

              {/* GAME 20 */}
              {st.stage === 20 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    Of 100 eligible applicants for comparable roles, 12 were hired (3 women of 60 eligible; 9 men of 40 eligible). Complaints allege inconsistent criteria; no finding of discrimination has been established.
                  </p>
                  <DomainDiagnostic value={st.g20?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, domainClue: v } })} />
                  <div className="sub">
                    <b>Q20a (4 marks). Calculate women’s &amp; men’s selection rates (%), percentage-point gap, and lower-to-higher selection ratio (%).</b>
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <NumField label="Women selection rate (%)" value={st.g20?.womenRate} placeholder="0.00%" checked={st.g20?.checked} expected={5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, womenRate: v } })} />
                      <NumField label="Men selection rate (%)" value={st.g20?.menRate} placeholder="0.00%" checked={st.g20?.checked} expected={22.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, menRate: v } })} />
                      <NumField label="Selection gap (percentage points)" value={st.g20?.gapPp} placeholder="0.00" checked={st.g20?.checked} expected={17.5} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, gapPp: v } })} />
                      <NumField label="Lower-to-higher selection ratio (%)" value={st.g20?.selectionRatio} placeholder="0.00%" checked={st.g20?.checked} expected={22.22} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g20: { ...st.g20, selectionRatio: v } })} />
                    </div>
                  </div>
                  <div className="sub">
                    <b>Q20b (3 marks). Select the most defensible interpretation and name the concept of neutral practices with disproportionate impact.</b>
                    <ChipRow
                      options={[
                        'A. Ratio alone proves unlawful intent',
                        'B. Automatically apply unverified foreign threshold',
                        'C. Equal totals prove fairness',
                        'D. Disparity signal requiring job/stage/criterion review',
                      ]}
                      value={st.g20?.interpChoice || ''}
                      checked={st.g20?.checked}
                      expected="D. Disparity signal requiring job/stage/criterion review"
                      readOnly={readOnly}
                      onSelect={(v) => tapChip({ g20: { ...st.g20, interpChoice: v } })}
                    />
                    <input type="text" disabled={readOnly} value={st.g20?.conceptTerm || ''} onChange={(e) => patch({ g20: { ...st.g20, conceptTerm: e.target.value } })} placeholder="Concept (e.g. Indirect discrimination / adverse impact) + evidence needed..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <div className="sub">
                    <b>Q20c (3 marks). Draft two fair recruitment controls and a monitored, lawful barrier-removal/affirmative action proposal with KPI &amp; privacy safeguard.</b>
                    <textarea rows={2} disabled={readOnly} value={st.g20?.actionPlan || ''} onChange={(e) => patch({ g20: { ...st.g20, actionPlan: e.target.value } })} placeholder="2 structured controls (e.g. job-relevant scoring, independent reviewer) + targeted barrier-removal plan & privacy safeguards..." style={{ width: '100%', marginTop: 8 }} />
                  </div>
                  <StageNav stage={20} readOnly={readOnly} onBack={() => goToStage(19)} onCheck={() => checkGame('g20', 'Game 20 Checked!')} onAdvance={() => advance(20)} />
                </div>
              )}

              {/* GAME 21 */}
              {st.stage === 21 && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
                    The Board reconvenes at Q3. Local-packaging permits are pending, the affected batch still has 1,100 units unaccounted for, and outstanding safety, privacy, supplier and recruitment evidence must be reviewed. Retrieve your earlier state records before revealing the Q3 pulse.
                  </p>
                  <DomainDiagnostic value={st.g21?.domainClue} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, domainClue: v } })} />

                  {!st.g21?.q3Revealed && !readOnly ? (
                    <div className="sub">
                      <b>Step 1: Retrieve Prior Records (Q2 Baseline: 57% pooled, 32 pp gap · Programme unallocated: GH₵{Math.max(0, 600000 - evalRes.stewardshipTotal).toLocaleString()} · Reserve: GH₵72,200)</b>
                      <div style={{ marginTop: 10 }}>
                        <button type="button" className="sb-game-btn" onClick={() => patch({ g21: { ...st.g21, q3Revealed: true } })}>
                          📊 Reveal Q3 Confidence Pulse Survey →
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="sub sb-pop-in">
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, marginBottom: 10 }}>
                          <thead><tr><th style={{ textAlign: 'left', padding: 5 }}>Q3 Panel</th><th style={{ textAlign: 'right', padding: 5 }}>Favourable / 50</th></tr></thead>
                          <tbody>
                            <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Workers</td><td style={{ textAlign: 'right', padding: 5 }}>35</td></tr>
                            <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Residents</td><td style={{ textAlign: 'right', padding: 5 }}>30</td></tr>
                            <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Retailers</td><td style={{ textAlign: 'right', padding: 5 }}>38</td></tr>
                            <tr style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: 5 }}>Public-interest participants</td><td style={{ textAlign: 'right', padding: 5 }}>31</td></tr>
                          </tbody>
                        </table>
                        <b>Q21a (3 marks). Calculate Q3 rates, compare against Q2 (57%, 32 pp gap), and reconcile programme &amp; reserve balances.</b>
                        <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                          <NumField label="Workers Q3 (%)" value={st.g21?.empConf} placeholder="0.00%" checked={st.g21?.checked} expected={70} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, empConf: v } })} />
                          <NumField label="Residents Q3 (%)" value={st.g21?.resConf} placeholder="0.00%" checked={st.g21?.checked} expected={60} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, resConf: v } })} />
                          <NumField label="Retailers Q3 (%)" value={st.g21?.retConf} placeholder="0.00%" checked={st.g21?.checked} expected={76} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, retConf: v } })} />
                          <NumField label="Public-interest Q3 (%)" value={st.g21?.pubConf} placeholder="0.00%" checked={st.g21?.checked} expected={62} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, pubConf: v } })} />
                          <NumField label="Q3 pooled confidence (%)" value={st.g21?.q3Pooled} placeholder="0.00%" checked={st.g21?.checked} expected={67} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, q3Pooled: v } })} />
                          <NumField label="Q3 highest–lowest gap (pp)" value={st.g21?.gapChange} placeholder="0" checked={st.g21?.checked} expected={16} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, gapChange: v } })} />
                          <NumField label="Pooled change vs Q2 (pp)" value={st.g21?.pooledDelta} placeholder="+10" checked={st.g21?.checked} expected={10} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, pooledDelta: v } })} />
                          <NumField label="Gap change vs Q2 (pp)" value={st.g21?.gapDelta} placeholder="-16" checked={st.g21?.checked} expected={-16} tol={0.2} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, gapDelta: v } })} />
                          <NumField label="Remaining emergency reserve (GH₵)" value={st.g21?.reserveBalance} placeholder="0" checked={st.g21?.checked} expected={72200} tol={100} readOnly={readOnly} onChange={(v) => patch({ g21: { ...st.g21, reserveBalance: v } })} />
                        </div>
                      </div>
                      <div className="sub sb-pop-in">
                        <b>Q21b (4 marks). Review Approval Dashboard statuses and select the Board route.</b>
                        <div style={{ display: 'grid', gap: 6, margin: '8px 0 10px' }}>
                          {evalRes.gates.map((g) => (
                            <div key={g.id} className="row" style={{ justifyContent: 'space-between', fontSize: 12.5, padding: '6px 10px', borderRadius: 8, background: 'var(--bg-soft, #f8fafc)', border: '1px solid var(--line)' }}>
                              <b>{g.label}</b>
                              <span className={`tag ${g.status === 'Approved' ? 'good' : g.status === 'Not Approved' ? 'bad' : 'gold'}`} style={{ marginRight: 0 }}>{g.status}</span>
                            </div>
                          ))}
                        </div>
                        <ChipRow
                          options={[
                            'A. Full expansion now',
                            'B. Conditional safe unaffected activity & hold unresolved operations',
                            'C. Pause all activity for reassessment',
                            'D. Exit if essential protection cannot be assured',
                          ]}
                          value={st.g21?.boardDecision || ''}
                          checked={st.g21?.checked}
                          expected={[
                            'B. Conditional safe unaffected activity & hold unresolved operations',
                            'C. Pause all activity for reassessment',
                            'D. Exit if essential protection cannot be assured',
                          ]}
                          readOnly={readOnly}
                          onSelect={(v) => tapChip({ g21: { ...st.g21, initialDecision: st.g21?.initialDecision || v, boardDecision: v } })}
                        />
                      </div>
                      <div className="sub sb-pop-in">
                        <b>Q21c (3 marks). Submit Board resolution (100–150 words) retrieving CSP anchor, owners, targets, and record dissent/uncertainty.</b>
                        <textarea rows={3} disabled={readOnly} value={st.g21?.resolutionText || ''} onChange={(e) => patch({ g21: { ...st.g21, resolutionText: e.target.value } })} placeholder="Formal 100–150 word Board resolution using CSP anchor, withheld actions, owners, monitoring targets, and remedy commitment..." style={{ width: '100%', marginTop: 8 }} />
                        <input type="text" disabled={readOnly} value={st.g21?.dissentNote || ''} onChange={(e) => patch({ g21: { ...st.g21, dissentNote: e.target.value } })} placeholder="Record dissent or unresolved uncertainty..." style={{ width: '100%', marginTop: 8 }} />
                      </div>
                    </>
                  )}
                  <StageNav stage={21} readOnly={readOnly} onBack={() => goToStage(20)} onCheck={() => checkGame('g21', 'Game 21 Checked!')} onAdvance={() => advance(21)} advanceLabel="🏆 Finish & View Report →" />
                </div>
              )}
            </div>
          </div>

          <aside className="card sb-topics-sidebar" style={{ marginBottom: 0 }} aria-label="Simulation Topics">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <b style={{ fontSize: 13.5 }}>Topics &amp; Quarters</b>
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
                        {isDone ? '✓' : `${s.max}m`}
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
