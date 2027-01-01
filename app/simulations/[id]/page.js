'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { api, downloadDoc } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Protected, LoadingScreen } from '@/components/Chrome';
import DashboardShell from '@/components/DashboardShell';
import WorkbenchDrawer from '@/components/Workbench';
import Calculator from '@/components/Calculator';
import RecipientPicker from '@/components/RecipientPicker';
import AuditBrief from '@/components/AuditBrief';
import DecisionGamingHub from '@/components/DecisionGamingHub';
import TextToSpeech from '@/components/TextToSpeech';
import { initialGameState } from '@/lib/gameEngine';
import { shuffleWithSeed } from '@/lib/aiSummary';
import { openSolutionsPdf, openGradedTestPdf, openRunPdf } from '@/lib/solutionsPdf';

function Table({ data }) {
  if (!data?.headers) return null;
  return (
    <div className="scroll" style={{ margin: '10px 0' }}>
      <table>
        <thead><tr>{data.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

// Fig. 1 style buyer activity timeline (Month 1..T)
function Timeline({ data }) {
  if (!data?.buyers?.length) return null;
  const T = data.totalMonths || 12;
  return (
    <div className="scroll" style={{ margin: '10px 0' }}>
      <table style={{ minWidth: 560, textAlign: 'center' }}>
        <thead>
          <tr><th style={{ textAlign: 'left' }}>Buyer</th>{[...Array(T)].map((_, i) => <th key={i} style={{ textAlign: 'center', padding: '9px 4px' }}>M{i + 1}</th>)}</tr>
        </thead>
        <tbody>
          {data.buyers.map((b) => {
            const active = new Set(b.activeMonths || []);
            return (
              <tr key={b.id}>
                <td style={{ textAlign: 'left' }}><b>{b.name}</b><br /><small className="muted">n={b.purchases}, t=M{b.lastPurchaseMonth}</small></td>
                {[...Array(T)].map((_, i) => <td key={i} style={{ padding: '9px 4px' }}>{active.has(i + 1) ? '●' : '·'}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function QuestionCard({ q, qi, answers, verified, workings, submitted, unlocked, userSeed = 'guest', onAnswer, onVerify, onOpenWorkbench }) {
  const questionSpeechText = [
    `${q.questionNumber ? `Question ${q.questionNumber}: ` : qi !== undefined ? `Question ${qi + 1}: ` : ''}${q.title || ''}`,
    q.scenario || '',
    ...(q.subQuestions || []).map((s) => `Part ${s.label}. ${s.prompt || ''}`),
  ]
    .filter(Boolean)
    .join('\n\n');

  return (
    <div className="card" key={q.id}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <h3 style={{ margin: 0, flex: '1 1 260px' }}>
          {q.questionNumber ? `Question ${q.questionNumber}: ` : qi !== undefined ? `${qi + 1}. ` : ''}{q.title}
        </h3>
        <TextToSpeech text={questionSpeechText} label="Listen" compact />
      </div>
      {q.scenario && <p style={{ whiteSpace: 'pre-line' }}>{q.scenario}</p>}
      {q.figureTitle && <small className="muted"><b>{q.figureTitle}</b></small>}
      <Table data={q.tableData} />
      <Timeline data={q.timelineData} />
      {(q.subQuestions || []).map((s) => (
        <div className="sub" key={s.id}>
          <b>({s.label}) {s.prompt}</b> <span className="muted">[{s.points || 0} marks]</span>
          {s.type === 'CALCULATION' ? (s.targets || []).map((t) => {
            const k = `${q.id}::${s.id}::${t.id}`;
            const v = verified[k];
            const hasWorking = Array.isArray(workings?.[k]) && workings[k].some((pg) => {
              if (Array.isArray(pg)) return pg.length > 0;
              if (pg && typeof pg === 'object') return (Array.isArray(pg.strokes) && pg.strokes.length > 0) || Boolean(pg.text?.trim());
              return false;
            });
            return (
              <div key={t.id} className={`sub ${v ? (v.isCorrect ? 'correct' : 'wrong') : ''}`}>
                <label style={{ marginTop: 0 }}>
                  {t.label} {t.unit && !String(t.label || '').includes(`(${t.unit})`) && <span className="muted">({t.unit})</span>}
                </label>
                <div className="row">
                  <input
                    className="grow"
                    inputMode="decimal"
                    disabled={submitted}
                    value={answers[k] ?? ''}
                    onChange={(e) => onAnswer(k, e.target.value)}
                    placeholder="Enter final answer…"
                  />
                  <button className="btn" disabled={submitted || !answers[k]} onClick={() => onVerify(q, s, t)}>Verify</button>
                </div>
                <div className="row" style={{ marginTop: 8, justifyContent: 'space-between' }}>
                  <div className="row" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className="btn light"
                      style={{ fontSize: 12, padding: '6px 11px' }}
                      onClick={() => onOpenWorkbench({
                        key: k,
                        questionNumber: q.questionNumber || (qi !== undefined ? qi + 1 : ''),
                        questionTitle: q.title || '',
                        questionPrompt: s.prompt || '',
                        questionScenario: q.scenario || '',
                        figureTitle: q.figureTitle || '',
                        tableData: q.tableData || null,
                        timelineData: q.timelineData || null,
                        label: t.label || s.prompt,
                        unit: t.unit || ''
                      })}
                    >
                      ✎ {submitted ? 'View Working Sheet' : 'Mathematical Working Sheet'}
                    </button>
                    {hasWorking && <span className="tag" style={{ fontSize: 11 }}>Working saved</span>}
                  </div>
                  {v && <span className={v.isCorrect ? 'ok' : 'err'}>{v.isCorrect ? '✓ Correct' : '✗ Not correct — try again'}</span>}
                </div>
                {unlocked && t.expectedValue !== undefined && (
                  <p className="muted" style={{ marginTop: 6 }}>
                    Official answer: <b>{t.expectedValue}{t.unit === '%' ? '%' : t.unit ? ` ${t.unit}` : ''}</b>
                  </p>
                )}
              </div>
            );
          }) : s.type === 'MULTI_SELECT' && Array.isArray(s.options) ? (() => {
            const selKey = `select::${q.id}::${s.id}`;
            const selected = Array.isArray(answers[selKey]) ? answers[selKey] : [];
            const ver = verified[selKey];
            const shuffledOptions = shuffleWithSeed(s.options, `${userSeed}::${q.id}::${s.id}`);
            const toggleOpt = (optId) => {
              if (submitted) return;
              const next = selected.includes(optId)
                ? selected.filter((x) => x !== optId)
                : [...selected, optId];
              onAnswer(selKey, next);
            };
            return (
              <div style={{ marginTop: 8 }}>
                <div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>
                  Select all accurate option(s) from the list below (beware of distractors):
                </div>
                <div className="acpl-tile-grid">
                  {shuffledOptions.map((opt) => {
                    const on = selected.includes(opt.id);
                    const isOfficial = unlocked && Array.isArray(s.correctOptions) && s.correctOptions.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={submitted}
                        onClick={() => toggleOpt(opt.id)}
                        className={`acpl-tile ${on ? 'is-on' : ''}`}
                        style={isOfficial ? { borderColor: '#16a34a' } : undefined}
                        aria-pressed={on}
                      >
                        <span className="acpl-tile-box" aria-hidden="true">{on ? '✓' : ''}</span>
                        <span style={{ flex: 1 }}>
                          {opt.label}
                          {isOfficial && <span className="tag good" style={{ marginLeft: 6, fontSize: 10, padding: '1px 5px' }}>Correct</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="row" style={{ marginTop: 8, justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '6px 14px', fontSize: 12.5 }}
                    disabled={submitted || selected.length === 0}
                    onClick={() => onVerify(q, s, null)}
                  >
                    Verify Selection ({selected.length})
                  </button>
                  {ver && (
                    <span className={ver.isCorrect ? 'ok' : 'err'} style={{ fontSize: 12.5, fontWeight: 700 }}>
                      {ver.isCorrect
                        ? `✓ All ${ver.totalCorrect} correct option(s) identified!`
                        : `✗ ${ver.correctCount}/${ver.totalCorrect} correct · ${ver.wrongCount} distractor(s) selected`}
                    </span>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={submitted}
                  value={answers[`essay::${q.id}::${s.id}`] ?? ''}
                  onChange={(e) => onAnswer(`essay::${q.id}::${s.id}`, e.target.value)}
                  placeholder="Optional justification / explanation…"
                  style={{ marginTop: 8, fontSize: 13 }}
                />
              </div>
            );
          })() : (
            <textarea
              rows={5}
              disabled={submitted}
              value={answers[`essay::${q.id}::${s.id}`] ?? ''}
              onChange={(e) => onAnswer(`essay::${q.id}::${s.id}`, e.target.value)}
              placeholder="Write your response…"
            />
          )}
          {unlocked && s.officialWorking && <p className="muted" style={{ marginTop: 8 }}><b>Working:</b> {s.officialWorking}</p>}
          {unlocked && s.rubricGuide && <p className="muted" style={{ marginTop: 8 }}><b>Guide:</b> {s.rubricGuide}</p>}
        </div>
      ))}
    </div>
  );
}

function Play() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'CREATOR';
  const [activeTab, setActiveTab] = useState('cases');
  const [modKey, setModKey] = useState(null);
  const [sim, setSim] = useState(null);
  const [run, setRun] = useState(null);
  const [history, setHistory] = useState([]);
  const [recipients, setRecipients] = useState({ instructors: [], colleagues: [] });
  const [unlocked, setUnlocked] = useState(false);
  const [err, setErr] = useState('');
  const [answers, setAnswers] = useState({});
  const [verified, setVerified] = useState({});
  const [gameState, setGameState] = useState(null);
  const [memo, setMemo] = useState('');
  const [workings, setWorkings] = useState({});
  const [activeWb, setActiveWb] = useState(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [sid, setSid] = useState({
    studentName: '',
    studentId: '',
    recipientMode: 'creator',
    recipientId: '',
    recipientIds: [],
    recipientEmail: ''
  });
  const [submitErr, setSubmitErr] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [testAnswers, setTestAnswers] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [testErr, setTestErr] = useState('');
  const [testBusy, setTestBusy] = useState(false);
  const [testConfig, setTestConfig] = useState({ durationMins: 30, canRegulateTimer: false, locked: false, latestTestRun: null });
  const [testStarted, setTestStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerInput, setTimerInput] = useState('30');
  const [timerMsg, setTimerMsg] = useState('');
  const [maxGameRounds, setMaxGameRounds] = useState(5);
  const [distractorElements, setDistractorElements] = useState([]);
  const autoSubmittedRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const saveTimer = useRef(null);

  const load = () =>
    api(`/simulations/${id}`).then((d) => {
      setSim(d.simulation);
      setRun(d.run);
      setHistory(d.history || []);
      setUnlocked(d.solutionsUnlocked);
      if (d.maxGameRounds) setMaxGameRounds(d.maxGameRounds);
      if (Array.isArray(d.distractorElements)) setDistractorElements(d.distractorElements);
      if (d.testConfig) {
        setTestConfig(d.testConfig);
        setTimerInput(String(d.testConfig.durationMins || 30));
      }
      setAnswers(d.run?.answers || {});
      setVerified(d.run?.verified || {});
      const st = d.run?.state || {};
      setGameState(st.game || initialGameState());
      setMemo(st.memo || '');
      setWorkings(st.workings || {});
    }).catch((e) => setErr(e.message));

  useEffect(() => {
    load();
    api('/simulations/recipients').then((d) => setRecipients(d)).catch(() => { });
  }, [id]);

  // Active workspace is always open for a fresh attempt (submitted runs move to History)
  const submitted = false;
  const keyOf = (q, s, t) => `${q}::${s}::${t}`;

  const persistProgress = async (nextAnswers, nextState) => {
    if (submitted) return;
    try {
      await api(`/simulations/${id}/progress`, {
        method: 'PUT',
        body: { answers: nextAnswers, state: nextState }
      });
    } catch { }
  };

  const setAnswer = (k, v) => {
    setAnswers((p) => ({ ...p, [k]: v }));
    setVerified((p) => { const n = { ...p }; delete n[k]; return n; });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persistProgress({ [k]: v }, { game: gameState, memo, workings }), 800);
  };

  const handleWorkingChange = (k, nextPages) => {
    setWorkings((prev) => {
      const nextWorkings = { ...prev, [k]: nextPages };
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => persistProgress(answers, { game: gameState, memo, workings: nextWorkings }), 800);
      return nextWorkings;
    });
  };

  const handleGameChange = (nextGame) => {
    setGameState(nextGame);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persistProgress(answers, { game: nextGame, memo, workings }), 600);
  };

  const handleMemoChange = (nextMemo) => {
    setMemo(nextMemo);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persistProgress(answers, { game: gameState, memo: nextMemo, workings }), 800);
  };

  const handleSaveNow = async () => {
    setSaving(true); setSaveMsg('');
    await persistProgress(answers, { game: gameState, memo, workings });
    setSaving(false); setSaveMsg('Saved ✓');
    setTimeout(() => setSaveMsg(''), 2000);
  };

  const verify = async (q, s, t) => {
    if (!t && s.type === 'MULTI_SELECT') {
      const selKey = `select::${q.id}::${s.id}`;
      const selected = Array.isArray(answers[selKey]) ? answers[selKey] : [];
      const d = await api(`/simulations/${id}/verify`, {
        method: 'POST',
        body: { questionId: q.id, subId: s.id, selected },
      });
      setVerified((v) => ({ ...v, [selKey]: d }));
      return;
    }
    const k = keyOf(q.id, s.id, t.id);
    const d = await api(`/simulations/${id}/verify`, { method: 'POST', body: { questionId: q.id, subId: s.id, targetId: t.id, value: answers[k] } });
    setVerified((p) => ({ ...p, [k]: { isCorrect: d.isCorrect } }));
  };

  const clearLocalWorkingSheets = () => {
    if (typeof window === 'undefined') return;
    const prefix = `sgh_wb_${id}_`;
    Object.keys(window.localStorage).forEach((k) => {
      if (k.startsWith(prefix)) window.localStorage.removeItem(k);
    });
  };

  const submit = async () => {
    setSubmitErr('');
    try {
      clearTimeout(saveTimer.current);
      await persistProgress(answers, { game: gameState, memo, workings });

      const payload = {
        studentName: sid.studentName,
        studentId: sid.studentId
      };
      if (sid.recipientMode === 'instructor' || sid.recipientMode === 'colleague') {
        if (Array.isArray(sid.recipientIds) && sid.recipientIds.length > 0) {
          payload.recipientIds = sid.recipientIds;
          payload.recipientId = sid.recipientIds[0];
        } else if (sid.recipientId) {
          payload.recipientId = sid.recipientId;
        }
        if (sid.recipientMode === 'colleague' && sid.recipientEmail.trim()) {
          payload.recipientEmail = sid.recipientEmail.trim();
        }
      }

      const res = await api(`/simulations/${id}/submit`, { method: 'POST', body: payload });
      const submittedRun = res.run;
      const sentNames = Array.isArray(res.recipientNames) && res.recipientNames.length > 0
        ? res.recipientNames.join(', ')
        : submittedRun?.recipientName || sim?.creator?.name || 'Lecturer';

      // Clear active simulation workspace so the student can practise again immediately
      clearLocalWorkingSheets();
      setAnswers({});
      setVerified({});
      setWorkings({});
      setMemo('');
      setGameState(initialGameState());
      setActiveWb(null);
      setShowSubmit(false);
      setSubmitSuccess(
        `Attempt #${submittedRun?.attemptNumber || history.length + 1} submitted to ${sentNames}. Your workspace has been cleared for a fresh attempt.`
      );
      setActiveTab('history');
      load();
    } catch (e) {
      setSubmitErr(e.message);
    }
  };

  const c = sim?.content || {};
  const modules = c.modules || [];
  const hasAuditLab = false; // Temporarily hidden (was: Boolean(c.auditLab?.questions?.length))
  const hasGradedTest = Boolean(c.gradedTest?.questions?.length);
  const hasFullSuite = modules.length > 0 || hasAuditLab || hasGradedTest;
  const activeMod = modules.find((m) => m.key === modKey) || modules[0];
  const shownQuestions = modules.length ? (c.questions || []).filter((q) => q.topicKey === activeMod?.key) : (c.questions || []);

  const testQuestions = c.gradedTest?.questions || [];
  const testTargets = testQuestions.flatMap((q) =>
    (q.subQuestions || []).filter((s) => s.type === 'CALCULATION').flatMap((s) => (s.targets || []).map((t) => `${q.id}::${s.id}::${t.id}`))
  );
  const testAnsweredCount = testTargets.filter((k) => String(testAnswers[k] ?? '').trim() !== '').length;

  const handleTestSubmit = async ({ forceSubmit = false, autoReason = null } = {}) => {
    if (testBusy) return;
    setTestErr('');
    if (!forceSubmit && testAnsweredCount === 0) {
      setTestErr('Please answer at least 1 question before submitting.');
      return;
    }
    autoSubmittedRef.current = true;
    setTestBusy(true);
    try {
      const recipientPayload =
        sid.recipientMode === 'instructor' || sid.recipientMode === 'colleague'
          ? {
              ...(Array.isArray(sid.recipientIds) && sid.recipientIds.length > 0
                ? { recipientIds: sid.recipientIds, recipientId: sid.recipientIds[0] }
                : sid.recipientId
                ? { recipientId: sid.recipientId }
                : {}),
              ...(sid.recipientMode === 'colleague' && sid.recipientEmail.trim()
                ? { recipientEmail: sid.recipientEmail.trim() }
                : {}),
            }
          : {};
      const d = await api(`/simulations/${id}/test-submit`, {
        method: 'POST',
        body: {
          answers: testAnswers,
          workings,
          studentName: sid.studentName || undefined,
          studentId: sid.studentId || undefined,
          ...recipientPayload,
          forceSubmit,
          autoReason
        }
      });
      setTestResult(d.result);
      setTestStarted(false);
      load();
    } catch (e) {
      setTestErr(e.message);
      autoSubmittedRef.current = false;
    }
    setTestBusy(false);
  };

  const handleStartTimedTest = () => {
    setTestErr('');
    setTestResult(null);
    setTestAnswers({});
    autoSubmittedRef.current = false;
    setSecondsLeft((testConfig.durationMins || 30) * 60);
    setTestStarted(true);
  };

  const handleSaveTimer = async () => {
    setTimerMsg('');
    try {
      const d = await api(`/simulations/${id}/test-timer`, {
        method: 'PUT',
        body: { durationMins: Number(timerInput) || 30 }
      });
      setTestConfig((prev) => ({ ...prev, durationMins: d.testDurationMins }));
      setTimerMsg('Timer updated ✓');
      setTimeout(() => setTimerMsg(''), 2000);
    } catch (e) {
      setTimerMsg(e.message);
    }
  };

  // Countdown tick while Graded Test is active
  useEffect(() => {
    if (!testStarted || testResult) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        handleTestSubmit({ forceSubmit: true, autoReason: 'TIME_UP' });
      }
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [testStarted, testResult, secondsLeft]);

  // Anti-leave enforcement: switching browser tabs/windows auto-submits and locks the test
  useEffect(() => {
    if (!testStarted || testResult) return;
    const onVisChange = () => {
      if (document.hidden && !autoSubmittedRef.current) {
        handleTestSubmit({ forceSubmit: true, autoReason: 'LEFT_EXAM' });
      }
    };
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [testStarted, testResult, testAnswers, workings]);

  if (err || !sim) {
    return (
      <DashboardShell
        title={err ? 'Could not open simulation' : 'Opening simulation…'}
        subtitle="Baobab Simulations"
        nav={[{ href: '/simulations', label: 'Back to Simulations', icon: 'M19 12H5M12 19l-7-7 7-7' }]}
        breadcrumbs={[{ label: 'Simulations', href: '/simulations' }, { label: err ? 'Error' : 'Loading…' }]}
      >
        {err ? (
          <div className="card"><p className="err">{err}</p></div>
        ) : (
          <LoadingScreen label="Loading simulation" />
        )}
      </DashboardShell>
    );
  }

  const switchTab = (nextTab) => {
    if (testStarted && !testResult && activeTab === 'test' && nextTab !== 'test') {
      if (!window.confirm('Leaving the Graded Test will automatically submit and lock your test. Continue?')) {
        return;
      }
      handleTestSubmit({ forceSubmit: true, autoReason: 'LEFT_EXAM' });
    }
    setActiveTab(nextTab);
  };

  const formatClock = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Compute overall accuracy across cases (and audit lab when enabled)
  const allCalcTargets = [...(c.questions || []), ...(hasAuditLab ? (c.auditLab?.questions || []) : [])].flatMap((q) =>
    (q.subQuestions || []).filter((s) => s.type === 'CALCULATION').flatMap((s) => (s.targets || []).map((t) => `${q.id}::${s.id}::${t.id}`))
  );
  const auditTargets = (c.auditLab?.questions || []).flatMap((q) =>
    (q.subQuestions || []).filter((s) => s.type === 'CALCULATION').flatMap((s) => (s.targets || []).map((t) => `${q.id}::${s.id}::${t.id}`))
  );
  const totalCorrect = allCalcTargets.filter((k) => verified[k]?.isCorrect).length;
  const auditCorrect = auditTargets.filter((k) => verified[k]?.isCorrect).length;

  const rounds = gameState?.roundsHistory || [];
  const latestRound = rounds[rounds.length - 1] || {};
  const cumulativeProfit = rounds.reduce((acc, r) => acc + (Number(r.netProfit) || 0), 0);
  const wordCount = memo.trim() ? memo.trim().split(/\s+/).length : 0;
  const accuracyPct = allCalcTargets.length ? Math.round((totalCorrect / allCalcTargets.length) * 100) : 0;
  const workingsCount = Object.values(workings || {}).filter(
    (pgs) => Array.isArray(pgs) && pgs.some((pg) => (Array.isArray(pg) ? pg.length > 0 : (pg?.strokes?.length > 0 || Boolean(pg?.text?.trim()))))
  ).length;

  const sideNavItems = [
    { href: '/simulations', label: 'Back to Simulations', icon: 'M19 12H5M12 19l-7-7 7-7' },
    { label: 'Cases & Questions', active: activeTab === 'cases', onClick: () => setActiveTab('cases'), icon: 'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z' },
    ...(hasAuditLab
      ? [{ label: 'Audit Lab', active: activeTab === 'audit', onClick: () => setActiveTab('audit'), icon: 'M9 17v-6m4 6V7m4 10v-4' }]
      : []),
    ...(hasGradedTest
      ? [{ label: `Graded Test (${testTargets.length})`, active: activeTab === 'test', onClick: () => setActiveTab('test'), icon: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' }]
      : []),
    { label: 'Decision Game', active: activeTab === 'game', onClick: () => setActiveTab('game'), icon: 'M12 2l3 7h7l-5.5 4.5L18.5 21 12 17l-6.5 4 2-7.5L2 9h7l3-7z' },
    { label: 'Executive Memo & Submit', active: activeTab === 'memo', onClick: () => setActiveTab('memo'), icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' },
    { label: `History (${history.length})`, active: activeTab === 'history', onClick: () => setActiveTab('history'), icon: 'M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z' }
  ];

  return (
    <DashboardShell
      title={sim.title}
      subtitle={`${sim.subject.name}${submitted ? ` · ${run.status === 'GRADED' ? `Graded ${run.score}/100` : 'Submitted'}` : ''}${run?.studentId ? ` · ID: ${run.studentId}` : ''}`}
      sideNavItems={sideNavItems}
      headerActions={
        <>
          {isStaff && unlocked && (
            <button
              type="button"
              className="btn light"
              title="Download Solutions & Report PDF (Lecturer/Admin only)"
              onClick={() => {
                const hasActiveWork = Object.keys(answers || {}).length > 0 || Object.keys(workings || {}).length > 0;
                const src = !hasActiveWork && history.length > 0 ? history[0] : null;
                openSolutionsPdf({
                  sim,
                  run: src || run,
                  answers: src ? (src.answers || {}) : answers,
                  verified: src ? (src.verified || {}) : verified,
                  workings: src ? (src.state?.workings || {}) : workings,
                  gameState: src ? (src.state?.game || initialGameState()) : gameState,
                  memo: src ? (src.state?.memo || '') : memo
                });
              }}
            >
              📄 Solutions PDF
            </button>
          )}
          {!submitted && (
            <>
              <button type="button" className="btn light" disabled={saving} onClick={handleSaveNow}>
                {saving ? 'Saving…' : saveMsg || 'Save Progress'}
              </button>
              <button type="button" className="btn" onClick={() => setShowSubmit(true)}>
                Submit Simulation
              </button>
            </>
          )}
        </>
      }
      kpis={[
        {
          label: 'Verified Answers',
          sub: hasAuditLab ? 'Cases + Audit Lab' : 'Case Questions',
          value: `${totalCorrect}/${allCalcTargets.length}`,
          badge: `${accuracyPct}%`,
          foot: `${allCalcTargets.length - totalCorrect} remaining`,
          color: '#2563eb',
          bg: '#eff6ff',
          icon: '✓'
        },
        ...(hasAuditLab
          ? [{
              label: 'Audit Lab',
              sub: '19-metric benchmark',
              value: `${auditCorrect}/${auditTargets.length}`,
              badge: 'Active',
              foot: 'Independent working',
              color: '#06b6d4',
              bg: '#ecfeff',
              icon: '📊'
            }]
          : []),
        {
          label: 'Decision Net Profit',
          sub: `Round ${gameState?.currentRound || 1}`,
          value: `GH₵${cumulativeProfit.toLocaleString()}`,
          badge: `${latestRound.marketShare ?? '—'}% MS`,
          badgeTone: 'muted',
          foot: `${wordCount} memo words`,
          color: '#94a3b8',
          bg: '#f1f5f9',
          icon: '💼'
        }
      ]}
      ring={{
        label: 'Accuracy',
        percent: accuracyPct,
        displayValue: `${accuracyPct}%`,
        sub: `${totalCorrect}/${allCalcTargets.length}`,
        color: '#10b981'
      }}
      rightStats={[
        { value: totalCorrect, label: 'Verified', tone: 'blue' },
        { value: Math.max(0, allCalcTargets.length - totalCorrect), label: 'Pending', tone: 'amber' },
        { value: workingsCount, label: 'Working Sheets', tone: 'gray' }
      ]}
    >
      {/* Intro & Attached Documents */}
      {(sim.description || c.intro || sim.documents.length > 0 || run?.feedback) && (
        <div className="card" style={{ marginBottom: 0 }}>
          {(sim.description || c.intro) && (
            <div style={{ marginBottom: 12 }}>
              <TextToSpeech
                text={[sim.title, sim.description, c.intro].filter(Boolean).join('\n\n')}
                label="Listen to Case Study"
              />
            </div>
          )}
          {sim.description && <p className="muted" style={{ marginTop: 0 }}>{sim.description}</p>}
          {c.intro && (
            <div style={{ marginBottom: sim.documents.length ? 10 : 0 }}>
              {c.intro.split(/\n\s*\n/).map((para, idx, arr) => (
                <p
                  key={idx}
                  style={{
                    marginTop: idx === 0 ? 0 : 10,
                    marginBottom: idx === arr.length - 1 ? 0 : 10,
                    lineHeight: 1.65,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {para.trim()}
                </p>
              ))}
            </div>
          )}
          {sim.documents.length > 0 && (
            <div className="row">{sim.documents.map((d) => <button key={d.id} className="btn light" onClick={() => downloadDoc(d)}>📄 {d.filename}</button>)}</div>
          )}
          {run?.feedback && <p style={{ marginBottom: 0 }}><b>Feedback:</b> {run.feedback}</p>}
        </div>
      )}

      {/* Submission Confirmation Banner */}
      {submitSuccess && (
        <div className="card" style={{ marginBottom: 0, borderColor: '#86efac', background: '#f0fdf4' }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="ok" style={{ fontSize: 13 }}>✓ {submitSuccess}</span>
            <button type="button" className="btn light" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setSubmitSuccess('')}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Primary Lab Tabs */}
      {hasFullSuite && (
        <div className="row lab-tabs">
          <button className={`btn ${activeTab === 'cases' ? '' : 'light'}`} onClick={() => switchTab('cases')}>
            1. Cases &amp; Questions ({(c.questions || []).length})
          </button>
          {hasAuditLab && (
            <button className={`btn ${activeTab === 'audit' ? '' : 'light'}`} onClick={() => switchTab('audit')}>
              2. Audit Lab ({auditCorrect}/{auditTargets.length})
            </button>
          )}
          {hasGradedTest && (
            <button className={`btn ${activeTab === 'test' ? '' : 'light'}`} onClick={() => switchTab('test')}>
              Graded Test ({testResult ? testResult.scoreText : `${testAnsweredCount}/${testTargets.length}`})
            </button>
          )}
          <button className={`btn ${activeTab === 'game' ? '' : 'light'}`} onClick={() => switchTab('game')}>
            3. Decision Game (Q{gameState?.currentRound || 1})
          </button>
          <button className={`btn ${activeTab === 'memo' ? '' : 'light'}`} onClick={() => switchTab('memo')}>
            4. Memo &amp; Submit
          </button>
          <button className={`btn ${activeTab === 'history' ? '' : 'light'}`} onClick={() => switchTab('history')}>
            5. Submission History ({history.length})
          </button>
        </div>
      )}

      {/* TAB 1: CASES & CURRICULUM MODULES */}
      {activeTab === 'cases' && (
        <>
          {modules.length > 0 && (
            <div className="card">
              <h3>Table of contents</h3>
              {(c.categories || [{ id: 'all', number: '', title: 'Modules', modules: modules.map((m) => m.key) }]).map((cat) => (
                <div key={cat.id} style={{ marginBottom: 10 }}>
                  <small className="muted"><b>{cat.number && `Category ${cat.number} · `}{cat.title}</b></small>
                  <div className="row toc-chips" style={{ marginTop: 8 }}>
                    {modules.filter((m) => cat.modules.includes(m.key)).map((m) => (
                      <button key={m.key} className={`btn ${activeMod?.key === m.key ? '' : 'light'}`} onClick={() => setModKey(m.key)}>
                        {m.number}. {m.shortTitle}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeMod && modules.length > 0 && (
            <div className="card">
              <span className="tag gold">Module {activeMod.number}</span><span className="tag">{activeMod.badge}</span>
              <h3 style={{ marginTop: 8 }}>{activeMod.title}</h3>
              <p>{activeMod.summary}</p>
              {(activeMod.formulas || []).map((f, i) => (
                <div className="sub" key={i}>
                  <b>{f.name}</b>
                  <div className="formula-box">{f.expression}</div>
                  <small className="muted">{f.legend}</small>
                </div>
              ))}
              {activeMod.methodologicalNote && <p className="muted" style={{ marginTop: 10 }}><i>{activeMod.methodologicalNote}</i></p>}
            </div>
          )}
          {modules.length > 0 && shownQuestions.length === 0 && <p className="muted">No questions in this module yet.</p>}

          {shownQuestions.map((q, qi) => (
            <QuestionCard
              key={q.id}
              q={q}
              qi={qi}
              answers={answers}
              verified={verified}
              workings={workings}
              submitted={submitted}
              unlocked={unlocked}
              userSeed={user?.id || 'guest'}
              onAnswer={setAnswer}
              onVerify={verify}
              onOpenWorkbench={setActiveWb}
            />
          ))}
        </>
      )}

      {/* TAB 2: 19-METRIC MARKETING AUDIT LAB */}
      {activeTab === 'audit' && hasAuditLab && (
        <>
          <AuditBrief brief={c.auditLab.brief} />
          {(c.auditLab.questions || []).map((q, qi) => (
            <QuestionCard
              key={q.id}
              q={q}
              qi={qi}
              answers={answers}
              verified={verified}
              workings={workings}
              submitted={submitted}
              unlocked={unlocked}
              userSeed={user?.id || 'guest'}
              onAnswer={setAnswer}
              onVerify={verify}
              onOpenWorkbench={setActiveWb}
            />
          ))}
        </>
      )}

      {/* GRADED TEST TAB (Timed, Admin/Delegated Regulated, Anti-Leave Auto-Submit & Lock) */}
      {activeTab === 'test' && hasGradedTest && (
        <>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className="tag gold">Timed Exam · {testConfig.durationMins} mins · Auto-Locks on Exit</span>
                <h3 style={{ marginTop: 8 }}>{c.gradedTest.title || 'Graded Assessment Test'}</h3>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  {c.gradedTest.instructions || 'Answer every question below and submit all at once for automatic marking.'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                {testStarted && !testResult ? (
                  <>
                    <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Time Left</div>
                    <div style={{ fontSize: 22, fontWeight: 800, fontFamily: 'monospace', color: secondsLeft <= 120 ? 'var(--bad)' : '#0f172a' }}>
                      {formatClock(secondsLeft)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>Duration</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{testConfig.durationMins} mins</div>
                  </>
                )}
              </div>
            </div>

            {testConfig.canRegulateTimer && !testStarted && (
              <div className="row" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0', gap: 8 }}>
                <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Regulate Timer (mins):</span>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={timerInput}
                  onChange={(e) => setTimerInput(e.target.value)}
                  style={{ width: 90, padding: '6px 10px', fontSize: 13 }}
                />
                <button type="button" className="btn light" style={{ padding: '6px 12px', fontSize: 12 }} onClick={handleSaveTimer}>
                  Save Timer
                </button>
                {timerMsg && <small className="ok">{timerMsg}</small>}
              </div>
            )}
          </div>

          {testResult ? (
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <span className={`tag ${testResult.percentage >= 50 ? 'good' : 'bad'}`}>Test Marked &amp; Locked</span>
                  <h2 style={{ margin: '8px 0 4px' }}>
                    Your Score: {testResult.correct} / {testResult.total} ({testResult.percentage}%)
                  </h2>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                    {testResult.autoReason === 'TIME_UP'
                      ? 'Auto-submitted because time expired. '
                      : testResult.autoReason === 'LEFT_EXAM'
                        ? 'Auto-submitted because you left the exam tab/page. '
                        : ''}
                    Saved to your Submission History. Ask your Admin or Lecturer to unlock a retake.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn light"
                  onClick={() => openGradedTestPdf({
                    sim,
                    run: history[0] || run,
                    testResult,
                    answers: testAnswers,
                    workings
                  })}
                >
                  📄 Download Test PDF
                </button>
              </div>

              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Q#</th>
                      <th>Question</th>
                      <th>Your Answer</th>
                      <th>Official Answer</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testResult.breakdown.map((b) => (
                      <tr key={b.key}>
                        <td><b>Q{b.questionNumber}</b></td>
                        <td>{b.questionTitle}<br /><small className="muted">{b.label}</small></td>
                        <td><b>{b.submittedValue}</b>{b.unit ? ` ${b.unit}` : ''}</td>
                        <td><b>{b.expectedValue}</b>{b.unit ? ` ${b.unit}` : ''}</td>
                        <td>
                          <span className={`tag ${b.isCorrect ? 'good' : 'bad'}`}>
                            {b.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : testConfig.locked ? (
            <div className="card" style={{ marginBottom: 0 }}>
              <span className="tag bad">Test Locked</span>
              <h3 style={{ marginTop: 8 }}>You have already submitted this Graded Test</h3>
              {testConfig.latestTestRun && (
                <p style={{ margin: '6px 0' }}>
                  Latest Score: <b>{testConfig.latestTestRun.testResult?.scoreText || `${testConfig.latestTestRun.score}%`}</b> — {testConfig.latestTestRun.feedback}
                </p>
              )}
              <p className="muted" style={{ fontSize: 13 }}>
                Once submitted or exited, the Graded Test stays locked until your Admin or Lecturer grants permission for a retake.
              </p>
              <div className="row" style={{ gap: 8, marginTop: 10 }}>
                {testConfig.latestTestRun?.id && (
                  <button
                    type="button"
                    className="btn light"
                    onClick={() => openRunPdf(() => api(`/simulations/runs/${testConfig.latestTestRun.id}`))}
                  >
                    📄 Download Test PDF
                  </button>
                )}
                {testConfig.canRegulateTimer && testConfig.latestTestRun?.id && (
                  <button
                    type="button"
                    className="btn light"
                    onClick={async () => {
                      await api(`/simulations/runs/${testConfig.latestTestRun.id}/allow-retake`, { method: 'PUT' });
                      load();
                    }}
                  >
                    Unlock / Allow Retake
                  </button>
                )}
              </div>
            </div>
          ) : !testStarted ? (
            <div className="card" style={{ marginBottom: 0 }}>
              <h3>Ready to begin your timed test?</h3>
              <ul className="ed-list" style={{ marginBottom: 18 }}>
                <li>Total questions: <b>{testTargets.length}</b> (auto-marked out of {testTargets.length}).</li>
                <li>Time allowed: <b>{testConfig.durationMins} minutes</b>.</li>
                <li><b>Do not switch tabs, minimize, or leave this page</b> — leaving will automatically submit and lock your test.</li>
                <li>Once submitted, you cannot retake unless your Admin or Lecturer unlocks it.</li>
              </ul>
              <button type="button" className="btn" onClick={handleStartTimedTest}>
                Start Timed Test ({testConfig.durationMins} mins) →
              </button>
            </div>
          ) : (
            <>
              {testQuestions.map((q, qi) => (
                <div className="card" key={q.id} style={{ marginBottom: 0 }}>
                  <h3>Question {q.questionNumber || qi + 1}: {q.title}</h3>
                  {q.scenario && <p style={{ whiteSpace: 'pre-line' }}>{q.scenario}</p>}
                  <Table data={q.tableData} />
                  {(q.subQuestions || []).map((s) => (
                    <div className="sub" key={s.id}>
                      <b>({s.label}) {s.prompt}</b>
                      {(s.targets || []).map((t) => {
                        const k = `${q.id}::${s.id}::${t.id}`;
                        const val = testAnswers[k] ?? '';
                        const hasWorking = Array.isArray(workings?.[k]) && workings[k].some((pg) =>
                          Array.isArray(pg) ? pg.length > 0 : (pg?.strokes?.length > 0 || Boolean(pg?.text?.trim()))
                        );
                        return (
                          <div key={t.id} style={{ marginTop: 10 }}>
                            <label style={{ marginTop: 0 }}>
                              {t.label} {t.unit && !String(t.label || '').includes(`(${t.unit})`) && <span className="muted">({t.unit})</span>}
                            </label>
                            <div className="row">
                              <input
                                className="grow"
                                inputMode="decimal"
                                value={val}
                                onChange={(e) => {
                                  setTestAnswers((prev) => ({ ...prev, [k]: e.target.value }));
                                  if (testErr) setTestErr('');
                                }}
                                placeholder="Enter your answer…"
                              />
                              <button
                                type="button"
                                className="btn light"
                                style={{ fontSize: 12, padding: '8px 12px' }}
                                onClick={() => setActiveWb({
                                  key: k,
                                  isTest: true,
                                  questionNumber: q.questionNumber || qi + 1,
                                  questionTitle: q.title || '',
                                  questionPrompt: s.prompt || '',
                                  questionScenario: q.scenario || '',
                                  tableData: q.tableData || null,
                                  label: t.label || s.prompt,
                                  unit: t.unit || ''
                                })}
                              >
                                ✎ Working Sheet{hasWorking ? ' ✓' : ''}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}

              <div className="card" style={{ marginBottom: 0 }}>
                <div className="row" style={{ gap: 12, marginBottom: 12 }}>
                  <div className="grow">
                    <label style={{ marginTop: 0 }}>Full Name (optional)</label>
                    <input value={sid.studentName} onChange={(e) => setSid({ ...sid, studentName: e.target.value })} placeholder="Your full name" />
                  </div>
                  <div className="grow">
                    <label style={{ marginTop: 0 }}>Index Number / Student ID</label>
                    <input value={sid.studentId} onChange={(e) => setSid({ ...sid, studentId: e.target.value })} placeholder="e.g. 10928374" />
                  </div>
                </div>

                <RecipientPicker
                  simCreatorName={sim.creator?.name || 'Lecturer'}
                  recipients={recipients}
                  onRecipientsUpdate={setRecipients}
                  sid={sid}
                  setSid={setSid}
                />

                {testErr && <p className="err">{testErr}</p>}
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: 13 }}>
                    Answered <b>{testAnsweredCount} of {testTargets.length}</b> · Time left: <b>{formatClock(secondsLeft)}</b>
                  </span>
                  <button
                    type="button"
                    className="btn"
                    disabled={testBusy}
                    onClick={() => handleTestSubmit()}
                  >
                    {testBusy ? 'Marking Test…' : `Submit Test & Grade (${testAnsweredCount}/${testTargets.length})`}
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* TAB 3: MULTI-ROUND DECISION GAME */}
      {activeTab === 'game' && (
        <DecisionGamingHub
          simulationId={sim.id}
          value={gameState}
          onChange={handleGameChange}
          readOnly={submitted}
          maxRounds={maxGameRounds}
          distractorElements={distractorElements}
          workings={workings}
          onOpenWorkbench={(wb) => setActiveWb(wb)}
          onOpenCalculator={() => setShowCalculator((v) => !v)}
          simTitle={sim.title}
          studentName={sid.studentName}
          studentId={sid.studentId}
          simTier={sim.content?.tier || ''}
          customDecisionGame={sim.content?.decisionGame || null}
        />
      )}

      {/* TAB 4: EXECUTIVE MEMO & SUBMISSION */}
      {activeTab === 'memo' && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h3>Executive Strategy Memo to the Board</h3>
              <p className="muted">Synthesize your calculation findings and managerial decision choices into a structured board recommendation.</p>
            </div>
            <span className="tag gold">Final Report</span>
          </div>

          <div className="grid" style={{ margin: '14px 0', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">Problem Accuracy</small>
              <div style={{ fontWeight: 800, fontSize: 18 }}>
                {totalCorrect}/{allCalcTargets.length} ({allCalcTargets.length ? Math.round((totalCorrect / allCalcTargets.length) * 100) : 0}%)
              </div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">Final Market Share</small>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{latestRound.marketShare ?? '—'}%</div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">Final Customer Base</small>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{Number(latestRound.activeCustomers || 0).toLocaleString()}</div>
            </div>
            <div className="sub" style={{ marginTop: 0 }}>
              <small className="muted">Cumulative Net Profit</small>
              <div style={{ fontWeight: 800, fontSize: 18 }}>GH₵{cumulativeProfit.toLocaleString()}</div>
            </div>
          </div>

          <label>Executive Strategic Defense (300–500 words)</label>
          <textarea
            rows={9}
            disabled={submitted}
            value={memo}
            onChange={(e) => handleMemoChange(e.target.value)}
            placeholder={'Memo to the Board of Directors:\n\n1. Diagnosis & Baseline Calculations...\n2. Strategic Capital Allocation...\n3. Impact on CLV & Share of Wallet...\n4. Recommendations for Next Fiscal Year...'}
          />
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
            <small className="muted">Word count: <b>{wordCount}</b> words</small>
            {!submitted && (
              <button type="button" className="btn" onClick={() => setShowSubmit(true)}>
                Submit Final Simulation
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: SUBMISSION HISTORY */}
      {activeTab === 'history' && (
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0 }}>Your Submission History</h3>
              <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
                Every submitted attempt is preserved here. Your active simulation area is cleared after each submission so you can practise again anytime.
              </p>
            </div>
            <button type="button" className="btn" onClick={() => setActiveTab('cases')}>
              Start New Attempt →
            </button>
          </div>

          {history.length === 0 ? (
            <p className="muted">You haven&apos;t submitted an attempt for this simulation yet.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Attempt</th>
                    <th>Submitted</th>
                    <th>Submitted To</th>
                    <th>Student ID</th>
                    <th>Auto-Score</th>
                    <th>Grade</th>
                    <th>PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td><b>#{h.attemptNumber || 1}</b></td>
                      <td>{h.submittedAt ? new Date(h.submittedAt).toLocaleString() : '—'}</td>
                      <td>
                        <b>{h.recipientName || sim.creator?.name || 'Lecturer'}</b>
                      </td>
                      <td>{h.studentId || '—'}</td>
                      <td>{h.state?.testResult?.scoreText || `${h.autoCorrect}/${h.autoTotal}`}</td>
                      <td>
                        <span className={`tag ${h.status === 'GRADED' ? 'good' : 'gold'}`}>
                          {h.status === 'GRADED' ? `${h.score}/100` : 'Submitted'}
                        </span>
                        {h.feedback && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{h.feedback}</div>}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn light"
                          style={{ padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                          onClick={() => openRunPdf(() => api(`/simulations/runs/${h.id}`))}
                        >
                          📄 Download PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!submitted && activeTab !== 'memo' && activeTab !== 'history' && activeTab !== 'test' && (
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
          <button className="btn" onClick={() => setShowSubmit(true)}>Submit simulation</button>
        </div>
      )}

      {/* Left-Docked Digital Mathematical Examination Sheet */}
      {activeWb && (
        <WorkbenchDrawer
          questionNumber={activeWb.questionNumber}
          questionTitle={activeWb.questionTitle}
          questionPrompt={activeWb.questionPrompt}
          questionScenario={activeWb.questionScenario}
          figureTitle={activeWb.figureTitle}
          tableData={activeWb.tableData}
          timelineData={activeWb.timelineData}
          label={activeWb.label}
          unit={activeWb.unit}
          initialAnswer={
            activeWb.initialAnswer !== undefined
              ? activeWb.initialAnswer
              : activeWb.isTest
              ? (testAnswers[activeWb.key] ?? '')
              : (answers[activeWb.key] ?? '')
          }
          initialPages={workings[activeWb.key]}
          readOnly={submitted}
          storageKey={`sgh_wb_${id}_${activeWb.key}`}
          onSaveWorking={(pages) => handleWorkingChange(activeWb.key, pages)}
          onApply={(val) =>
            activeWb.onApply
              ? activeWb.onApply(val)
              : activeWb.isTest
              ? setTestAnswers((prev) => ({ ...prev, [activeWb.key]: val }))
              : setAnswer(activeWb.key, val)
          }
          onClose={() => setActiveWb(null)}
          onOpenCalculator={() => setShowCalculator((v) => !v)}
        />
      )}

      {/* Floating Calculator toggle & panel */}
      <button
        type="button"
        className="btn"
        onClick={() => setShowCalculator((v) => !v)}
        title="Open or close Calculator"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 1200,
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
          padding: '10px 16px',
          borderRadius: 999,
        }}
      >
        🧮 {showCalculator ? 'Hide Calculator' : 'Calculator'}
      </button>
      <Calculator open={showCalculator} onClose={() => setShowCalculator(false)} />

      {/* Student ID & Recipient Submission Modal */}
      {showSubmit && (
        <div className="modal-bg" onClick={() => setShowSubmit(false)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3>Submit Simulation</h3>
            <p className="muted" style={{ fontSize: 13 }}>
              Your submission will be saved to your history and sent to your chosen recipient. Your workspace will then clear so you can practise again.
            </p>
            <label>Full name</label>
            <input value={sid.studentName} onChange={(e) => setSid({ ...sid, studentName: e.target.value })} placeholder="Your full name" />
            <label>Index Number / Student ID</label>
            <input autoFocus value={sid.studentId} onChange={(e) => setSid({ ...sid, studentId: e.target.value })} placeholder="e.g. 10928374" />

            <RecipientPicker
              simCreatorName={sim.creator?.name || 'Lecturer'}
              recipients={recipients}
              onRecipientsUpdate={setRecipients}
              sid={sid}
              setSid={setSid}
            />

            {submitErr && <p className="err">{submitErr}</p>}
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn" onClick={submit}>Confirm &amp; submit</button>
              <button className="btn light" onClick={() => setShowSubmit(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
export default function Page() { return <Protected><Play /></Protected>; }
