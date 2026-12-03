'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Protected, LoadingScreen } from '@/components/Chrome';
import DashboardShell from '@/components/DashboardShell';
import { openRunPdf } from '@/lib/solutionsPdf';

function List() {
  const [subjects, setSubjects] = useState([]);
  const [sims, setSims] = useState([]);
  const [myHistory, setMyHistory] = useState({ submitted: [], received: [] });
  const [subject, setSubject] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSubject(new URLSearchParams(window.location.search).get('subject') || '');
    api('/platform/subjects').then((d) => setSubjects(d.subjects));
    api('/simulations/my-history').then((d) => setMyHistory(d)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api(`/simulations${subject ? `?subject=${subject}` : ''}`)
      .then((d) => setSims(d.simulations))
      .finally(() => setLoading(false));
  }, [subject]);

  const freeCount = sims.filter((s) => s.isFree).length;
  const shown = sims.filter((s) =>
    `${s.title} ${s.description || ''} ${s.subject?.name || ''} ${s.creator?.name || ''}`
      .toLowerCase()
      .includes(q.toLowerCase())
  );
  const freePct = sims.length ? Math.round((freeCount / sims.length) * 100) : 100;

  return (
    <DashboardShell
      title="Student Dashboard"
      subtitle="Select a simulation to practise case studies, Audit Lab & strategy"
      searchValue={q}
      onSearchChange={setQ}
      searchPlaceholder="Search simulations or lecturers…"
      kpis={[
        {
          label: 'Available',
          sub: 'Published cases',
          value: sims.length,
          badge: `${shown.length} shown`,
          foot: subject ? `Filter: ${subject}` : 'All subjects',
          color: '#2563eb',
          bg: '#eff6ff',
          icon: '📘'
        },
        {
          label: 'Free Access',
          sub: 'Open to practise',
          value: freeCount,
          badge: 'Ready',
          foot: 'No subscription needed',
          color: '#06b6d4',
          bg: '#ecfeff',
          icon: '✓'
        },
        {
          label: 'Subjects',
          sub: 'Disciplines',
          value: subjects.length,
          badge: 'Active',
          badgeTone: 'muted',
          foot: 'Click pill below to filter',
          color: '#94a3b8',
          bg: '#f1f5f9',
          icon: '📊'
        }
      ]}
      ring={{
        label: 'Free',
        percent: freePct,
        displayValue: `${freePct}%`,
        sub: 'Accessible',
        color: '#10b981'
      }}
      rightStats={[
        { value: sims.length, label: 'Available', tone: 'blue' },
        { value: freeCount, label: 'Free', tone: 'amber' },
        { value: subjects.length, label: 'Subjects', tone: 'gray' }
      ]}
    >
      <div id="subject-filter" className="row" style={{ gap: 8 }}>
        <button className={`btn ${subject ? 'light' : ''}`} style={{ padding: '7px 14px', fontSize: 13 }} onClick={() => setSubject('')}>
          All
        </button>
        {subjects.map((s) => (
          <button
            key={s.id}
            className={`btn ${subject === s.slug ? '' : 'light'}`}
            style={{ padding: '7px 14px', fontSize: 13 }}
            onClick={() => setSubject(s.slug)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div id="sim-list">
        {loading ? (
          <LoadingScreen label="Loading simulations" />
        ) : shown.length === 0 ? (
          <div className="card" style={{ marginBottom: 0 }}>
            <p className="muted" style={{ margin: 0 }}>No simulations here yet.</p>
          </div>
        ) : (
          <div className="sim-card-grid">
            {shown.map((s) => {
              const initials = (s.creator?.name || 'I')
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((n) => n[0]?.toUpperCase() || '')
                .join('');
              return (
                <Link key={s.id} href={`/simulations/${s.id}`} className="sim-card">
                  <div className="sim-card-head">
                    <span className="sim-card-subject">{s.subject.name}</span>
                    {s.isFree && <span className="sim-card-free">Free</span>}
                  </div>
                  <h3 className="sim-card-title">{s.title}</h3>
                  <p className="sim-card-desc">{s.description}</p>
                  <div className="sim-card-foot">
                    <div className="sim-card-author">
                      <span className="sim-card-avatar" aria-hidden="true">{initials}</span>
                      <span>{s.creator.name}</span>
                    </div>
                    <span className="sim-card-cta">
                      Open <span className="sim-card-arrow" aria-hidden="true">→</span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* My Submission History */}
      {myHistory.submitted.length > 0 && (
        <div className="card scroll" style={{ marginBottom: 0 }}>
          <h3 style={{ marginBottom: 10 }}>My Submission History ({myHistory.submitted.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Simulation</th>
                <th>Attempt</th>
                <th>Submitted To</th>
                <th>Auto-Score</th>
                <th>Status</th>
                <th>Date</th>
                <th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {myHistory.submitted.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/simulations/${r.simulation?.id}`} style={{ fontWeight: 600 }}>
                      {r.simulation?.title || 'Simulation'}
                    </Link>
                  </td>
                  <td>#{r.attemptNumber || 1}</td>
                  <td>{r.recipientName || r.recipientEmail || 'Lecturer'}</td>
                  <td>{r.state?.testResult?.scoreText || `${r.autoCorrect}/${r.autoTotal}`}</td>
                  <td>
                    <span className={`tag ${r.status === 'GRADED' ? 'good' : 'gold'}`}>
                      {r.status === 'GRADED' ? `${r.score}/100` : 'Submitted'}
                    </span>
                  </td>
                  <td>{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn light"
                      style={{ padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                      onClick={() => openRunPdf(() => api(`/simulations/runs/${r.id}`))}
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

      {/* Submissions Sent to Me (as a Colleague or Lecturer) */}
      {myHistory.received.length > 0 && (
        <div className="card scroll" style={{ marginBottom: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Submitted to Me ({myHistory.received.length})</h3>
            <button
              type="button"
              className="btn danger"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={async () => {
                if (!confirm(`Clear all ${myHistory.received.length} items from "Submitted to Me"?`)) return;
                await api('/simulations/received', { method: 'DELETE' });
                setMyHistory((prev) => ({ ...prev, received: [] }));
              }}
            >
              Clear All
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>From</th>
                <th>Student ID</th>
                <th>Simulation</th>
                <th>Score</th>
                <th>Date</th>
                <th>PDF / Actions</th>
              </tr>
            </thead>
            <tbody>
              {myHistory.received.map((r) => (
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
                          setMyHistory((prev) => ({
                            ...prev,
                            received: prev.received.filter((item) => item.id !== r.id)
                          }));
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
    <Protected>
      <List />
    </Protected>
  );
}
