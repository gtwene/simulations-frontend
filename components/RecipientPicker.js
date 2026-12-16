'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export default function RecipientPicker({
  simCreatorName = 'Lecturer',
  recipients = { instructors: [], colleagues: [] },
  onRecipientsUpdate,
  sid,
  setSid,
}) {
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [showManualEmail, setShowManualEmail] = useState(false);

  const selectedIds = Array.isArray(sid.recipientIds) ? sid.recipientIds : [];
  const activeList =
    sid.recipientMode === 'instructor'
      ? recipients.instructors || []
      : sid.recipientMode === 'colleague'
      ? recipients.colleagues || []
      : [];

  const allKnown = [...(recipients.instructors || []), ...(recipients.colleagues || [])];
  const filtered = searchText.trim()
    ? activeList.filter((u) => String(u.name || '').toLowerCase().includes(searchText.trim().toLowerCase()))
    : activeList;

  const toggleId = (id) => {
    const exists = selectedIds.includes(id);
    const next = exists ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    setSid({
      ...sid,
      recipientIds: next,
      recipientId: next[0] || '',
      recipientEmail: '',
    });
  };

  const runServerSearch = async () => {
    setSearching(true);
    try {
      const d = await api(`/simulations/recipients?q=${encodeURIComponent(searchText.trim())}`);
      if (d && onRecipientsUpdate) onRecipientsUpdate(d);
    } catch {} finally {
      setSearching(false);
    }
  };

  const switchMode = (mode) => {
    setSearchText('');
    setShowManualEmail(false);
    setSid({
      ...sid,
      recipientMode: mode,
      recipientId: '',
      recipientIds: [],
      recipientEmail: '',
    });
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ marginTop: 4 }}>Submit to</label>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}>
        <button
          type="button"
          className={`btn ${sid.recipientMode === 'creator' ? '' : 'light'}`}
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => switchMode('creator')}
        >
          Course Lecturer ({simCreatorName})
        </button>
        <button
          type="button"
          className={`btn ${sid.recipientMode === 'instructor' ? '' : 'light'}`}
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => switchMode('instructor')}
        >
          Choose Lecturer(s)
        </button>
        <button
          type="button"
          className={`btn ${sid.recipientMode === 'colleague' ? '' : 'light'}`}
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => switchMode('colleague')}
        >
          Send to Colleague(s)
        </button>
      </div>

      {(sid.recipientMode === 'instructor' || sid.recipientMode === 'colleague') && (
        <div
          style={{
            border: '1px solid var(--line)',
            borderRadius: 12,
            padding: 12,
            background: 'var(--surface-muted)',
          }}
        >
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
              {sid.recipientMode === 'instructor'
                ? 'Select one or more lecturers'
                : 'Select one or more colleagues'}
            </span>
            <span className="tag good" style={{ fontSize: 11, marginRight: 0 }}>
              {selectedIds.length} selected
            </span>
          </div>

          {/* Search input + Search button */}
          <div className="row" style={{ gap: 6, marginBottom: 10 }}>
            <input
              type="search"
              className="grow"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runServerSearch();
                }
              }}
              placeholder="Search by name…"
              style={{ padding: '7px 10px', fontSize: 13 }}
            />
            <button
              type="button"
              className="btn accent"
              style={{ padding: '7px 14px', fontSize: 12.5, whiteSpace: 'nowrap' }}
              disabled={searching}
              onClick={runServerSearch}
            >
              {searching ? 'Searching…' : '🔍 Search'}
            </button>
          </div>

          {/* Selected people chips */}
          {selectedIds.length > 0 && (
            <div className="row" style={{ gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
              {selectedIds.map((id) => {
                const person = allKnown.find((u) => u.id === id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleId(id)}
                    className="btn light"
                    style={{
                      padding: '4px 10px',
                      fontSize: 12,
                      borderColor: '#1b4d2e',
                      background: 'rgba(105, 158, 52, 0.14)',
                    }}
                    title="Click to remove"
                  >
                    ✓ {person?.name || 'Selected'} ✕
                  </button>
                );
              })}
              <button
                type="button"
                className="btn light"
                style={{ padding: '4px 9px', fontSize: 11.5 }}
                onClick={() => setSid({ ...sid, recipientIds: [], recipientId: '' })}
              >
                Clear all
              </button>
            </div>
          )}

          {/* Multi-select checklist (names only — no emails shown) */}
          <div
            style={{
              maxHeight: 210,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              paddingRight: 2,
            }}
          >
            {filtered.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5, textAlign: 'center', padding: '14px 8px' }}>
                No matching names found.
              </div>
            ) : (
              filtered.map((person) => {
                const checked = selectedIds.includes(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => toggleId(person.id)}
                    className={`acpl-tile ${checked ? 'is-on' : ''}`}
                    style={{ padding: '8px 11px' }}
                    aria-pressed={checked}
                  >
                    <span className="acpl-tile-box" aria-hidden="true">{checked ? '✓' : ''}</span>
                    <span style={{ flex: 1 }}>{person.name}</span>
                  </button>
                );
              })
            )}
          </div>

          {sid.recipientMode === 'colleague' && (
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn light"
                style={{ padding: '4px 10px', fontSize: 11.5 }}
                onClick={() => setShowManualEmail((v) => !v)}
              >
                {showManualEmail ? 'Hide manual email' : '+ Enter colleague email manually'}
              </button>
              {showManualEmail && (
                <div style={{ marginTop: 8 }}>
                  <input
                    type="email"
                    value={sid.recipientEmail}
                    onChange={(e) => setSid({ ...sid, recipientEmail: e.target.value })}
                    placeholder="colleague@university.edu"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
