'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { ADVOCACY_RECALLS, ADVOCACY_STAGES } from '../lib/advocacyGameData';
import { RECALL_CHALLENGES, SHEFFIELD_STAGES } from '../lib/sheffieldGameData';

const uid = () => Math.random().toString(36).slice(2, 8);
const newTarget = () => ({ id: uid(), label: '', expectedValue: '', unit: '' });
const newSub = (label = 'a') => ({ id: uid(), label, type: 'CALCULATION', prompt: '', points: 20, decimalPlaces: 2, formulaHint: '', officialWorking: '', rubricGuide: '', targets: [newTarget()] });
const newQuestion = () => ({ id: uid(), title: '', scenario: '', tableText: '', subQuestions: [newSub()] });

// CSV-ish helper: first line headers, others rows, comma separated
const toTable = (t) => {
  const lines = (t || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return undefined;
  return { headers: lines[0].split(',').map((x) => x.trim()), rows: lines.slice(1).map((l) => l.split(',').map((x) => x.trim())) };
};
const fromTable = (td) => (td ? [td.headers.join(', '), ...td.rows.map((r) => r.join(', '))].join('\n') : '');

export default function Builder({ simId }) {
  const router = useRouter();
  const [subjects, setSubjects] = useState([]);
  const [docs, setDocs] = useState([]);
  const [f, setF] = useState({ title: '', description: '', subjectId: '', tier: 'Basic', isFree: false, intro: '' });
  const [questions, setQuestions] = useState([newQuestion()]);
  const [extraContent, setExtraContent] = useState({});
  const [id, setId] = useState(simId || null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [autoAiOnUpload, setAutoAiOnUpload] = useState(true);

  const hydrateSimulation = (s) => {
    setF({
      title: s.title || '',
      description: s.description || '',
      subjectId: s.subjectId || '',
      tier: ['Basic', 'Intermediate', 'Expert'].includes(s.content?.tier) ? s.content.tier : 'Basic',
      isFree: Boolean(s.isFree),
      intro: s.content?.intro || '',
    });
    const qs = Array.isArray(s.content?.questions) && s.content.questions.length > 0
      ? s.content.questions.map((q) => ({ ...q, tableText: fromTable(q.tableData) }))
      : [newQuestion()];
    setQuestions(qs);
    const { intro: _i, questions: _q, ...restContent } = s.content || {};
    setExtraContent(restContent);
    setDocs(s.documents || []);
  };

  useEffect(() => {
    api('/platform/subjects').then((d) => { setSubjects(d.subjects); if (!simId && d.subjects[0]) setF((p) => ({ ...p, subjectId: d.subjects[0].id })); });
    if (simId)
      api(`/simulations/${simId}`).then((d) => {
        hydrateSimulation(d.simulation);
      });
  }, [simId]);

  const upQ = (qi, patch) => setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));
  const upS = (qi, si, patch) => upQ(qi, { subQuestions: questions[qi].subQuestions.map((s, i) => (i === si ? { ...s, ...patch } : s)) });
  const upT = (qi, si, ti, patch) => upS(qi, si, { targets: questions[qi].subQuestions[si].targets.map((t, i) => (i === ti ? { ...t, ...patch } : t)) });

  const save = async (status) => {
    setBusy(true); setMsg('');
    try {
      const content = {
        ...extraContent,
        tier: f.tier,
        intro: f.intro,
        questions: questions.map(({ tableText, ...q }) => ({
          ...q, tableData: toTable(tableText),
          subQuestions: q.subQuestions.map((s) => ({
            ...s, points: Number(s.points) || 0, decimalPlaces: Number(s.decimalPlaces) || 0,
            targets: s.type === 'CALCULATION' ? s.targets.map((t) => ({ ...t, expectedValue: Number(String(t.expectedValue).replace(/[%,]/g, '')) })) : []
          }))
        }))
      };
      const body = { title: f.title, description: f.description, subjectId: f.subjectId, isFree: f.isFree, content, ...(status ? { status } : {}) };
      if (id) await api(`/simulations/${id}`, { method: 'PUT', body });
      else { const d = await api('/simulations', { method: 'POST', body }); setId(d.simulation.id); router.replace(`/creator/${d.simulation.id}/edit`); }
      setMsg(status === 'PUBLISHED' ? 'Published ✓' : 'Saved ✓');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const generateFromDoc = async (targetSimId, docId, selectedTier = f.tier) => {
    setAiBusy(true);
    setMsg(`✨ AI is reading the document & building a ${selectedTier}-tier simulation…`);
    try {
      const res = await api(`/simulations/${targetSimId}/ai-from-document`, {
        method: 'POST',
        body: { documentId: docId, tier: selectedTier },
      });
      if (res?.simulation) {
        hydrateSimulation(res.simulation);
        setMsg(
          `✓ AI built and saved this simulation${res.referenceUsed ? ` (modeled after "${res.referenceUsed}")` : ''}! Review below and click Publish when ready.`
        );
      }
    } catch (e) {
      setMsg(e.message || 'Could not generate simulation from document.');
    } finally {
      setAiBusy(false);
    }
  };

  const upload = async (file) => {
    setMsg('');
    try {
      let targetId = id;
      if (!targetId) {
        const draftBody = {
          title: f.title.trim() || file.name.replace(/\.[^.]+$/, ''),
          description: f.description || '',
          subjectId: f.subjectId || subjects[0]?.id,
          isFree: f.isFree,
          content: { tier: f.tier, intro: f.intro || '', questions: [] },
        };
        const created = await api('/simulations', { method: 'POST', body: draftBody });
        targetId = created.simulation.id;
        setId(targetId);
        router.replace(`/creator/${targetId}/edit`);
      }
      const form = new FormData();
      form.append('file', file);
      const d = await api(`/simulations/${targetId}/documents`, { method: 'POST', form });
      setDocs((p) => [...p, d.document]);
      if (autoAiOnUpload) {
        await generateFromDoc(targetId, d.document.id);
      } else {
        setMsg('Document uploaded ✓ — click "✨ Build Simulation with AI" to auto-generate.');
      }
    } catch (e) {
      setMsg(e.message);
    }
  };
  const delDoc = async (d) => { await api(`/simulations/documents/${d.id}`, { method: 'DELETE' }); setDocs((p) => p.filter((x) => x.id !== d.id)); };

  return (
    <>
      <h2>{simId ? 'Edit simulation' : 'New simulation'}</h2>
      <div className="card">
        <label>Title</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <label>Subject</label>
        <select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <label>Difficulty Tier</label>
        <div className="row" style={{ gap: 8, marginBottom: 8 }}>
          {['Basic', 'Intermediate', 'Expert'].map((t) => (
            <button
              key={t}
              type="button"
              className={`btn ${f.tier === t ? 'accent' : 'light'}`}
              style={{ padding: '6px 14px', fontSize: 12.5 }}
              onClick={() => setF({ ...f, tier: t })}
            >
              {t}
            </button>
          ))}
        </div>
        <label>Short description</label><input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <label>Introduction / case background</label><textarea rows={4} value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={f.isFree} onChange={(e) => setF({ ...f, isFree: e.target.checked })} />
          Always free (stays open even when the platform is in paid mode)
        </label>
      </div>

      <div className="card">
        <h3>Documents &amp; AI Case Builder</h3>
        <p className="muted">Upload case documents, datasets or readings (PDF, Word, Excel, PowerPoint, images — max 15MB). Select the tier below, and AI will read your file, learn from your existing simulations (especially the 2nd simulation), and auto-build &amp; save this simulation.</p>
        <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <span className="muted" style={{ fontSize: 12.5, fontWeight: 600 }}>Target Tier:</span>
          {['Basic', 'Intermediate', 'Expert'].map((t) => (
            <button
              key={t}
              type="button"
              className={`btn ${f.tier === t ? 'accent' : 'light'}`}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => setF({ ...f, tier: t })}
            >
              {t}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={autoAiOnUpload} onChange={(e) => setAutoAiOnUpload(e.target.checked)} />
          <span>✨ Automatically build &amp; save simulation with AI when a document is uploaded</span>
        </label>
        <input type="file" disabled={aiBusy} onChange={(e) => e.target.files[0] && upload(e.target.files[0])} />
        {aiBusy && <p className="ok" style={{ marginTop: 8 }}>✨ Analyzing document &amp; generating structured simulation…</p>}
        {docs.map((d) => (
          <div className="row" key={d.id} style={{ marginTop: 8, gap: 8 }}>
            <span className="grow">📄 {d.filename}</span>
            <button type="button" className="btn accent" disabled={aiBusy || !id} onClick={() => generateFromDoc(id, d.id)}>
              ✨ Build Simulation with AI
            </button>
            <button type="button" className="btn danger" disabled={aiBusy} onClick={() => delDoc(d)}>Remove</button>
          </div>
        ))}
      </div>

      {questions.map((q, qi) => (
        <div className="card" key={q.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Question {qi + 1}</h3>
            {questions.length > 1 && <button className="btn danger" onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}>Remove</button>}</div>
          <label>Title</label><input value={q.title} onChange={(e) => upQ(qi, { title: e.target.value })} />
          <label>Scenario</label><textarea rows={4} value={q.scenario} onChange={(e) => upQ(qi, { scenario: e.target.value })} />
          <label>Data table (optional) — first line = headers, comma separated</label>
          <textarea rows={4} placeholder={'Firm, Revenue, Volume\nAqua A, 12000000, 400000'} value={q.tableText} onChange={(e) => upQ(qi, { tableText: e.target.value })} />

          {q.subQuestions.map((s, si) => (
            <div className="sub" key={s.id}>
              <div className="row">
                <div style={{ width: 70 }}><label style={{ marginTop: 0 }}>Part</label><input value={s.label} onChange={(e) => upS(qi, si, { label: e.target.value })} /></div>
                <div className="grow"><label style={{ marginTop: 0 }}>Type</label>
                  <select value={s.type} onChange={(e) => upS(qi, si, { type: e.target.value })}><option value="CALCULATION">Calculation (auto-verified)</option><option value="ESSAY">Essay / analysis</option></select></div>
                <div style={{ width: 90 }}><label style={{ marginTop: 0 }}>Marks</label><input type="number" value={s.points} onChange={(e) => upS(qi, si, { points: e.target.value })} /></div>
              </div>
              <label>Prompt</label><textarea rows={2} value={s.prompt} onChange={(e) => upS(qi, si, { prompt: e.target.value })} />
              {s.type === 'CALCULATION' ? (
                <>
                  <div className="row">
                    <div className="grow"><label>Formula hint (shown to students)</label><input value={s.formulaHint} onChange={(e) => upS(qi, si, { formulaHint: e.target.value })} /></div>
                    <div style={{ width: 120 }}><label>Decimal places</label><input type="number" min={0} max={6} value={s.decimalPlaces} onChange={(e) => upS(qi, si, { decimalPlaces: e.target.value })} /></div>
                  </div>
                  <label>Official working (revealed after submit)</label><textarea rows={2} value={s.officialWorking} onChange={(e) => upS(qi, si, { officialWorking: e.target.value })} />
                  <label>Answers to verify</label>
                  {s.targets.map((t, ti) => (
                    <div className="row" key={t.id} style={{ marginBottom: 6 }}>
                      <input className="grow" placeholder="Label e.g. Market share" value={t.label} onChange={(e) => upT(qi, si, ti, { label: e.target.value })} />
                      <input style={{ width: 130 }} placeholder="Correct value" value={t.expectedValue} onChange={(e) => upT(qi, si, ti, { expectedValue: e.target.value })} />
                      <input style={{ width: 80 }} placeholder="Unit" value={t.unit} onChange={(e) => upT(qi, si, ti, { unit: e.target.value })} />
                      {s.targets.length > 1 && <button className="btn danger" onClick={() => upS(qi, si, { targets: s.targets.filter((_, i) => i !== ti) })}>✕</button>}
                    </div>
                  ))}
                  <button className="btn light" onClick={() => upS(qi, si, { targets: [...s.targets, newTarget()] })}>+ Add answer</button>
                </>
              ) : (
                <><label>Marking guide (revealed after submit)</label><textarea rows={3} value={s.rubricGuide} onChange={(e) => upS(qi, si, { rubricGuide: e.target.value })} /></>
              )}
              {q.subQuestions.length > 1 && <p><button className="btn danger" onClick={() => upQ(qi, { subQuestions: q.subQuestions.filter((_, i) => i !== si) })}>Remove part</button></p>}
            </div>
          ))}
          <p><button className="btn light" onClick={() => upQ(qi, { subQuestions: [...q.subQuestions, newSub(String.fromCharCode(97 + q.subQuestions.length))] })}>+ Add part</button></p>
        </div>
      ))}
      <button className="btn light" onClick={() => setQuestions((qs) => [...qs, newQuestion()])}>+ Add question</button>

      {/* Admin / Creator Decision Game Prompt & Stage Editor */}
      {extraContent?.decisionGame && (
        <div className="card" style={{ marginTop: 16 }}>
          <span className="tag">Decision Game Editor (Admin / Creator)</span>
          <h3 style={{ margin: '6px 0 4px' }}>Edit Decision Game Prompts, Preambles &amp; Stages</h3>
          <p className="muted" style={{ margin: '0 0 12px', fontSize: 13 }}>
            Customise the Decision Game title, recall question preambles/prompts, accepted answers, or stage titles. Leave blank to keep defaults.
          </p>

          <label>Decision Game Title</label>
          <input
            value={extraContent.decisionGame.title || ''}
            onChange={(e) =>
              setExtraContent((p) => ({
                ...p,
                decisionGame: { ...p.decisionGame, title: e.target.value },
              }))
            }
          />
          <label>Decision Game Tagline</label>
          <input
            value={extraContent.decisionGame.tagline || ''}
            onChange={(e) =>
              setExtraContent((p) => ({
                ...p,
                decisionGame: { ...p.decisionGame, tagline: e.target.value },
              }))
            }
          />

          {(() => {
            const gType = extraContent.decisionGame.gameType;
            const recallMap = gType === 'sheffield_advocacy' ? ADVOCACY_RECALLS : gType === 'sheffield_baobab' ? RECALL_CHALLENGES : null;
            const stageList = gType === 'sheffield_advocacy' ? ADVOCACY_STAGES : gType === 'sheffield_baobab' ? SHEFFIELD_STAGES : null;
            const rOv = extraContent.decisionGame.recallOverrides || {};
            const sOv = extraContent.decisionGame.stageOverrides || {};
            const setRecallOv = (key, patchObj) =>
              setExtraContent((p) => ({
                ...p,
                decisionGame: {
                  ...p.decisionGame,
                  recallOverrides: {
                    ...(p.decisionGame.recallOverrides || {}),
                    [key]: { ...((p.decisionGame.recallOverrides || {})[key] || {}), ...patchObj },
                  },
                },
              }));
            const setStageOv = (id, titleVal) =>
              setExtraContent((p) => ({
                ...p,
                decisionGame: {
                  ...p.decisionGame,
                  stageOverrides: {
                    ...(p.decisionGame.stageOverrides || {}),
                    [id]: { ...((p.decisionGame.stageOverrides || {})[id] || {}), title: titleVal },
                  },
                },
              }));

            if (!recallMap) return null;
            return (
              <>
                <h4 style={{ marginTop: 14, marginBottom: 8 }}>Simulation Recall Questions</h4>
                {Object.entries(recallMap).map(([key, def]) => {
                  const ov = rOv[key] || {};
                  return (
                    <div className="sub" key={key}>
                      <b>{key}</b>
                      <label>Scenario preamble</label>
                      <textarea
                        rows={2}
                        value={ov.preamble ?? def.preamble ?? ''}
                        onChange={(e) => setRecallOv(key, { preamble: e.target.value })}
                      />
                      <label>Question prompt</label>
                      <textarea
                        rows={2}
                        value={ov.prompt ?? def.prompt ?? ''}
                        onChange={(e) => setRecallOv(key, { prompt: e.target.value })}
                      />
                      <label>Accepted answers (comma-separated)</label>
                      <input
                        value={Array.isArray(ov.accepted) ? ov.accepted.join(', ') : (ov.acceptedText ?? (def.accepted || []).join(', '))}
                        onChange={(e) =>
                          setRecallOv(key, {
                            acceptedText: e.target.value,
                            accepted: e.target.value.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
                          })
                        }
                      />
                    </div>
                  );
                })}

                <h4 style={{ marginTop: 14, marginBottom: 8 }}>Stage / Game Titles</h4>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(stageList || []).map((stItem) => (
                    <div className="row" key={stItem.id} style={{ gap: 8, alignItems: 'center' }}>
                      <span style={{ minWidth: 95, fontSize: 12.5, fontWeight: 700 }}>{stItem.short}</span>
                      <input
                        className="grow"
                        value={sOv[stItem.id]?.title ?? stItem.title}
                        onChange={(e) => setStageOv(stItem.id, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}

      <div className="card" style={{ marginTop: 16, position: 'sticky', bottom: 8 }}>
        <div className="row">
          <button className="btn light" disabled={busy || !f.title} onClick={() => save()}>Save draft</button>
          <button className="btn" disabled={busy || !f.title} onClick={() => save('PUBLISHED')}>Publish</button>
          {msg && <span className={msg.includes('✓') ? 'ok' : 'err'}>{msg}</span>}
        </div>
      </div>
    </>
  );
}
