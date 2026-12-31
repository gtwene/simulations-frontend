'use client';

import { useEffect, useState } from 'react';
import DecisionGame from './DecisionGame';
import AcplGame from './AcplGame';
import SheffieldDecisionGame from './SheffieldDecisionGame';
import AdvocacyDecisionGame from './AdvocacyDecisionGame';
import { initialAcplState } from '../lib/acplEngine';

const DEFAULT_TIERS = [
  {
    key: 'basic',
    name: 'Basic',
    tagline: 'Foundations of marketing decision-making',
    levels: [
      { n: 1, title: 'Level 1', sub: 'Marketing Budget Strategy', ready: true },
      { n: 2, title: 'Level 2', sub: 'ACPL Four-Quarter Simulation (4Ps → 4Cs → CLV)', ready: true },
    ],
  },
  {
    key: 'intermediate',
    name: 'Intermediate',
    tagline: 'Deeper analytics and competitive dynamics',
    levels: [{ n: 1, title: 'Level 1', sub: 'Coming soon', ready: false }],
  },
  {
    key: 'expert',
    name: 'Expert',
    tagline: 'Strategic portfolio mastery',
    levels: [{ n: 1, title: 'Level 1', sub: 'Coming soon', ready: false }],
  },
];

const toTierKey = (t) => {
  const s = String(t || '').toLowerCase();
  if (s === 'expert') return 'expert';
  if (s === 'intermediate') return 'intermediate';
  return 'basic';
};

export default function DecisionGamingHub({
  simulationId = '',
  value,
  onChange,
  readOnly = false,
  maxRounds = 5,
  distractorElements = [],
  workings = {},
  onOpenWorkbench,
  onOpenCalculator,
  simTitle = 'Strategic Decision Game',
  studentName = '',
  studentId = '',
  simTier = '',
  customDecisionGame = null,
}) {
  const preferredTier = toTierKey(customDecisionGame?.tier || simTier);
  const [tierKey, setTierKey] = useState(preferredTier);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    if (customDecisionGame?.tier || simTier) {
      setTierKey(toTierKey(customDecisionGame?.tier || simTier));
      setLevel(1);
    }
  }, [customDecisionGame?.tier, simTier]);

  const tiers = customDecisionGame
    ? DEFAULT_TIERS.map((t) =>
        t.key === preferredTier
          ? {
              ...t,
              tagline: customDecisionGame.tagline || t.tagline,
              levels: [
                {
                  n: 1,
                  title: customDecisionGame.title || `${t.name} Decision Simulation`,
                  sub: customDecisionGame.tagline || simTitle,
                  ready: true,
                },
              ],
            }
          : {
              ...t,
              levels: [{ n: 1, title: 'Level 1', sub: `Configured for ${preferredTier.toUpperCase()} tier`, ready: false }],
            }
      )
    : DEFAULT_TIERS;

  const tier = tiers.find((t) => t.key === tierKey) || tiers[0];
  const activeLevel = tier.levels.find((l) => l.n === level) || tier.levels[0];

  // Level 1 (or custom simulation) state lives at the root of `value`; Level 2 (ACPL) is namespaced under `value.acpl`
  const acplValue = value?.acpl || initialAcplState();

  const handleLevel1Change = (next) => {
    if (onChange) onChange({ ...next, acpl: value?.acpl });
  };
  const handleAcplChange = (nextAcpl) => {
    if (onChange) onChange({ ...(value || {}), acpl: nextAcpl });
  };

  const pickTier = (k) => {
    setTierKey(k);
    setLevel(1);
  };

  const isAdvocacy = customDecisionGame?.gameType === 'sheffield_advocacy';
  const isSheffield = !isAdvocacy && (customDecisionGame?.gameType === 'sheffield_baobab' || simTitle?.toLowerCase().includes('sheffield brew'));

  return (
    <div>
      <div className="card" style={{ paddingBottom: 14 }}>
        <span className="tag">Decision Gaming</span>
        <h3 style={{ margin: '6px 0 4px' }}>Choose Your Tier &amp; Level</h3>
        <p className="muted" style={{ margin: '0 0 12px', fontSize: 13 }}>{tier.tagline}</p>

        <div className="row lab-tabs" style={{ marginBottom: 12 }}>
          {tiers.map((t) => (
            <button key={t.key} type="button" className={`btn ${tierKey === t.key ? '' : 'light'}`} onClick={() => pickTier(t.key)}>
              {t.name}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {tier.levels.map((l) => {
            const on = activeLevel.n === l.n;
            const isAdvocacy = customDecisionGame?.gameType === 'sheffield_advocacy';
  const isSheffield = !isAdvocacy && (customDecisionGame?.gameType === 'sheffield_baobab' || simTitle?.toLowerCase().includes('sheffield brew'));

  return (
              <button
                key={l.n}
                type="button"
                disabled={!l.ready}
                onClick={() => l.ready && setLevel(l.n)}
                className="sub dg-prog-card"
                style={{
                  marginTop: 0,
                  textAlign: 'left',
                  cursor: l.ready ? 'pointer' : 'not-allowed',
                  opacity: l.ready ? 1 : 0.55,
                  borderColor: on ? 'var(--accent)' : undefined,
                  boxShadow: on ? '0 0 0 3px rgba(37,99,235,0.16)' : undefined,
                  color: 'var(--ink)',
                }}
              >
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{tier.name} · {l.title}</b>
                  {on && l.ready && <span className="tag good" style={{ marginRight: 0 }}>Active</span>}
                  {!l.ready && <span className="tag gold" style={{ marginRight: 0 }}>Soon</span>}
                </div>
                <span className="muted" style={{ display: 'block', fontSize: 12.5, marginTop: 4 }}>{l.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {customDecisionGame && tierKey === preferredTier && (
        isAdvocacy ? (
          <AdvocacyDecisionGame
            value={value?.advocacy}
            onChange={(nextA) => onChange && onChange({ ...(value || {}), advocacy: nextA })}
            readOnly={readOnly}
            onOpenCalculator={onOpenCalculator}
            studentName={studentName}
            studentId={studentId}
            customConfig={customDecisionGame}
          />
        ) : isSheffield ? (
          <SheffieldDecisionGame
            value={value?.sheffield}
            onChange={(nextS) => onChange && onChange({ ...(value || {}), sheffield: nextS })}
            readOnly={readOnly}
            onOpenCalculator={onOpenCalculator}
            studentName={studentName}
            studentId={studentId}
            customConfig={customDecisionGame}
          />
        ) : (
          <DecisionGame
            value={value}
            onChange={handleLevel1Change}
            readOnly={readOnly}
            maxRounds={customDecisionGame.maxRounds || maxRounds}
            simTitle={customDecisionGame.title || simTitle}
            studentName={studentName}
            studentId={studentId}
            customConfig={customDecisionGame}
          />
        )
      )}

      {!customDecisionGame && tierKey === 'basic' && activeLevel.n === 1 && (
        <DecisionGame
          value={value}
          onChange={handleLevel1Change}
          readOnly={readOnly}
          maxRounds={maxRounds}
          simTitle={simTitle}
          studentName={studentName}
          studentId={studentId}
        />
      )}

      {!customDecisionGame && tierKey === 'basic' && activeLevel.n === 2 && (
        <AcplGame
          simulationId={simulationId}
          value={acplValue}
          onChange={handleAcplChange}
          readOnly={readOnly}
          maxQuarters={maxRounds}
          distractorElements={distractorElements}
          workings={workings}
          onOpenWorkbench={onOpenWorkbench}
          onOpenCalculator={onOpenCalculator}
          simTitle="Akwaaba Consumer Products Ltd. (ACPL) — Marketing Simulation"
          studentName={studentName}
          studentId={studentId}
        />
      )}

      {!(customDecisionGame ? tierKey === preferredTier : tierKey === 'basic') && (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <h3 style={{ marginBottom: 6 }}>{tier.name} tier is coming soon</h3>
          <p className="muted" style={{ margin: 0 }}>
            {customDecisionGame
              ? `This simulation is configured for the ${preferredTier.toUpperCase()} tier above.`
              : 'New levels are being prepared. Continue with Basic Level 1 or Level 2 in the meantime.'}
          </p>
        </div>
      )}
    </div>
  );
}
