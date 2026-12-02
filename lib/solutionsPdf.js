// Generates a clean print-ready Solutions & Executive Report PDF window
// Shows student's actual solved answers, handwritten/typed working sheets, Graded Test score, and official solutions.

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const renderWorkingSvg = (pages) => {
  if (!Array.isArray(pages) || pages.length === 0) return '';
  const nonEmpty = pages.filter((pg) => {
    if (Array.isArray(pg)) return pg.length > 0;
    if (pg && typeof pg === 'object') {
      return (Array.isArray(pg.strokes) && pg.strokes.length > 0) || Boolean(pg.text?.trim());
    }
    return false;
  });
  if (nonEmpty.length === 0) return '';

  return nonEmpty
    .map((pg, pIdx) => {
      const strokes = Array.isArray(pg) ? pg : pg.strokes || [];
      const legacyText = !Array.isArray(pg) && pg.text ? pg.text : '';
      const els = [];

      for (const s of strokes) {
        if (!s || s.tool === 'eraser') continue;
        if (s.tool === 'line') {
          els.push(
            `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${esc(s.color || '#111827')}" stroke-width="${s.width || 2.2}" stroke-linecap="round" />`
          );
        } else if (s.tool === 'glyph') {
          const anchor = s.align === 'left' ? 'start' : 'middle';
          els.push(
            `<text x="${s.x}" y="${s.y}" fill="${esc(s.color || '#111827')}" font-size="${s.fontSize || 18}" font-family="ui-monospace, Menlo, monospace" font-weight="600" text-anchor="${anchor}" dominant-baseline="middle">${esc(s.text || '')}</text>`
          );
        } else if (Array.isArray(s.points) && s.points.length > 0) {
          const d = s.points
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
            .join(' ');
          els.push(
            `<path d="${d}" fill="none" stroke="${esc(s.color || '#111827')}" stroke-width="${s.width || 2.2}" stroke-linecap="round" stroke-linejoin="round" />`
          );
        }
      }

      return `
        <div class="work-sheet">
          <div class="work-sheet-head">Student Working Sheet${nonEmpty.length > 1 ? ` (Page ${pIdx + 1})` : ''}</div>
          ${legacyText ? `<pre class="work-legacy">${esc(legacyText)}</pre>` : ''}
          ${
            els.length > 0
              ? `<svg viewBox="0 0 800 440" class="work-svg" xmlns="http://www.w3.org/2000/svg">${els.join('')}</svg>`
              : ''
          }
        </div>`;
    })
    .join('');
};

export function openSolutionsPdf({ sim, run, answers, verified, workings, gameState, memo, existingWin }) {
  const c = sim?.content || {};
  const win = existingWin || window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view/download the PDF.');
    return;
  }

  const resolvedAnswers = answers && Object.keys(answers).length > 0 ? answers : run?.answers || {};
  const resolvedVerified = verified && Object.keys(verified).length > 0 ? verified : run?.verified || {};
  const resolvedWorkings = workings && Object.keys(workings).length > 0 ? workings : run?.state?.workings || {};
  const resolvedGame = gameState || run?.state?.game || null;
  const resolvedMemo = memo || run?.state?.memo || '';

  const isStudentSubmission = Boolean(run && (run.status === 'SUBMITTED' || run.status === 'GRADED'));
  const hasWorkingPages = (k) =>
    Array.isArray(resolvedWorkings?.[k]) &&
    resolvedWorkings[k].some((pg) =>
      Array.isArray(pg) ? pg.length > 0 : (pg?.strokes?.length > 0 || Boolean(pg?.text?.trim()))
    );

  const renderQuestionSection = (title, questions = []) => {
    if (!questions.length) return '';
    const renderedQuestions = questions
      .map((q, qi) => {
        const renderedSubs = (q.subQuestions || [])
          .map((s) => {
            if (s.type === 'CALCULATION') {
              const renderedTargets = (s.targets || [])
                .map((t) => {
                  const k = `${q.id}::${s.id}::${t.id}`;
                  const ans = resolvedAnswers?.[k];
                  const v = resolvedVerified?.[k];
                  const hasAns = ans !== undefined && ans !== null && String(ans).trim() !== '';
                  const hasWork = hasWorkingPages(k);
                  if (isStudentSubmission && !hasAns && !hasWork) return '';
                  const badge = v
                    ? v.isCorrect
                      ? '<span class="ok-badge">✓ Correct</span>'
                      : '<span class="err-badge">✗ Incorrect</span>'
                    : '';
                  const workHtml = renderWorkingSvg(resolvedWorkings?.[k]);
                  const officialStr =
                    t.expectedValue !== undefined
                      ? `Official = <strong>${esc(t.expectedValue)}${t.unit === '%' ? '%' : t.unit ? ' ' + esc(t.unit) : ''}</strong>`
                      : '';
                  const studentStr = hasAns
                    ? `Your Answer = <strong>${esc(ans)}${t.unit === '%' ? '%' : t.unit ? ' ' + esc(t.unit) : ''}</strong> ${badge}`
                    : `<span class="muted">Not answered</span>`;
                  return `
                    <div class="target">
                      • ${esc(t.label)}: ${studentStr}${officialStr ? ` &nbsp;|&nbsp; ${officialStr}` : ''}
                      ${workHtml}
                    </div>`;
                })
                .filter(Boolean)
                .join('');
              if (!renderedTargets) return '';
              return `
                <div class="sub-box">
                  <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                  ${s.officialWorking ? `<div class="mono green">Official Working: ${esc(s.officialWorking)}</div>` : ''}
                  ${renderedTargets}
                </div>`;
            }
            const essay = resolvedAnswers?.[`essay::${q.id}::${s.id}`] || '';
            if (isStudentSubmission && !String(essay).trim()) return '';
            return `
              <div class="sub-box">
                <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                ${essay ? `<div class="response"><strong>Your Response:</strong> ${esc(essay)}</div>` : '<div class="muted">No response entered.</div>'}
                ${s.rubricGuide ? `<div class="guide"><em>Marking Guide:</em> ${esc(s.rubricGuide)}</div>` : ''}
              </div>`;
          })
          .filter(Boolean)
          .join('');
        if (!renderedSubs) return '';
        return `
          <div class="q-box">
            <div class="q-title">${qi + 1}. ${esc(q.title)}</div>
            ${q.scenario ? `<p class="q-scen">${esc(q.scenario)}</p>` : ''}
            ${renderedSubs}
          </div>`;
      })
      .filter(Boolean)
      .join('');

    if (!renderedQuestions) return '';
    return `
      <div class="section">
        <div class="section-header"><h3>${esc(title)}</h3></div>
        <div class="section-body">
          ${renderedQuestions}
        </div>
      </div>`;
  };

  const rounds = resolvedGame?.roundsHistory || [];
  const gameHtml = rounds.length
    ? `
      <div class="section">
        <div class="section-header"><h3>Multi-Round Strategic Decision Game Trajectory</h3></div>
        <div class="section-body">
          <table>
            <thead>
              <tr><th>Round</th><th>Revenue</th><th>Market Share</th><th>Retention</th><th>CAC</th><th>CLV</th><th>Active Users</th><th>Net Profit</th></tr>
            </thead>
            <tbody>
              ${rounds
                .map(
                  (r) => `
                <tr>
                  <td><strong>${esc(r.label)}</strong></td>
                  <td>GH₵${Number(r.revenue || 0).toLocaleString()}</td>
                  <td>${esc(r.marketShare)}%</td>
                  <td>${esc(r.retentionRate)}%</td>
                  <td>GH₵${esc(r.cac)}</td>
                  <td>GH₵${Number(r.clv || 0).toLocaleString()}</td>
                  <td>${Number(r.activeCustomers || 0).toLocaleString()}</td>
                  <td><strong>GH₵${Number(r.netProfit || 0).toLocaleString()}</strong></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>`
    : '';

  const memoHtml = resolvedMemo
    ? `
      <div class="section">
        <div class="section-header"><h3>Executive Strategy Memo to the Board</h3></div>
        <div class="section-body"><p style="white-space:pre-line">${esc(resolvedMemo)}</p></div>
      </div>`
    : '';

  const testScoreMeta = run?.state?.testResult?.scoreText
    ? ` &nbsp;|&nbsp; Graded Test: ${esc(run.state.testResult.scoreText)} (${run.state.testResult.percentage}%)`
    : run?.score !== null && run?.score !== undefined
    ? ` &nbsp;|&nbsp; Score: ${run.score}/100`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(sim?.title || 'Simulation')} — Student Submission & Solutions Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { background: #0f172a; color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0 0 6px; font-size: 19px; color: #ffffff; }
    .meta { font-size: 11px; color: #cbd5e1; }
    .section { border: 1px solid #cbd5e1; border-radius: 10px; margin-bottom: 18px; overflow: hidden; }
    .section-header { background: #f8fafc; padding: 10px 14px; border-bottom: 1px solid #e2e8f0; }
    .section-header h3 { margin: 0; font-size: 14px; color: #0f172a; }
    .section-body { padding: 12px 14px; }
    .q-box { margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    .q-box:last-child { border-bottom: none; margin-bottom: 0; }
    .q-title { font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
    .q-scen { margin: 4px 0 8px; color: #334155; font-size: 11.5px; white-space: pre-line; }
    .sub-box { margin-top: 8px; padding: 9px 11px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 11.5px; }
    .mono { font-family: ui-monospace, Menlo, monospace; margin-top: 4px; color: #334155; }
    .green { color: #15803d; }
    .muted { color: #64748b; }
    .ok-badge { color: #15803d; font-weight: 700; }
    .err-badge { color: #dc2626; font-weight: 700; }
    .target { margin-top: 6px; }
    .work-sheet { margin-top: 8px; border: 1px solid #d6d0c4; border-radius: 8px; background: #fffdf8; overflow: hidden; }
    .work-sheet-head { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #57534e; padding: 4px 10px; background: #f5f1e6; border-bottom: 1px solid #e7e2d8; }
    .work-svg { width: 100%; max-height: 220px; display: block; background-image: repeating-linear-gradient(to bottom, transparent, transparent 27px, #ebe6dc 27px, #ebe6dc 28px); }
    .work-legacy { margin: 0; padding: 8px 10px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; white-space: pre-wrap; }
    .guide { margin-top: 4px; color: #475569; }
    .response { margin-top: 6px; padding: 6px 8px; background: #fff; border-left: 3px solid #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f8fafc; text-transform: uppercase; font-size: 10px; color: #475569; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 24px; }
    .pdf-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .pdf-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { body { margin: 14px; } .work-sheet { break-inside: avoid; } .pdf-bar { display: none; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <button class="pdf-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
  <div class="header">
    <h1>${esc(sim?.title || 'Simulation')} — Student Submission &amp; Solutions Report</h1>
    <div class="meta">
      Subject: ${esc(sim?.subject?.name || 'General')}
      ${run?.studentName ? ` &nbsp;|&nbsp; Student: ${esc(run.studentName)}` : ''}
      ${run?.studentId ? ` &nbsp;|&nbsp; Student ID: ${esc(run.studentId)}` : ''}
      ${run?.attemptNumber ? ` &nbsp;|&nbsp; Attempt #${run.attemptNumber}` : ''}
      ${testScoreMeta}
      &nbsp;|&nbsp; Generated: ${new Date().toLocaleDateString()}
    </div>
  </div>
  ${renderQuestionSection('Curriculum Case Questions — Student Answers', c.questions || [])}
  ${renderQuestionSection('19-Metric Marketing Audit Lab — Student Answers', c.auditLab?.questions || [])}
  ${gameHtml}
  ${memoHtml}
  <div class="footer">© ${new Date().getFullYear()} simulationsgh.com • Simulation Submission Report</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}


// Focused PDF for ONLY the Graded Test the student just took (shows their score, answers & rendered working sheets)
export function openGradedTestPdf({ sim, run, testResult, answers, workings, existingWin }) {
  const c = sim?.content || {};
  const testQuestions = c.gradedTest?.questions || [];
  const win = existingWin || window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view/download the Test PDF.');
    return;
  }

  const resolvedAnswers = answers && Object.keys(answers).length > 0 ? answers : run?.answers || {};
  const resolvedWorkings = workings && Object.keys(workings).length > 0 ? workings : run?.state?.workings || {};
  const breakdownMap = new Map((testResult?.breakdown || []).map((b) => [b.key, b]));
  const totalTargets = testQuestions.reduce(
    (sum, q) => sum + (q.subQuestions || []).reduce((s2, s) => s2 + (s.targets || []).length, 0),
    0
  );
  const verifiedCorrect = Object.values(run?.verified || {}).filter((v) => v?.isCorrect).length;
  const scoreText =
    testResult?.scoreText ||
    run?.state?.testResult?.scoreText ||
    (totalTargets > 0 ? `${verifiedCorrect}/${totalTargets}` : '');
  const pct =
    testResult?.percentage ??
    run?.state?.testResult?.percentage ??
    run?.score ??
    (totalTargets > 0 ? Math.round((verifiedCorrect / totalTargets) * 100) : null);

  const questionsHtml = testQuestions
    .map((q, qi) => {
      const subsHtml = (q.subQuestions || [])
        .map((s) =>
          (s.targets || [])
            .map((t) => {
              const k = `${q.id}::${s.id}::${t.id}`;
              const b = breakdownMap.get(k);
              const ans = b?.submittedValue ?? resolvedAnswers?.[k];
              const hasAns = ans !== undefined && ans !== null && String(ans).trim() !== '' && ans !== '—';
              const verifiedItem = run?.verified?.[k];
              const isCorrect = b ? b.isCorrect : verifiedItem?.isCorrect;
              const badge =
                isCorrect === true
                  ? '<span class="ok-badge">✓ Correct</span>'
                  : isCorrect === false
                  ? '<span class="err-badge">✗ Incorrect</span>'
                  : '';
              const workHtml = renderWorkingSvg(resolvedWorkings?.[k]);
              return `
                <div class="sub-box">
                  <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong></div>
                  <div class="target">
                    • ${esc(t.label)}: <strong>${hasAns ? esc(ans) : 'Not answered'}</strong>${hasAns && t.unit ? ` ${esc(t.unit)}` : ''} ${badge}
                  </div>
                  ${workHtml}
                </div>`;
            })
            .join('')
        )
        .join('');

      return `
        <div class="q-box">
          <div class="q-title">Question ${q.questionNumber || qi + 1}: ${esc(q.title)}</div>
          ${q.scenario ? `<p class="q-scen">${esc(q.scenario)}</p>` : ''}
          ${subsHtml}
        </div>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(c.gradedTest?.title || sim?.title || 'Graded Test')} — Test Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { background: #0f172a; color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .header-info { min-width: 0; }
    .header h1 { margin: 0 0 6px; font-size: 19px; color: #ffffff; }
    .meta { font-size: 11px; color: #cbd5e1; }
    .score-stamp {
      flex-shrink: 0;
      width: 78px;
      height: 78px;
      border-radius: 50%;
      border: 4px solid #ef4444;
      background: #fff5f5;
      color: #dc2626;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-weight: 900;
      line-height: 1.05;
      transform: rotate(-8deg);
      box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.25);
    }
    .score-stamp .score-main { font-size: 20px; letter-spacing: -0.02em; }
    .score-stamp .score-pct { font-size: 10px; font-weight: 700; color: #b91c1c; margin-top: 2px; }
    .q-box { margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    .q-title { font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
    .q-scen { margin: 4px 0 8px; color: #334155; font-size: 11.5px; white-space: pre-line; }
    .sub-box { margin-top: 8px; padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 11.5px; }
    .ok-badge { color: #15803d; font-weight: 700; margin-left: 6px; }
    .err-badge { color: #dc2626; font-weight: 700; margin-left: 6px; }
    .target { margin-top: 6px; }
    .work-sheet { margin-top: 8px; border: 1px solid #d6d0c4; border-radius: 8px; background: #fffdf8; overflow: hidden; }
    .work-sheet-head { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #57534e; padding: 4px 10px; background: #f5f1e6; border-bottom: 1px solid #e7e2d8; }
    .work-svg { width: 100%; max-height: 240px; display: block; background-image: repeating-linear-gradient(to bottom, transparent, transparent 27px, #ebe6dc 27px, #ebe6dc 28px); }
    .work-legacy { margin: 0; padding: 8px 10px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; white-space: pre-wrap; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 24px; }
    .pdf-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .pdf-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { body { margin: 14px; } .q-box, .work-sheet { break-inside: avoid; } .pdf-bar { display: none; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <button class="pdf-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
  <div class="header">
    <div class="header-info">
      <h1>${esc(c.gradedTest?.title || `${sim?.title} — Graded Test`)}</h1>
      <div class="meta">
        ${run?.studentName ? `Student: ${esc(run.studentName)}` : ''}
        ${run?.studentId ? ` &nbsp;|&nbsp; Student ID: ${esc(run.studentId)}` : ''}
        ${scoreText ? ` &nbsp;|&nbsp; Score: ${esc(scoreText)}${pct !== undefined && pct !== null ? ` (${pct}%)` : ''}` : ''}
        &nbsp;|&nbsp; Submitted: ${run?.submittedAt ? new Date(run.submittedAt).toLocaleString() : new Date().toLocaleString()}
      </div>
    </div>
    ${
      scoreText
        ? `<div class="score-stamp" aria-label="Test Score">
             <span class="score-main">${esc(scoreText)}</span>
             ${pct !== undefined && pct !== null ? `<span class="score-pct">${pct}%</span>` : ''}
           </div>`
        : ''
    }
  </div>
  ${questionsHtml}
  <div class="footer">© ${new Date().getFullYear()} simulationsgh.com • Graded Test Submission Report</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}

// Opens a popup synchronously inside the click handler (preventing browser popup blockers)
// then fetches the submitted run and renders the student's PDF report (Graded Test or Full Submission).
export async function openRunPdf(fetchRunFn) {
  const win = window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to view the submission PDF.');
    return;
  }
  win.document.open();
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Loading Submission PDF…</title>
     <style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;display:flex;align-items:center;justify-content:center;min-height:90vh;color:#334155;background:#f8fafc;margin:0;}</style>
     </head><body><div>Loading student submission PDF…</div></body></html>`
  );
  win.document.close();

  try {
    const d = await fetchRunFn();
    if (!d?.run) throw new Error('Submission not found.');
    const isGradedTest =
      d.run?.state?.mode === 'GRADED_TEST' ||
      Boolean(d.run?.state?.testResult) ||
      String(d.run?.feedback || '').startsWith('Graded Test:');
    if (isGradedTest) {
      openGradedTestPdf({
        sim: d.simulation,
        run: d.run,
        testResult: d.run?.state?.testResult,
        answers: d.run.answers,
        workings: d.run.state?.workings,
        existingWin: win
      });
    } else {
      openSolutionsPdf({
        sim: d.simulation,
        run: d.run,
        answers: d.run.answers,
        verified: d.run.verified,
        workings: d.run.state?.workings,
        gameState: d.run.state?.game,
        memo: d.run.state?.memo,
        existingWin: win
      });
    }
  } catch (e) {
    win.document.open();
    win.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Error</title>
       <style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px;color:#b91c1c;}</style>
       </head><body><h3>Could not load submission PDF</h3><p>${esc(e?.message || 'Unknown error')}</p></body></html>`
    );
    win.document.close();
  }
}
