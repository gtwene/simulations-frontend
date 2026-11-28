'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Protected } from '@/components/Chrome';
import DashboardShell from '@/components/DashboardShell';

function List() {
  const [subjects, setSubjects] = useState([]);
  const [sims, setSims] = useState([]);
  const [subject, setSubject] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSubject(new URLSearchParams(window.location.search).get('subject') || '');
    api('/platform/subjects').then((d) => setSubjects(d.subjects));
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
          <p className="muted">Loading…</p>
        ) : shown.length === 0 ? (
          <div className="card" style={{ marginBottom: 0 }}>
            <p className="muted" style={{ margin: 0 }}>No simulations here yet.</p>
          </div>
        ) : (
          <div className="grid">
            {shown.map((s) => (
              <Link key={s.id} href={`/simulations/${s.id}`} className="card card-hover" style={{ marginBottom: 0 }}>
                <div style={{ marginBottom: 8 }}>
                  <span className="tag">{s.subject.name}</span>
                  {s.isFree && <span className="tag good">Free</span>}
                </div>
                <h3>{s.title}</h3>
                <p className="muted" style={{ fontSize: 13 }}>{s.description}</p>
                <small className="muted">by {s.creator.name}</small>
              </Link>
            ))}
          </div>
        )}
      </div>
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
