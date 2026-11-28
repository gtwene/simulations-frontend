'use client';

export default function AuditBrief({ brief }) {
  if (!brief) return null;
  const grid = brief.dataGrid || [];

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <span className="tag gold">Case Brief</span>
          {brief.companyName && <span className="tag">{brief.companyName}</span>}
          {brief.industry && <span className="tag">{brief.industry}</span>}
          <h3 style={{ marginTop: 8 }}>{brief.title || 'Marketing Audit Brief'}</h3>
          {brief.description && <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{brief.description}</p>}
        </div>
        <span className="tag" style={{ marginRight: 0 }}>Unassisted Mode</span>
      </div>

      {grid.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
            gap: 10,
            padding: 14,
            borderRadius: 14,
            background: '#fbf7ec',
            border: '1px solid var(--line)',
            marginTop: 12
          }}
        >
          {grid.map((item, idx) => (
            <div key={idx} style={{ minWidth: 0 }}>
              <div
                className="muted"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '.04em',
                  marginBottom: 2
                }}
              >
                {item.label}
              </div>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--forest)' }}>{item.value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
