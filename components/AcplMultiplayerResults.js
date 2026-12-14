'use client';

import { useState } from 'react';

const TEAM_COLORS = ['#1b4d2e', '#2563eb', '#d97706', '#7c3aed', '#0891b2', '#db2777'];

function DeltaArrow({ cur, prev, higherIsBetter = true }) {
  if (prev === undefined || prev === null) return null;
  const c = Number(cur);
  const p = Number(prev);
  if (!Number.isFinite(c) || !Number.isFinite(p) || Math.abs(c - p) < 1e-6) return null;
  const wentUp = c > p;
  const improved = higherIsBetter ? wentUp : !wentUp;
  return (
    <span
      title={`${improved ? 'Improved' : 'Declined'} from ${p.toLocaleString()}`}
      style={{
        marginLeft: 5,
        fontSize: 10.5,
        fontWeight: 800,
        color: improved ? '#16a34a' : '#dc2626',
      }}
      aria-label={improved ? 'Improved' : 'Declined'}
    >
      {wentUp ? '▲' : '▼'}
    </span>
  );
}

export default function AcplMultiplayerResults({ room }) {
  const teams = (room?.teams || []).filter((t) => t.userId || (t.roundsHistory && t.roundsHistory.length > 1));
  const maxCompletedRound = teams.reduce((mx, t) => {
    const rMax = (t.roundsHistory || []).reduce((m, r) => Math.max(m, r.round || 0), 0);
    return Math.max(mx, rMax);
  }, 0);

  const [viewRound, setViewRound] = useState(null);
  const q = viewRound && viewRound <= maxCompletedRound ? viewRound : maxCompletedRound;

  if (maxCompletedRound < 1 || teams.length === 0) return null;

  const rows = teams
    .map((t, idx) => {
      const snap = (t.roundsHistory || []).find((r) => r.round === q);
      const prev = (t.roundsHistory || []).find((r) => r.round === q - 1);
      return {
        team: t,
        color: TEAM_COLORS[idx % TEAM_COLORS.length],
        snap,
        prev,
      };
    })
    .filter((x) => x.snap)
    .sort((a, b) => (b.snap.netProfit || 0) - (a.snap.netProfit || 0));

  const totalPlayerShare = rows.reduce((s, r) => s + Number(r.snap.marketShare || 0), 0);
  const restShare = Math.max(0, Number((100 - totalPlayerShare).toFixed(1)));

  return (
    <div className="card" style={{ borderColor: '#699e34' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div>
          <span className="tag good">Live Multiplayer Results · Quarter {q} (Q{q})</span>
          <h3 style={{ margin: '6px 0 2px' }}>All Teams Performance Comparison</h3>
          <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
            Competitive shared-market results for all {rows.length} teams in Room <b>{room.code}</b>.
          </p>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {Array.from({ length: maxCompletedRound }, (_, i) => i + 1).map((rn) => (
            <button
              key={rn}
              type="button"
              className={`btn ${q === rn ? 'accent' : 'light'}`}
              style={{ padding: '5px 11px', fontSize: 12 }}
              onClick={() => setViewRound(rn)}
            >
              Q{rn}
            </button>
          ))}
        </div>
      </div>

      {/* Shared Market Share Visual Split */}
      <div style={{ marginBottom: 16 }}>
        <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
          Shared Market Share Breakdown (Q{q})
        </div>
        <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', background: 'var(--surface-muted)', border: '1px solid var(--line)' }}>
          {rows.map((r) => (
            <div
              key={r.team.slot}
              title={`${r.team.name}: ${r.snap.marketShare}%`}
              style={{
                width: `${Math.max(2, Number(r.snap.marketShare || 0))}%`,
                background: r.color,
                transition: 'width 0.4s ease',
              }}
            />
          ))}
        </div>
        <div className="row" style={{ gap: 12, marginTop: 8, flexWrap: 'wrap', fontSize: 12 }}>
          {rows.map((r) => (
            <span key={r.team.slot} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: r.color, display: 'inline-block' }} />
              {r.team.name}: <b>{r.snap.marketShare}%</b>
            </span>
          ))}
          {restShare > 0 && (
            <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--line)', display: 'inline-block' }} />
              Other Competitors: {restShare}%
            </span>
          )}
        </div>
      </div>

      {/* All-Teams Side-by-Side Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
              <th style={{ padding: '8px 10px' }}>Rank &amp; Team</th>
              <th style={{ padding: '8px 10px' }}>Net Profit</th>
              <th style={{ padding: '8px 10px' }}>Revenue</th>
              <th style={{ padding: '8px 10px' }}>Market Share</th>
              <th style={{ padding: '8px 10px' }}>Retention</th>
              <th style={{ padding: '8px 10px' }}>Defection</th>
              <th style={{ padding: '8px 10px' }}>AIPT</th>
              <th style={{ padding: '8px 10px' }}>Active Cust.</th>
              <th style={{ padding: '8px 10px' }}>New Cust.</th>
              <th style={{ padding: '8px 10px' }}>CAC</th>
              <th style={{ padding: '8px 10px' }}>CLV</th>
              <th style={{ padding: '8px 10px' }}>Budget</th>
              <th style={{ padding: '8px 10px' }}>Elements</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, rankIdx) => {
              const s = r.snap;
              const p = r.prev;
              return (
                <tr
                  key={r.team.slot}
                  style={{
                    borderBottom: '1px solid var(--line)',
                    background: r.team.isMine ? 'rgba(105, 158, 52, 0.09)' : undefined,
                  }}
                >
                  <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                    <div className="row" style={{ gap: 6, alignItems: 'center' }}>
                      <span style={{ fontWeight: 800 }}>
                        {rankIdx === 0 ? '🏆 #1' : `#${rankIdx + 1}`}
                      </span>
                      <i style={{ width: 8, height: 8, borderRadius: 99, background: r.color, display: 'inline-block' }} />
                      <b>{r.team.name}</b>
                      {r.team.isMine && (
                        <span className="tag good" style={{ fontSize: 10, padding: '1px 6px', marginRight: 0 }}>You</span>
                      )}
                    </div>
                    {r.team.userName && (
                      <div className="muted" style={{ fontSize: 11 }}>{r.team.userName}</div>
                    )}
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', fontWeight: 700, color: s.netProfit >= 0 ? 'var(--forest2)' : 'var(--bad)', whiteSpace: 'nowrap' }}>
                    GH₵{Number(s.netProfit || 0).toLocaleString()}
                    <DeltaArrow cur={s.netProfit} prev={p?.netProfit} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    GH₵{Number(s.revenue || 0).toLocaleString()}
                    <DeltaArrow cur={s.revenue} prev={p?.revenue} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {s.marketShare}%
                    <DeltaArrow cur={s.marketShare} prev={p?.marketShare} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {s.retentionRate}%
                    <DeltaArrow cur={s.retentionRate} prev={p?.retentionRate} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap', color: p && Number(s.defectionRate) < Number(p.defectionRate) ? 'var(--forest2)' : p && Number(s.defectionRate) > Number(p.defectionRate) ? 'var(--bad)' : undefined }}>
                    {s.defectionRate ?? 0}%
                    <DeltaArrow cur={s.defectionRate} prev={p?.defectionRate} higherIsBetter={false} />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap', color: p && Number(s.aipt) < Number(p.aipt) ? 'var(--forest2)' : p && Number(s.aipt) > Number(p.aipt) ? 'var(--bad)' : undefined }}>
                    {s.aipt ?? 0}d
                    <DeltaArrow cur={s.aipt} prev={p?.aipt} higherIsBetter={false} />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {Number(s.activeCustomers || 0).toLocaleString()}
                    <DeltaArrow cur={s.activeCustomers} prev={p?.activeCustomers} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {Number(s.newCustomers || 0).toLocaleString()}
                    <DeltaArrow cur={s.newCustomers} prev={p?.newCustomers} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    GH₵{s.cac}
                    <DeltaArrow cur={s.cac} prev={p?.cac} higherIsBetter={false} />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    GH₵{Number(s.clv || 0).toLocaleString()}
                    <DeltaArrow cur={s.clv} prev={p?.clv} higherIsBetter />
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    GH₵{Number(s.budget || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '9px 10px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {s.elementAudit ? (
                      <div>
                        <b>{s.elementAudit.elementScore}%</b>
                        {Array.isArray(s.elementAudit.selectedElements) && s.elementAudit.selectedElements.length > 0 && (
                          <div className="muted" style={{ fontFamily: 'inherit', fontSize: 10.5, whiteSpace: 'normal', maxWidth: 180 }}>
                            {s.elementAudit.selectedElements.join(', ')}
                          </div>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
