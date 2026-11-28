'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Protected } from '@/components/Chrome';

function Row({ run, onSaved }) {
  const [score, setScore] = useState(run.score ?? '');
  const [feedback, setFeedback] = useState(run.feedback ?? '');
  const [msg, setMsg] = useState('');
  const save = async () => {
    try { await api(`/simulations/runs/${run.id}/grade`, { method: 'PUT', body: { score, feedback } }); setMsg('Saved ✓'); onSaved(); }
    catch (e) { setMsg(e.message); }
  };
  return (
    <tr>
      <td><b>{run.studentId}</b></td>
      <td>{run.studentName}<br /><small className="muted">{run.user.email}</small></td>
      <td>{run.autoCorrect}/{run.autoTotal}</td>
      <td>{new Date(run.submittedAt).toLocaleString()}</td>
      <td style={{ minWidth: 80 }}><input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} /></td>
      <td style={{ minWidth: 180 }}><input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback" /></td>
      <td><button className="btn" onClick={save}>Save</button> <small>{msg}</small></td>
    </tr>
  );
}

function Submissions() {
  const { id } = useParams();
  const [runs, setRuns] = useState([]);
  const [q, setQ] = useState('');
  const load = () => api(`/simulations/${id}/runs`).then((d) => setRuns(d.runs));
  useEffect(() => { load(); }, [id]);
  const shown = runs.filter((r) => `${r.studentId} ${r.studentName}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Link href="/creator" className="muted">← Back</Link>
      <h2>Student IDs &amp; grades</h2>
      <input placeholder="Search by Student ID or name" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360, marginBottom: 12 }} />
      <div className="card scroll">
        <table style={{ minWidth: 820 }}>
          <thead><tr><th>Student ID</th><th>Name</th><th>Auto-correct</th><th>Submitted</th><th>Score /100</th><th>Feedback</th><th /></tr></thead>
          <tbody>{shown.map((r) => <Row key={r.id} run={r} onSaved={load} />)}</tbody>
        </table>
        {shown.length === 0 && <p className="muted">No submissions yet.</p>}
      </div>
    </>
  );
}
export default function Page() { return <Protected roles={['CREATOR', 'ADMIN']}><Submissions /></Protected>; }
