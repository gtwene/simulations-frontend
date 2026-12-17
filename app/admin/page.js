'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Protected, LoadingScreen } from '@/components/Chrome';
import DashboardShell from '@/components/DashboardShell';
import { openRunPdf } from '@/lib/solutionsPdf';

function Admin() {
  const { user: currentUser } = useAuth();
  const [settings, setSettings] = useState(null);
  const [creators, setCreators] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [gradedTests, setGradedTests] = useState([]);
  const [q, setQ] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [distQuarter, setDistQuarter] = useState('1');
  const [distName, setDistName] = useState('');
  const [distActs, setDistActs] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    api('/platform/settings').then((d) => setSettings(d.settings));
    api('/platform/creators').then((d) => setCreators(d.creators));
    api('/platform/subjects').then((d) => setSubjects(d.subjects));
    api('/platform/graded-tests').then((d) => setGradedTests(d.runs || [])).catch(() => {});
  };
  const loadUsers = (query = q) =>
    api(`/platform/users?q=${encodeURIComponent(query)}`).then((d) => setUsers(d.users));

  useEffect(() => {
    load();
    loadUsers('');
  }, []);

  const saveSettings = async (patch) => {
    const d = await api('/platform/settings', { method: 'PUT', body: patch });
    setSettings(d.settings);
    setMsg('Saved ✓');
    setTimeout(() => setMsg(''), 1500);
  };
  const setCreator = async (id, patch) => {
    await api(`/platform/creators/${id}`, { method: 'PUT', body: patch });
    load();
  };
  const addSubject = async () => {
    if (!newSubject.trim()) return;
    try {
      await api('/platform/subjects', { method: 'POST', body: { name: newSubject } });
      setNewSubject('');
      load();
    } catch (e) {
      setMsg(e.message);
    }
  };
  const delSubject = async (id) => {
    try {
      await api(`/platform/subjects/${id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setMsg(e.message);
    }
  };
  const setSub = async (u, active) => {
    await api(`/platform/users/${u.id}/subscription`, { method: 'PUT', body: { active } });
    loadUsers();
  };
  const allowRetake = async (run) => {
    await api(`/simulations/runs/${run.id}/allow-retake`, { method: 'PUT' });
    setMsg('Retake unlocked ✓');
    setTimeout(() => setMsg(''), 1800);
    load();
  };
  const deleteGradedTest = async (run) => {
    const who = run.studentName || run.user?.name || 'this student';
    if (!confirm(`Delete this Graded Test by ${who}? They will be able to submit again. This cannot be undone.`)) return;
    await api(`/simulations/runs/${run.id}`, { method: 'DELETE' });
    setMsg('Graded Test deleted ✓');
    setTimeout(() => setMsg(''), 1800);
    load();
  };
  const deleteUser = async (u) => {
    if (!confirm(`Permanently delete user "${u.name}" (${u.email})? Their submissions will also be removed. This cannot be undone.`)) return;
    try {
      await api(`/platform/users/${u.id}`, { method: 'DELETE' });
      setMsg('User deleted ✓');
      setTimeout(() => setMsg(''), 1800);
      load();
      loadUsers();
    } catch (e) {
      setMsg(e.message);
    }
  };

  if (!settings) return <LoadingScreen fullScreen label="Loading Admin Dashboard" />;

  const paid = settings.mode === 'PAID';
  const pendingCreators = creators.filter((c) => c.creatorStatus === 'PENDING').length;
  const approvedCreators = creators.filter((c) => c.creatorStatus === 'APPROVED').length;
  const totalSims = subjects.reduce((acc, s) => acc + (s._count?.simulations || 0), 0);
  const approvalPct = creators.length ? Math.round((approvedCreators / creators.length) * 100) : 100;

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle="Platform mode, creator approvals, subjects & user access"
      searchValue={q}
      onSearchChange={(val) => {
        setQ(val);
        loadUsers(val);
      }}
      searchPlaceholder="Search users by name or email…"
      headerActions={
        <div className="row" style={{ gap: 8 }}>
          <Link href="/creator" className="btn light" style={{ padding: '8px 14px', fontSize: 13 }}>
            Manage Simulations
          </Link>
          <Link href="/creator/new" className="btn accent" style={{ padding: '8px 14px', fontSize: 13 }}>
            + Create New Simulation
          </Link>
        </div>
      }
      kpis={[
        {
          label: 'Creators',
          sub: 'All registered',
          value: creators.length,
          badge: `${approvedCreators} approved`,
          foot: `${pendingCreators} pending review`,
          color: '#2563eb',
          bg: '#eff6ff',
          icon: '👥'
        },
        {
          label: 'Subjects',
          sub: 'Curriculum areas',
          value: subjects.length,
          badge: `${totalSims} sims`,
          foot: `Mode: ${paid ? 'PAID' : 'FREE'}`,
          color: '#06b6d4',
          bg: '#ecfeff',
          icon: '📚'
        },
        {
          label: 'Platform Users',
          sub: 'Directory',
          value: users.length,
          badge: `${settings.billingDays}d cycle`,
          badgeTone: 'muted',
          foot: `GH₵${settings.priceGhs} fee`,
          color: '#94a3b8',
          bg: '#f1f5f9',
          icon: '🛡'
        }
      ]}
      ring={{
        label: 'Approved',
        percent: approvalPct,
        displayValue: `${approvalPct}%`,
        sub: 'Creators',
        color: '#10b981'
      }}
      rightStats={[
        { value: creators.length, label: 'Creators', tone: 'blue' },
        { value: pendingCreators, label: 'Pending', tone: 'amber' },
        { value: subjects.length, label: 'Subjects', tone: 'gray' }
      ]}
    >
      {msg && <p className="ok" style={{ margin: 0 }}>{msg}</p>}

      <div id="mode" className="card" style={{ marginBottom: 0 }}>
        <h3>Platform mode</h3>
        <p style={{ marginTop: 4 }}>
          Currently <span className={`tag ${paid ? 'gold' : 'good'}`}>{paid ? 'PAID' : 'FREE'}</span>
        </p>
        <p className="muted" style={{ fontSize: 13 }}>
          FREE: every signed-in user can play everything. PAID: students need an active subscription, except simulations marked “always free”.
        </p>
        <div className="row">
          <button className={`btn ${paid ? 'light' : ''}`} onClick={() => saveSettings({ mode: 'FREE' })}>
            Switch to FREE
          </button>
          <button className={`btn ${paid ? '' : 'light'}`} onClick={() => saveSettings({ mode: 'PAID' })}>
            Switch to PAID
          </button>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <div>
            <label>Price (GH₵)</label>
            <input type="number" defaultValue={settings.priceGhs} onBlur={(e) => saveSettings({ priceGhs: e.target.value })} />
          </div>
          <div>
            <label>Access period (days)</label>
            <input type="number" defaultValue={settings.billingDays} onBlur={(e) => saveSettings({ billingDays: e.target.value })} />
          </div>
          <div>
            <label>Default Graded Test Timer (minutes)</label>
            <input
              type="number"
              min={1}
              max={240}
              defaultValue={settings.defaultTestDurationMins ?? 30}
              onBlur={(e) => saveSettings({ defaultTestDurationMins: e.target.value })}
            />
          </div>
          <div>
            <label>Decision Game Max Quarters</label>
            <input
              type="number"
              min={1}
              max={20}
              defaultValue={settings.defaultMaxRounds ?? 5}
              onBlur={(e) => saveSettings({ defaultMaxRounds: e.target.value })}
            />
          </div>
        </div>

        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>Instructor Approval Gate</h3>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {settings.requireInstructorApproval
                  ? 'ON: New instructors must be approved by an admin before creating simulations.'
                  : 'OFF: New instructors are approved automatically on sign-up.'}
              </p>
            </div>
            <button
              type="button"
              className={`btn ${settings.requireInstructorApproval ? '' : 'light'}`}
              onClick={() => saveSettings({ requireInstructorApproval: !settings.requireInstructorApproval })}
            >
              {settings.requireInstructorApproval ? 'Approval Required: ON' : 'Approval Required: OFF'}
            </button>
          </div>
        </div>
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>Decision Gaming — Distractor Marketing Elements</h3>
          <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
            Add confusing / non-marketing elements to mix with the real Marketing Elements in Basic · Level 2 so students must identify the correct ones.
          </p>
          <div className="row" style={{ gap: 8, marginBottom: 10 }}>
            <select
              value={distQuarter}
              onChange={(e) => setDistQuarter(e.target.value)}
              style={{ width: 140 }}
            >
              <option value="1">Quarter 1 (4Ps)</option>
              <option value="2">Quarter 2 (4Cs)</option>
              <option value="3">Quarter 3</option>
              <option value="4">Quarter 4</option>
              <option value="ALL">All Quarters</option>
            </select>
            <input
              className="grow"
              placeholder="Distractor element e.g. Payroll Tax Audit"
              value={distName}
              onChange={(e) => setDistName(e.target.value)}
            />
            <input
              className="grow"
              placeholder="Activities (comma-separated, optional)"
              value={distActs}
              onChange={(e) => setDistActs(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              onClick={async () => {
                if (!distName.trim()) return;
                const current = Array.isArray(settings.distractorElements) ? settings.distractorElements : [];
                const next = [
                  ...current,
                  {
                    id: `adm_${Date.now()}`,
                    quarter: distQuarter,
                    element: distName.trim(),
                    activities: distActs.split(',').map((s) => s.trim()).filter(Boolean),
                  },
                ];
                await saveSettings({ distractorElements: next });
                setDistName('');
                setDistActs('');
              }}
            >
              + Add Distractor
            </button>
          </div>
          {Array.isArray(settings.distractorElements) && settings.distractorElements.length > 0 && (
            <div className="row" style={{ gap: 6 }}>
              {settings.distractorElements.map((d) => (
                <span key={d.id} className="tag gold" style={{ textTransform: 'none', letterSpacing: 0 }}>
                  {d.quarter === 'ALL' ? 'All' : `Q${d.quarter}`}: {d.element}
                  <a
                    style={{ cursor: 'pointer', marginLeft: 6 }}
                    onClick={() => {
                      const next = settings.distractorElements.filter((x) => x.id !== d.id);
                      saveSettings({ distractorElements: next });
                    }}
                  >
                    ✕
                  </a>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div id="creators" className="card scroll" style={{ marginBottom: 0 }}>
        <h3>Creators</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Timer Control</th>
              <th>Sims</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {creators.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b></td>
                <td>{c.email}</td>
                <td>
                  <span className={`tag ${c.creatorStatus === 'APPROVED' ? 'good' : c.creatorStatus === 'REJECTED' ? 'bad' : 'gold'}`}>
                    {c.creatorStatus}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className={`btn ${c.canManageTestTimer ? '' : 'light'}`}
                    style={{ padding: '5px 10px', fontSize: 11 }}
                    onClick={() => setCreator(c.id, { canManageTestTimer: !c.canManageTestTimer })}
                    title="Delegate Graded Test timer regulation to this Lecturer"
                  >
                    {c.canManageTestTimer ? 'Delegated ✓' : 'Admin Only'}
                  </button>
                </td>
                <td>{c._count.simulations}</td>
                <td className="row">
                  {c.creatorStatus !== 'APPROVED' && (
                    <button className="btn" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setCreator(c.id, { status: 'APPROVED' })}>
                      Approve
                    </button>
                  )}
                  {c.creatorStatus !== 'REJECTED' && (
                    <button className="btn danger" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setCreator(c.id, { status: 'REJECTED' })}>
                      Reject
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {creators.length === 0 && <p className="muted">No creators yet.</p>}
      </div>

      <div id="subjects" className="card" style={{ marginBottom: 0 }}>
        <h3>Subjects</h3>
        <div className="row">
          {subjects.map((s) => (
            <span key={s.id} className="tag">
              {s.name} ({s._count.simulations}){' '}
              <a style={{ cursor: 'pointer', marginLeft: 4 }} onClick={() => delSubject(s.id)}>
                ✕
              </a>
            </span>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <input
            className="grow"
            placeholder="New subject e.g. Auditing"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
          />
          <button className="btn" onClick={addSubject}>
            Add subject
          </button>
        </div>
      </div>

      <div id="graded-tests" className="card scroll" style={{ marginBottom: 0 }}>
        <h3>Student Graded Tests ({gradedTests.length})</h3>
        <p className="muted" style={{ fontSize: 13, marginTop: -4, marginBottom: 12 }}>
          Delete a student&apos;s Graded Test submission to clear their attempt and allow them to submit again, or unlock a retake.
        </p>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Student ID</th>
              <th>Simulation</th>
              <th>Score</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {gradedTests.map((r) => {
              const isLocked = r.testLocked && !r.allowRetake;
              return (
                <tr key={r.id}>
                  <td>
                    <b>{r.studentName || r.user?.name}</b>
                    <br />
                    <small className="muted">{r.user?.email}</small>
                  </td>
                  <td>{r.studentId || '—'}</td>
                  <td>{r.simulation?.title || 'Simulation'}</td>
                  <td><b>{r.state?.testResult?.scoreText || `${r.score ?? 0}%`}</b></td>
                  <td>{r.submittedAt ? new Date(r.submittedAt).toLocaleString() : '—'}</td>
                  <td>
                    <span className={`tag ${isLocked ? 'bad' : 'good'}`}>
                      {isLocked ? 'Locked' : 'Retake Open'}
                    </span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn light"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => openRunPdf(() => api(`/simulations/runs/${r.id}`))}
                      >
                        📄 View PDF
                      </button>
                      {isLocked && (
                        <button
                          type="button"
                          className="btn light"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => allowRetake(r)}
                        >
                          Unlock
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn danger"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => deleteGradedTest(r)}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {gradedTests.length === 0 && <p className="muted">No Graded Test submissions yet.</p>}
      </div>

      <div id="users" className="card scroll" style={{ marginBottom: 0 }}>
        <h3>Users &amp; paid access</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Paid access</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><b>{u.name}</b></td>
                <td>{u.email}</td>
                <td><span className="tag">{u.role}</span></td>
                <td>{u.subscriptionActive ? `Until ${u.subscriptionEndsAt ? new Date(u.subscriptionEndsAt).toLocaleDateString() : '—'}` : 'No'}</td>
                <td>
                  <div className="row" style={{ gap: 6 }}>
                    {u.role === 'STUDENT' &&
                      (u.subscriptionActive ? (
                        <button className="btn danger" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setSub(u, false)}>
                          Revoke
                        </button>
                      ) : (
                        <button className="btn light" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setSub(u, true)}>
                          Grant access
                        </button>
                      ))}
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        className="btn danger"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => deleteUser(u)}
                      >
                        🗑 Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
export default function Page() {
  return (
    <Protected roles={['ADMIN']}>
      <Admin />
    </Protected>
  );
}
