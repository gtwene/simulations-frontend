'use client';

import { useMemo, useState } from 'react';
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

function RecallBlock({ id, state, onUpdate, readOnly }) {
  const cfg = RECALL_CHALLENGES[id];
  const rec = state || { input: '', hintsUsed: 0, submitted: false, score: 0 };
  const [shake, setShake] = useState(false);

  const checkAnswer = (overrideText) => {
    const raw = (overrideText !== undefined ? overrideText : rec.input || '').trim().toLowerCase();
    if (!raw) {
      setShake(true);
      setTimeout(() => setShake(false), 380);
      return;
    }
    const isOk = cfg.accepted.some((acc) => raw === acc || raw.includes(acc));
    const pts = isOk ? Math.max(4, 10 - 2 * (rec.hintsUsed || 0)) : 0;
    if (!isOk) {
      setShake(true);
      setTimeout(() => setShake(false), 380);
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
    onUpdate({ ...rec, hintsUsed: (rec.hintsUsed || 0) + 1 });
  };

  const availablePts = Math.max(4, 10 - 2 * (rec.hintsUsed || 0));

  return (
    <div className={`sub sb-pop-in ${shake ? 'sb-shake' : ''}`} style={{ borderColor: rec.submitted ? (rec.isCorrect ? '#10b981' : '#f59e0b') : undefined }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span className="tag" style={{ marginRight: 0 }}>Active Recall</span>
        <span className="tag gold" style={{ marginRight: 0 }}>
          {rec.submitted && rec.isCorrect ? `Earned ${rec.score}/10 pts` : `Potential: ${availablePts}/10 pts`}
        </span>
      </div>
      <p style={{ margin: '0 0 10px', fontWeight: 600 }}>{cfg.prompt}</p>

      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          disabled={readOnly}
          value={rec.input || ''}
          onChange={(e) => onUpdate({ ...rec, input: e.target.value, submitted: false })}
          placeholder="Type the framework name from memory first..."
          style={{ flex: 1, minWidth: 220 }}
        />
        {!readOnly && (
          <>
            <button type="button" className="btn" onClick={() => checkAnswer()}>
              Verify Recall
            </button>
            {rec.hintsUsed < 3 && (
              <button type="button" className="btn light" onClick={revealHint}>
                Hint {rec.hintsUsed + 1}/3 (−2 pts)
              </button>
            )}
          </>
        )}
      </div>

      {rec.hintsUsed > 0 && (
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {cfg.hints.slice(0, rec.hintsUsed).map((h, i) => (
            <div key={i} className="sb-pop-in" style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.22)', fontSize: 13 }}>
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
        <div className="sb-pop-in" style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: rec.isCorrect ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)', fontSize: 13 }}>
          {rec.isCorrect ? `✅ ${cfg.feedbackCorrect}` : `⚠️ ${cfg.feedbackWrong}`}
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
}) {
  const st = useMemo(() => ({ ...initialSheffieldState(), ...(value || {}) }), [value]);
  const [stageKeyAnim, setStageKeyAnim] = useState(0);

  const patch = (updater) => {
    if (readOnly || !onChange) return;
    const next = typeof updater === 'function' ? updater(st) : { ...st, ...updater };
    onChange(next);
  };

  const goToStage = (n) => {
    setStageKeyAnim((k) => k + 1);
    patch({ stage: n, showDashboard: false });
  };

  const completeAndNext = (stageNum) => {
    const completed = Array.from(new Set([...(st.completedStages || []), stageNum]));
    setStageKeyAnim((k) => k + 1);
    if (stageNum >= 9) {
      patch({ completedStages: completed, showDashboard: true });
    } else {
      patch({ completedStages: completed, stage: stageNum + 1, showDashboard: false });
    }
  };

  const evalRes = useMemo(() => evaluateSheffieldGame(st), [st]);
  const activeStageMeta = SHEFFIELD_STAGES.find((s) => s.id === st.stage) || SHEFFIELD_STAGES[0];
  const progressPct = Math.round(((st.completedStages?.length || 0) / 9) * 100);

  const shock = calcCurrencyShock(st.g9?.fxIncreasePct ?? 15, st.g9?.sellingPrice ?? 15);
  const budget = st.g7?.budget || G7_DEFAULT_BUDGET;
  const budgetTotal = Object.values(budget).reduce((acc, v) => acc + Number(v || 0), 0);

  return (
    <div>
      {/* Mission Header & Live Scoreboard */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <span className="tag">Baobab Decision Game · Expert Tier</span>
            <h2 style={{ margin: '6px 0 4px' }}>Sheffield Brew Co. Ltd — Ghana Market Entry</h2>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Role: <b>International Marketing Director</b>
              {studentName ? ` · ${studentName}` : ''}
              {studentId ? ` (${studentId})` : ''} · Attempt #{st.attempts || 1}
            </p>
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <div style={{ textAlign: 'right', padding: '6px 12px', borderRadius: 12, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)' }}>
              <small className="muted" style={{ display: 'block', fontSize: 11 }}>LIVE SCORE</small>
              <strong style={{ fontSize: 20, color: '#7c3aed' }}>{evalRes.totalScore} / 100</strong>
            </div>
            <button type="button" className="btn light" onClick={() => patch({ showDashboard: !st.showDashboard })}>
              {st.showDashboard ? '← Back to Game' : '📊 Performance Report'}
            </button>
            {!readOnly && (
              <button
                type="button"
                className="btn light"
                onClick={() => {
                  if (window.confirm('Start a new attempt? Your attempt counter will increment so you can measure improvement.')) {
                    const fresh = initialSheffieldState();
                    fresh.attempts = (st.attempts || 1) + 1;
                    onChange(fresh);
                  }
                }}
              >
                ↻ New Attempt
              </button>
            )}
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div style={{ marginTop: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span className="muted">Mission Progress: {st.completedStages?.length || 0} of 9 Decision Games Completed</span>
            <b>{progressPct}%</b>
          </div>
          <div className="sb-progress-track">
            <div className="sb-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* 9-Node Interactive Mission Map */}
        <div className="sb-mission-map" style={{ marginTop: 10 }}>
          {SHEFFIELD_STAGES.map((s) => {
            const isActive = !st.showDashboard && st.stage === s.id;
            const isDone = (st.completedStages || []).includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className={`sb-node ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                onClick={() => goToStage(s.id)}
              >
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                  <span className="muted">{s.weight}%</span>
                  <span>{isDone ? '✅' : isActive ? '⚡' : '○'}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{s.short}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* PERFORMANCE DASHBOARD VIEW */}
      {st.showDashboard ? (
        <div key="dash" className="card sb-stage-enter">
          <span className="tag good">Baobab Student Performance Report</span>
          <h3 style={{ margin: '6px 0 4px' }}>Sheffield Brew Decision Game — Strategic Evaluation</h3>
          <p className="muted" style={{ margin: '0 0 16px', fontSize: 13 }}>
            Dual reporting across the 3 Baobab Theoretical Levels and the 9 Sequential Decision Games.
          </p>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', marginBottom: 16 }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">OVERALL SCORE</small>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#7c3aed' }}>{evalRes.totalScore}%</div>
              <small className="muted">{st.completedStages?.length || 0}/9 Games Completed</small>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 1 — ANCHOR (15%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level1Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level1Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 2 — DOMAINS (30%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level2Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level2Pct}%` }} /></div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">LEVEL 3 — DIAGNOSTICS (55%)</small>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{evalRes.level3Pct}%</div>
              <div className="sb-progress-track" style={{ marginTop: 6 }}><div className="sb-progress-fill" style={{ width: `${evalRes.level3Pct}%` }} /></div>
            </div>
          </div>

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
                    {chk.ok === true ? 'Coherent' : chk.ok === false ? 'Inconsistency' : 'Pending'}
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
            <span className="muted" style={{ fontSize: 12 }}>Weight: {activeStageMeta.weight}%</span>
          </div>
          <h3 style={{ margin: '0 0 12px' }}>{activeStageMeta.title}</h3>

          {/* ==================== STAGE 1: ANCHOR FRAMEWORK ==================== */}
          {st.stage === 1 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Boardroom Briefing:</b> Sheffield Brew’s Board requires a comprehensive strategic marketing plan before approving investment in Ghana — starting with environmental assessment, establishing outcomes, determining strategy, and setting implementation &amp; control mechanisms.
              </div>

              <RecallBlock
                id="g1_anchor"
                state={st.recalls?.g1_anchor}
                readOnly={readOnly}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g1_anchor: r } })}
              />

              {/* Q1b: Decompose & Order */}
              <div className="sub">
                <b>Q1b. Framework Decomposition &amp; Chronological Sequence</b>
                <p className="muted" style={{ margin: '4px 0 10px', fontSize: 13 }}>
                  Click the <b>6 true constituent stages</b> in chronological order (beware of the 4 non-stage distractors).
                </p>
                <div className="row" style={{ gap: 8, marginBottom: 10 }}>
                  {G1_ELEMENTS.map((el) => {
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
                          patch({ g1: { ...st.g1, selectedOrder: next, checked: false } });
                        }}
                      >
                        {picked ? `${idx + 1}. ` : ''}{el.label}
                      </button>
                    );
                  })}
                </div>
                {st.g1?.checked && (
                  <small style={{ color: '#10b981', fontWeight: 600 }}>
                    Correct sequence: 1. Situation analysis → 2. Objectives → 3. Strategy → 4. Tactics → 5. Action → 6. Control.
                  </small>
                )}
              </div>

              {/* Q1c: Managerial Questions */}
              <div className="sub">
                <b>Q1c. Match Managerial Questions to Framework Stages</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G1_QUESTIONS.map((item) => (
                    <div key={item.q} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13.5, flex: 1 }}>{item.q}</span>
                      <select
                        disabled={readOnly}
                        value={st.g1?.matches?.[item.q] || ''}
                        onChange={(e) => patch({ g1: { ...st.g1, matches: { ...(st.g1?.matches || {}), [item.q]: e.target.value } } })}
                        style={{ minWidth: 190 }}
                      >
                        <option value="">Select stage…</option>
                        {G1_ELEMENTS.filter((x) => x.isReal).map((x) => (
                          <option key={x.id} value={x.label}>{x.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
                {!readOnly && (
                  <button type="button" className="btn light" onClick={() => patch({ g1: { ...st.g1, checked: true } })}>
                    Check Game 1
                  </button>
                )}
                <button type="button" className="btn" onClick={() => completeAndNext(1)}>
                  Save &amp; Advance to Game 2 →
                </button>
              </div>
            </div>
          )}

          {/* ==================== STAGE 2: MACRO ENVIRONMENT ==================== */}
          {st.stage === 2 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Business Scenario:</b> Management wants to understand broader national conditions in Ghana beyond its direct control before committing capital.
              </div>

              <div className="sub">
                <b>Q2a. Identify the Analytical Domain</b>
                <select
                  disabled={readOnly}
                  value={st.g2?.domain || ''}
                  onChange={(e) => patch({ g2: { ...st.g2, domain: e.target.value } })}
                  style={{ marginTop: 8, width: '100%' }}
                >
                  <option value="">Select analytical domain…</option>
                  <option value="Macro-environmental analysis">Macro-environmental analysis</option>
                  <option value="Micro-environmental analysis">Micro-environmental analysis</option>
                  <option value="Product portfolio analysis">Product portfolio analysis</option>
                  <option value="Internal organisational analysis">Internal organisational analysis</option>
                  <option value="Industry structure analysis">Industry structure analysis</option>
                </select>
              </div>

              <RecallBlock
                id="g2_framework"
                state={st.recalls?.g2_framework}
                readOnly={readOnly}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g2_framework: r } })}
              />

              <div className="sub">
                <b>Q2d. Classify Ghana Case Indicators</b>
                <p className="muted" style={{ margin: '4px 0 10px', fontSize: 13 }}>
                  Assign each Ghana market indicator to its macro-environmental dimension.
                </p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {G2_INDICATORS.map((ind) => {
                    const val = st.g2?.classifications?.[ind.id] || '';
                    const isOk = st.g2?.checked && ind.expected.includes(val);
                    return (
                      <div key={ind.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 13, flex: 1 }}>
                          {st.g2?.checked && (isOk ? '✅ ' : '❌ ')}{ind.text}
                        </span>
                        <select
                          disabled={readOnly}
                          value={val}
                          onChange={(e) => patch({ g2: { ...st.g2, classifications: { ...(st.g2?.classifications || {}), [ind.id]: e.target.value } } })}
                          style={{ minWidth: 165 }}
                        >
                          <option value="">Select category…</option>
                          {['Political', 'Economic', 'Social', 'Technological', 'Environmental', 'Legal'].map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q2f. Identify the Information Gap in the Case</b>
                <p className="muted" style={{ margin: '4px 0 8px', fontSize: 13 }}>
                  Which macro-environmental dimension is NOT sufficiently addressed in the case and requires further research (water, energy, packaging waste, recycling)?
                </p>
                <select
                  disabled={readOnly}
                  value={st.g2?.missingGap || ''}
                  onChange={(e) => patch({ g2: { ...st.g2, missingGap: e.target.value } })}
                  style={{ width: '100%' }}
                >
                  <option value="">Select missing dimension…</option>
                  {['Political', 'Economic', 'Social', 'Technological', 'Environmental', 'Legal'].map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(1)}>← Game 1</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g2: { ...st.g2, checked: true } })}>Check Game 2</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(2)}>Save &amp; Advance to Game 3 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 3: INDUSTRY STRUCTURE ==================== */}
          {st.stage === 3 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock
                id="g3_framework"
                state={st.recalls?.g3_framework}
                readOnly={readOnly}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g3_framework: r } })}
              />

              <div className="sub">
                <b>Q3c. Select the 5 Constituent Forces (from 9 mixed concepts)</b>
                <div className="row" style={{ gap: 8, marginTop: 8 }}>
                  {G3_FORCES_BANK.map((f) => {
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
                          patch({ g3: { ...st.g3, selectedForces: next } });
                        }}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q3d. Classify Ghanaian Beer Industry Indicators</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G3_INDICATORS.map((ind) => (
                    <div key={ind.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, flex: 1 }}>
                        {st.g3?.checked && (st.g3?.classifications?.[ind.id] === ind.expected ? '✅ ' : '❌ ')}{ind.text}
                      </span>
                      <select
                        disabled={readOnly}
                        value={st.g3?.classifications?.[ind.id] || ''}
                        onChange={(e) => patch({ g3: { ...st.g3, classifications: { ...(st.g3?.classifications || {}), [ind.id]: e.target.value } } })}
                        style={{ minWidth: 210 }}
                      >
                        <option value="">Select force…</option>
                        {G3_FORCES_BANK.filter((x) => x.isReal).map((x) => (
                          <option key={x.id} value={x.label}>{x.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q3e. Rate Competitive Intensity (1 = Very Low → 5 = Very High)</b>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {G3_BENCHMARKS.map((b) => {
                    const val = st.g3?.ratings?.[b.key] ?? 3;
                    return (
                      <div key={b.key}>
                        <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                          <span>{b.label}</span>
                          <b>{val} / 5 {st.g3?.checked && <span className="muted">(Benchmark: {b.note})</span>}</b>
                        </div>
                        <input
                          type="range"
                          min={1}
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
                <b>Q3f. Board Recommendation</b>
                <select
                  disabled={readOnly}
                  value={st.g3?.boardDecision || ''}
                  onChange={(e) => patch({ g3: { ...st.g3, boardDecision: e.target.value } })}
                  style={{ marginTop: 8, width: '100%' }}
                >
                  <option value="">Select Board conclusion…</option>
                  <option value="A">A. Ghana is an attractive market with minimal competitive risk.</option>
                  <option value="B">B. Ghana is unattractive and should be permanently excluded.</option>
                  <option value="C">C. Ghana offers opportunities but requires a differentiated entry strategy, phased investment &amp; strong local partners.</option>
                  <option value="D">D. Political stability eliminates competitive risks.</option>
                </select>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(2)}>← Game 2</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g3: { ...st.g3, checked: true } })}>Check Game 3</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(3)}>Save &amp; Advance to Game 4 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 4: CAPABILITY & SWOT/TOWS ==================== */}
          {st.stage === 4 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Q4a. Select Relevant Capability &amp; Synthesis Frameworks (Multi-Select)</b>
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
                          patch({ g4: { ...st.g4, frameworks: on ? cur.filter((x) => x !== fw) : [...cur, fw] } });
                        }}
                      >
                        {fw}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q4b. Strategic Synthesis — Classify SWOT Cards</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G4_SWOT_CARDS.map((card) => (
                    <div key={card.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, flex: 1 }}>
                        {st.g4?.checked && (st.g4?.swot?.[card.id] === card.expected ? '✅ ' : '❌ ')}{card.text}
                      </span>
                      <select
                        disabled={readOnly}
                        value={st.g4?.swot?.[card.id] || ''}
                        onChange={(e) => patch({ g4: { ...st.g4, swot: { ...(st.g4?.swot || {}), [card.id]: e.target.value } } })}
                        style={{ minWidth: 160 }}
                      >
                        <option value="">Select quadrant…</option>
                        {['Strengths', 'Weaknesses', 'Opportunities', 'Threats'].map((q) => <option key={q} value={q}>{q}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q4d. TOWS Matrix — Convert Analysis into Strategic Options</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G4_TOWS_OPTIONS.map((opt) => (
                    <div key={opt.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <b style={{ fontSize: 13, minWidth: 195 }}>{opt.pair}</b>
                      <select
                        disabled={readOnly}
                        value={st.g4?.tows?.[opt.id] || ''}
                        onChange={(e) => patch({ g4: { ...st.g4, tows: { ...(st.g4?.tows || {}), [opt.id]: e.target.value } } })}
                        style={{ flex: 1 }}
                      >
                        <option value="">Select matching TOWS strategy…</option>
                        {G4_TOWS_OPTIONS.map((o) => <option key={o.id} value={o.expected}>{o.expected}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(3)}>← Game 3</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g4: { ...st.g4, checked: true } })}>Check Game 4</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(4)}>Save &amp; Advance to Game 5 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 5: GROWTH, BCG & SMART ==================== */}
          {st.stage === 5 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <RecallBlock
                id="g5_ansoff"
                state={st.recalls?.g5_ansoff}
                readOnly={readOnly}
                onUpdate={(r) => patch({ recalls: { ...st.recalls, g5_ansoff: r } })}
              />

              <div className="sub">
                <b>Q5c. Which Ansoff growth direction describes entering Ghana with existing UK brands?</b>
                <select
                  disabled={readOnly}
                  value={st.g5?.growthDirection || ''}
                  onChange={(e) => patch({ g5: { ...st.g5, growthDirection: e.target.value } })}
                  style={{ marginTop: 8, width: '100%' }}
                >
                  <option value="">Select growth direction…</option>
                  <option value="Market penetration">Market penetration</option>
                  <option value="Market development">Market development</option>
                  <option value="Product development">Product development</option>
                  <option value="Diversification">Diversification</option>
                </select>
              </div>

              {/* BCG Interactive Bubble Visual */}
              <div className="sub">
                <b>Q5d. UK Product Portfolio Assessment (Growth &gt; 8% = High · Relative Share ≥ 1.0 = High)</b>
                <div className="sb-bcg-grid" style={{ marginTop: 10, marginBottom: 12 }}>
                  <div className="sb-bcg-cell">
                    <small className="muted" style={{ fontWeight: 700 }}>STAR (High Growth · High Share)</small>
                  </div>
                  <div className="sb-bcg-cell">
                    <small className="muted" style={{ fontWeight: 700 }}>QUESTION MARK (High Growth · Low Share)</small>
                  </div>
                  <div className="sb-bcg-cell">
                    <small className="muted" style={{ fontWeight: 700 }}>CASH COW (Low Growth · High Share)</small>
                  </div>
                  <div className="sb-bcg-cell">
                    <small className="muted" style={{ fontWeight: 700 }}>DOG (Low Growth · Low Share)</small>
                  </div>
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

                <div style={{ display: 'grid', gap: 8 }}>
                  {G5_BCG_BRANDS.map((b) => (
                    <div key={b.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13 }}>
                        <b style={{ color: b.color }}>●</b> {b.name} (£{b.sales}m · {b.growth}% growth · {b.share}x share)
                      </span>
                      <select
                        disabled={readOnly}
                        value={st.g5?.bcg?.[b.id] || ''}
                        onChange={(e) => patch({ g5: { ...st.g5, bcg: { ...(st.g5?.bcg || {}), [b.id]: e.target.value } } })}
                        style={{ minWidth: 165 }}
                      >
                        <option value="">Classify brand…</option>
                        {['Star', 'Cash cow', 'Question mark', 'Dog'].map((q) => <option key={q} value={q}>{q}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q5e–Q5f. Setting Measurable Marketing Objectives</b>
                <div className="row" style={{ gap: 10, marginTop: 8, marginBottom: 8 }}>
                  <select
                    disabled={readOnly}
                    value={st.g5?.smartFramework || ''}
                    onChange={(e) => patch({ g5: { ...st.g5, smartFramework: e.target.value } })}
                    style={{ flex: 1 }}
                  >
                    <option value="">Select objective-setting framework…</option>
                    <option value="SMART">SMART (Specific, Measurable, Achievable, Relevant, Time-bound)</option>
                    <option value="PESTEL">PESTEL</option>
                    <option value="BCG">BCG Matrix</option>
                  </select>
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
                          patch({ g5: { ...st.g5, smartPicked: on ? cur.filter((x) => x !== obj) : [...cur, obj] } });
                        }}
                      >
                        {on ? '✓ ' : ''}{obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(4)}>← Game 4</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g5: { ...st.g5, checked: true } })}>Check Game 5</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(5)}>Save &amp; Advance to Game 6 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 6: STRATEGY DETERMINATION ==================== */}
          {st.stage === 6 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>6A. Select International Market Entry Mode</b>
                <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', marginTop: 10 }}>
                  {G6_ENTRY_MODES.map((m) => {
                    const on = st.g6?.entryMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() => patch({ g6: { ...st.g6, entryMode: m.id } })}
                        className="sub"
                        style={{
                          marginTop: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderColor: on ? '#7c3aed' : undefined,
                          background: on ? 'rgba(124,58,237,0.1)' : undefined,
                        }}
                      >
                        <b style={{ display: 'block', marginBottom: 4 }}>{m.label}</b>
                        <small className="muted">Capital: {m.capital} · Control: {m.control} · Speed: {m.speed}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>6B. Competitive Strategy (Porter’s Generic Strategies)</b>
                <select
                  disabled={readOnly}
                  value={st.g6?.compStrategy || ''}
                  onChange={(e) => patch({ g6: { ...st.g6, compStrategy: e.target.value } })}
                  style={{ marginTop: 8, width: '100%' }}
                >
                  <option value="">Select competitive strategy…</option>
                  <option value="Cost leadership">Cost leadership (Compete via lowest cost)</option>
                  <option value="Differentiation">Differentiation (Distinctive craft value across market)</option>
                  <option value="Cost focus">Cost focus (Low cost in narrow niche)</option>
                  <option value="Differentiation focus">Differentiation focus (Distinctive value in narrow urban/premium niche)</option>
                </select>
              </div>

              <div className="sub">
                <b>6C. Customer Strategy (STP) — Classify Segmentation Variables</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G6_SEGMENT_VARS.map((s) => (
                    <div key={s.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, flex: 1 }}>{s.text}</span>
                      <select
                        disabled={readOnly}
                        value={st.g6?.segments?.[s.id] || ''}
                        onChange={(e) => patch({ g6: { ...st.g6, segments: { ...(st.g6?.segments || {}), [s.id]: e.target.value } } })}
                        style={{ minWidth: 180 }}
                      >
                        <option value="">Select category…</option>
                        {['Geographic', 'Demographic', 'Psychographic', 'Behavioural', 'Firmographic (B2B)', 'B2B behavioural'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <label className="row" style={{ gap: 8, marginTop: 12, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={Boolean(st.g6?.underageExcluded)}
                    onChange={(e) => patch({ g6: { ...st.g6, underageExcluded: e.target.checked } })}
                  />
                  <span><b>Responsible Alcohol Marketing Compliance:</b> Explicitly exclude underage consumers (&lt;18) and non-compliant segments.</span>
                </label>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(5)}>← Game 5</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g6: { ...st.g6, checked: true } })}>Check Game 6</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(6)}>Save &amp; Advance to Game 7 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 7: MARKETING MIX & GH₵5M BUDGET ==================== */}
          {st.stage === 7 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Q7b. Classify Tactical Marketing Mix Decisions (4Ps)</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G7_4PS_DECISIONS.map((d) => (
                    <div key={d.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, flex: 1 }}>{d.text}</span>
                      <select
                        disabled={readOnly}
                        value={st.g7?.decisions?.[d.id] || ''}
                        onChange={(e) => patch({ g7: { ...st.g7, decisions: { ...(st.g7?.decisions || {}), [d.id]: e.target.value } } })}
                        style={{ minWidth: 150 }}
                      >
                        <option value="">Select 4P…</option>
                        {['Product', 'Price', 'Place', 'Promotion'].map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sub">
                <b>Q7d. Relationship Marketing Shift (4Ps → Customer-Oriented 4Cs)</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G7_4CS_PAIRS.map((pair) => (
                    <div key={pair.p} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <b style={{ minWidth: 110 }}>{pair.p} →</b>
                      <select
                        disabled={readOnly}
                        value={st.g7?.fourCs?.[pair.p] || ''}
                        onChange={(e) => patch({ g7: { ...st.g7, fourCs: { ...(st.g7?.fourCs || {}), [pair.p]: e.target.value } } })}
                        style={{ flex: 1 }}
                      >
                        <option value="">Select 4C equivalent…</option>
                        {G7_4CS_PAIRS.map((x) => <option key={x.p} value={x.expected}>{x.expected}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* GH₵5M Budget Allocator */}
              <div className="sub">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <b>Q7e. GH₵5,000,000 Marketing Budget Allocator (5% increments)</b>
                  {!readOnly && (
                    <button type="button" className="btn light" onClick={() => patch({ g7: { ...st.g7, budget: { ...G7_DEFAULT_BUDGET } } })}>
                      Reset to Illustrative (25/10/35/20/10)
                    </button>
                  )}
                </div>

                <div className="sb-stacked-bar" style={{ marginBottom: 12 }}>
                  <div className="sb-stacked-seg" style={{ width: `${budget.product}%`, background: '#7c3aed' }} title={`Product: ${budget.product}%`} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.pricing}%`, background: '#2563eb' }} title={`Pricing: ${budget.pricing}%`} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.distribution}%`, background: '#10b981' }} title={`Distribution: ${budget.distribution}%`} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.comms}%`, background: '#f59e0b' }} title={`Comms: ${budget.comms}%`} />
                  <div className="sb-stacked-seg" style={{ width: `${budget.reserve}%`, background: '#64748b' }} title={`Reserve: ${budget.reserve}%`} />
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
                <button type="button" className="btn light" onClick={() => goToStage(6)}>← Game 6</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g7: { ...st.g7, checked: true } })}>Check Game 7</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(7)}>Save &amp; Advance to Game 8 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 8: IMPLEMENTATION & RACI ==================== */}
          {st.stage === 8 && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="sub" style={{ marginTop: 0 }}>
                <b>Q8b. 12-Month Implementation Programme (Gantt Visual)</b>
                <p className="muted" style={{ margin: '4px 0 10px', fontSize: 13 }}>
                  Commercial pilot launch (Months 7–8) is conditional on FDA/GSA/GRA regulatory clearance (Months 2–5).
                </p>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: 6 }}>Activity</th>
                        {Array.from({ length: 12 }, (_, i) => <th key={i} style={{ padding: 4, textAlign: 'center' }}>M{i + 1}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {G8_GANTT_ACTIVITIES.map((act) => (
                        <tr key={act.id}>
                          <td style={{ padding: '6px 8px', fontWeight: 600 }}>{act.name}</td>
                          {Array.from({ length: 12 }, (_, i) => (
                            <td key={i} style={{ padding: 2 }}>
                              <div className={`sb-gantt-cell ${act.months.includes(i + 1) ? 'is-on' : ''}`} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="sub">
                <b>Q8c. Assign Organisational Responsibilities (RACI)</b>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {G8_RACI.map((r) => (
                    <div key={r.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, flex: 1 }}>{r.activity}</span>
                      <select
                        disabled={readOnly}
                        value={st.g8?.raci?.[r.id] || ''}
                        onChange={(e) => patch({ g8: { ...st.g8, raci: { ...(st.g8?.raci || {}), [r.id]: e.target.value } } })}
                        style={{ minWidth: 220 }}
                      >
                        <option value="">Select owner…</option>
                        {G8_RACI.map((x) => <option key={x.id} value={x.expected}>{x.expected}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(7)}>← Game 7</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && <button type="button" className="btn light" onClick={() => patch({ g8: { ...st.g8, checked: true } })}>Check Game 8</button>}
                  <button type="button" className="btn" onClick={() => completeAndNext(8)}>Save &amp; Advance to Game 9 →</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 9: CURRENCY SHOCK & ANALYTICS ==================== */}
          {st.stage === 9 && (
            <div style={{ display: 'grid', gap: 14 }}>
              {/* Dynamic Currency Shock Simulator */}
              <div className="sub sb-shock-card" style={{ marginTop: 0 }}>
                <span className="tag gold">⚡ Dynamic Market Event — Currency Shock</span>
                <h4 style={{ margin: '6px 0 4px' }}>Ghanaian Cedi Depreciation Simulator (Per-Unit Economics)</h4>
                <p className="muted" style={{ margin: '0 0 12px', fontSize: 13 }}>
                  Baseline: Local cost GH₵6.00 + FX cost GH₵4.00 = GH₵10.00 landed cost; Net selling price GH₵15.00 → GH₵5.00 contribution. Adjust the FX shock and selling price to evaluate your response.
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

                <select
                  disabled={readOnly}
                  value={st.g9?.shockDecision || ''}
                  onChange={(e) => patch({ g9: { ...st.g9, shockDecision: e.target.value } })}
                  style={{ width: '100%' }}
                >
                  <option value="">Select strategic response to currency shock…</option>
                  <option value="Selective price adjustment + local contract brewing">Selective price adjustment + accelerate local contract brewing / sorghum sourcing</option>
                  <option value="Absorb full loss indefinitely">Maintain price indefinitely and absorb full FX loss</option>
                  <option value="Exit Ghana immediately">Exit Ghana immediately without renegotiating supply</option>
                </select>
              </div>

              {/* Q9b Marketing Analytics Challenge */}
              <div className="sub">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <b>Q9b. Marketing Analytics Challenge (Q1 → Q2 Performance Dataset)</b>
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
                          placeholder={q.unit === 'GH₵' ? 'e.g. 1200.00' : 'e.g. 2.27'}
                          onChange={(e) => patch({ g9: { ...st.g9, analytics: { ...(st.g9?.analytics || {}), [q.id]: e.target.value }, analyticsChecked: false } })}
                          style={{ width: 150, textAlign: 'right' }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sub">
                <b>Q9e. Organisational Learning</b>
                <p className="muted" style={{ margin: '4px 0 8px', fontSize: 13 }}>
                  Reconsidering the selected market entry mode because original assumptions about distribution access were incorrect represents which type of learning?
                </p>
                <select
                  disabled={readOnly}
                  value={st.g9?.learningType || ''}
                  onChange={(e) => patch({ g9: { ...st.g9, learningType: e.target.value } })}
                  style={{ width: '100%' }}
                >
                  <option value="">Select learning concept…</option>
                  <option value="Single-loop learning">Single-loop learning (Operational correction within existing strategy)</option>
                  <option value="Double-loop learning">Double-loop learning (Questioning underlying strategic assumptions)</option>
                </select>
              </div>

              <div className="row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn light" onClick={() => goToStage(8)}>← Game 8</button>
                <div className="row" style={{ gap: 8 }}>
                  {!readOnly && (
                    <button type="button" className="btn light" onClick={() => patch({ g9: { ...st.g9, analyticsChecked: true, checked: true } })}>
                      Verify Analytics
                    </button>
                  )}
                  <button type="button" className="btn" onClick={() => completeAndNext(9)}>
                    Finish &amp; View Baobab Report →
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
