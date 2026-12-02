'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Protected } from '@/components/Chrome';
import DashboardShell from '@/components/DashboardShell';
import { openRunPdf } from '@/lib/solutionsPdf';

function Dashboard() {
  const { user } = useAuth();
  const [sims, setSims] = useState([]);
  const [received, setReceived] = useState([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const approved = user.role === 'ADMIN' || user.creatorStatus === 'APPROVED';

  const load = () => {
    api('/simulations/mine')
      .then((d) => setSims(d.simulations))
      .catch((e) => setErr(e.message));
    api('/simulations/my-history')
      .then((d) => setReceived(d.received || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (approved) load();
  }, [approved]);

  if (!approved) {
    return (
      <DashboardShell title="Lecturer Dashboard">
        <div className="card">
          <h2>Creator account {user.creatorStatus === 'REJECTED' ? 'not approved' : 'pending approval'}</h2>
          <p className="muted">
            {user.creatorStatus === 'REJECTED'
              ? 'The admin declined this request. Contact support.'
              : 'The admin will review your account shortly. You can still play simulations meanwhile.'}
          </p>
        </div>
      </DashboardShell>
    );
  }

  const remove = async (id) => {
    if (confirm('Delete this simulation and all submissions?')) {
      await api(`/simulations/${id}`, { method: 'DELETE' });
      load();
    }
  };
  const togglePublish = async (s) => {
    await api(`/simulations/${s.id}`, {
      method: 'PUT',
      body: { status: s.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }
    });
    load();
  };

  const publishedCount = sims.filter((s) => s.status === 'PUBLISHED').length;
  const draftCount = sims.length - publishedCount;
  const totalRuns = sims.reduce((acc, s) => acc + (s._count?.runs || 0), 0);
  const pubPct = sims.length ? Math.round((publishedCount / sims.length) * 100) : 0;

  const shown = sims.filter((s) =>
    `${s.title} ${s.subject?.name || ''}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <DashboardShell
      title="Lecturer Dashboard"
      subtitle="Build simulations, publish cases & grade student submissions"
      searchValue={q}
      onSearchChange={setQ}
      searchPlaceholder="Search your simulations…"
      headerActions={
        <Link className="btn" href="/creator/new">
          + New simulation
        </Link>
      }
      kpis={[
        {
          label: 'Published',
          sub: 'Live for students',
          value: publishedCount,
          badge: `${sims.length} total`,
          foot: 'Active simulations',
          color: '#2563eb',
          bg: '#eff6ff',
          icon: '📘'
        },
        {
          label: 'Drafts',
          sub: 'In preparation',
          value: draftCount,
          badge: 'Editable',
          badgeTone: 'muted',
          foot: 'Unpublished',
          color: '#06b6d4',
          bg: '#ecfeff',
          icon: '📝'
        },
        {
          label: 'Student Runs',
          sub: 'All submissions',
          value: totalRuns,
          badge: 'Live',
          foot: 'Across all sims',
          color: '#94a3b8',
          bg: '#f1f5f9',
          icon: '🎓'
        }
      ]}
      ring={{
        label: 'Published',
        percent: pubPct,
        displayValue: `${pubPct}%`,
        sub: `${publishedCount} of ${sims.length}`,
        color: '#10b981'
      }}
      rightStats={[
        { value: publishedCount, label: 'Published', tone: 'blue' },
        { value: draftCount, label: 'Drafts', tone: 'amber' },
        { value: totalRuns, label: 'Runs', tone: 'gray' }
      ]}
    >
      <div id="my-sims" className="row" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>My simulations</h3>
        <Link className="btn" href="/creator/new">
          + New simulation
        </Link>
      </div>
      {err && <p className="err">{err}</p>}
      {shown.length === 0 ? (
        <div className="card" style={{ marginBottom: 0 }}>
          <p className="muted" style={{ margin: 0 }}>
            {sims.length === 0 ? 'Nothing yet. Create your first simulation.' : 'No simulations match your search.'}
          </p>
        </div>
      ) : (
        <div className="card scroll" style={{ marginBottom: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Simulation</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Runs</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.title}</b></td>
                  <td><span className="tag">{s.subject.name}</span></td>
                  <td>
                    <span className={`tag ${s.status === 'PUBLISHED' ? 'good' : 'gold'}`}>
                      {s.status}
                    </span>
                  </td>
                  <td>{s._count.runs}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <Link className="btn light" style={{ padding: '5px 11px', fontSize: 12 }} href={`/creator/${s.id}/edit`}>
                        Edit
                      </Link>
                      <Link className="btn light" style={{ padding: '5px 11px', fontSize: 12 }} href={`/creator/${s.id}/submissions`}>
                        Grades
                      </Link>
                      <button
                        className="btn light"
                        style={{ padding: '5px 11px', fontSize: 12 }}
                        onClick={() => togglePublish(s)}
                      >
                        {s.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                      <Link className="btn light" style={{ padding: '5px 11px', fontSize: 12 }} href={`/simulations/${s.id}`}>
                        Preview
                      </Link>
                      <button
                        className="btn danger"
                        style={{ padding: '5px 11px', fontSize: 12 }}
                        onClick={() => remove(s.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {received.length > 0 && (
        <div className="card scroll" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Submitted to Me ({received.length})</h3>
            <button
              type="button"
              className="btn danger"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={async () => {
                if (!confirm(`Clear all ${received.length} items from "Submitted to Me"?`)) return;
                await api('/simulations/received', { method: 'DELETE' });
                setReceived([]);
              }}
            >
              Clear All
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Simulation</th>
                <th>Score</th>
                <th>Date</th>
                <th>PDF / Actions</th>
              </tr>
            </thead>
            <tbody>
              {received.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.studentName || r.user?.name}</b><br /><small className="muted">{r.user?.email}</small></td>
                  <td>{r.studentId || '—'}</td>
                  <td>{r.simulation?.title || 'Simulation'}</td>
                  <td>{r.state?.testResult?.scoreText || `${r.autoCorrect}/${r.autoTotal}`}</td>
                  <td>{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn light"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => openRunPdf(() => api(`/simulations/runs/${r.id}`))}
                      >
                        📄 View PDF
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={async () => {
                          await api(`/simulations/received/${r.id}`, { method: 'DELETE' });
                          setReceived((prev) => prev.filter((item) => item.id !== r.id));
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
export default function Page() {
  return (
    <Protected roles={['CREATOR', 'ADMIN']}>
      <Dashboard />
    </Protected>
  );
}
