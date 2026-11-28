// Generates a clean print-ready Solutions & Executive Report PDF window
// Only called when `solutionsUnlocked` is true (after student submits, or creator/admin)

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function openSolutionsPdf({ sim, run, answers, verified, gameState, memo }) {
  const c = sim?.content || {};
  const win = window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    alert('Please allow pop-ups in your browser to download the Solutions PDF.');
    return;
  }

  const renderQuestionSection = (title, questions = []) => {
    if (!questions.length) return '';
    return `
      <div class="section">
        <div class="section-header"><h3>${esc(title)}</h3></div>
        <div class="section-body">
          ${questions
            .map(
              (q, qi) => `
            <div class="q-box">
              <div class="q-title">${qi + 1}. ${esc(q.title)}</div>
              ${q.scenario ? `<p class="q-scen">${esc(q.scenario)}</p>` : ''}
              ${(q.subQuestions || [])
                .map((s) => {
                  if (s.type === 'CALCULATION') {
                    return `
                    <div class="sub-box">
                      <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                      ${s.formulaHint ? `<div class="mono">Formula: ${esc(s.formulaHint)}</div>` : ''}
                      ${s.officialWorking ? `<div class="mono green">Working: ${esc(s.officialWorking)}</div>` : ''}
                      ${(s.targets || [])
                        .map((t) => {
                          const k = `${q.id}::${s.id}::${t.id}`;
                          const ans = answers?.[k];
                          const v = verified?.[k];
                          const badge = v ? (v.isCorrect ? '✓ Correct' : '✗ Incorrect') : '';
                          return `<div class="target">• ${esc(t.label)}: Official = <strong>${esc(t.expectedValue)}${t.unit === '%' ? '%' : t.unit ? ' ' + esc(t.unit) : ''}</strong>${ans !== undefined && ans !== '' ? ` | Your answer: <strong>${esc(ans)}</strong> ${badge}` : ''}</div>`;
                        })
                        .join('')}
                    </div>`;
                  }
                  const essay = answers?.[`essay::${q.id}::${s.id}`] || '';
                  return `
                  <div class="sub-box">
                    <div><strong>(${esc(s.label)}) ${esc(s.prompt)}</strong> [${s.points || 0} marks]</div>
                    ${s.rubricGuide ? `<div class="guide"><em>Marking Guide:</em> ${esc(s.rubricGuide)}</div>` : ''}
                    ${essay ? `<div class="response"><strong>Your Response:</strong> ${esc(essay)}</div>` : ''}
                  </div>`;
                })
                .join('')}
            </div>`
            )
            .join('')}
        </div>
      </div>`;
  };

  const rounds = gameState?.roundsHistory || [];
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

  const memoHtml = memo
    ? `
      <div class="section">
        <div class="section-header"><h3>Executive Strategy Memo to the Board</h3></div>
        <div class="section-body"><p style="white-space:pre-line">${esc(memo)}</p></div>
      </div>`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(sim?.title || 'Simulation')} — Solutions & Report</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; color: #14231a; margin: 28px; font-size: 12px; line-height: 1.5; }
    .header { background: #06240e; color: #fff; padding: 18px 22px; border-bottom: 4px solid #d4af37; border-radius: 10px; margin-bottom: 18px; }
    .header h1 { margin: 0 0 6px; font-size: 20px; color: #f7dc88; }
    .meta { font-family: system-ui, sans-serif; font-size: 11px; color: #d9e6dc; }
    .section { border: 1px solid #cbd5e1; border-radius: 8px; margin-bottom: 18px; overflow: hidden; }
    .section-header { background: #f4efe0; padding: 10px 14px; border-bottom: 2px solid #d4af37; }
    .section-header h3 { margin: 0; font-size: 14px; color: #06240e; }
    .section-body { padding: 12px 14px; }
    .q-box { margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    .q-box:last-child { border-bottom: none; margin-bottom: 0; }
    .q-title { font-weight: bold; font-size: 13px; color: #06240e; margin-bottom: 4px; }
    .q-scen { margin: 4px 0 8px; color: #334155; font-size: 11.5px; white-space: pre-line; }
    .sub-box { margin-top: 8px; padding: 8px 10px; background: #fbf9f2; border: 1px solid #e8dfc6; border-radius: 6px; font-size: 11px; }
    .mono { font-family: monospace; margin-top: 4px; color: #334155; }
    .green { color: #0f4514; }
    .target { margin-top: 4px; font-family: system-ui, sans-serif; }
    .guide { margin-top: 4px; color: #475569; }
    .response { margin-top: 6px; padding: 6px 8px; background: #fff; border-left: 3px solid #0b3d18; }
    table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 11px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f8f5ec; text-transform: uppercase; font-size: 10px; color: #475569; }
    .footer { text-align: center; color: #64748b; font-size: 10px; margin-top: 24px; }
    @media print { body { margin: 14px; } .section { break-inside: avoid; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${esc(sim?.title || 'Simulation')} — Solutions Guide &amp; Report</h1>
    <div class="meta">
      Subject: ${esc(sim?.subject?.name || 'General')}
      ${run?.studentName ? ` &nbsp;|&nbsp; Student: ${esc(run.studentName)}` : ''}
      ${run?.studentId ? ` &nbsp;|&nbsp; Student ID: ${esc(run.studentId)}` : ''}
      ${run?.score !== null && run?.score !== undefined ? ` &nbsp;|&nbsp; Score: ${run.score}/100` : ''}
      &nbsp;|&nbsp; Generated: ${new Date().toLocaleDateString()}
    </div>
  </div>
  ${renderQuestionSection('Curriculum Case Questions & Official Solutions', c.questions || [])}
  ${renderQuestionSection('19-Metric Marketing Audit Lab — Official Solutions', c.auditLab?.questions || [])}
  ${gameHtml}
  ${memoHtml}
  <div class="footer">© ${new Date().getFullYear()} simulationsgh.com • Simulation Solutions &amp; Academic Report</div>
</body>
</html>`;

  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 350);
}
