'use client';

import { useMemo, useState } from 'react';
import TextToSpeech from './TextToSpeech';

/**
 * Highlight currency amounts (GH₵, £, $) and percentages inside a paragraph
 * so key case figures stand out visually while reading.
 */
function renderHighlightedText(text) {
  const parts = String(text || '').split(/(GH₵[\d,]+(?:\.\d+)?[mk]?|£[\d,]+(?:\.\d+)?[mk]?|\$[\d,]+(?:\.\d+)?[mk]?|\b\d+(?:\.\d+)?%)/gi);
  return parts.map((part, idx) => {
    if (/^(GH₵|£|\$)\d|^\d+(?:\.\d+)?%$/i.test(part)) {
      return (
        <span key={idx} className="sb-case-metric">
          {part}
        </span>
      );
    }
    return part;
  });
}

export default function CaseBriefingCard({
  title,
  description,
  intro,
  documents = [],
  feedback,
  onDownloadDoc,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const paragraphs = useMemo(() => {
    return String(intro || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [intro]);

  const wordCount = useMemo(() => {
    const full = [description, intro].filter(Boolean).join(' ').trim();
    return full ? full.split(/\s+/).length : 0;
  }, [description, intro]);

  const readMins = Math.max(1, Math.ceil(wordCount / 190));

  if (!description && !paragraphs.length && !documents.length && !feedback) {
    return null;
  }

  return (
    <div className="card sb-case-dossier" style={{ marginBottom: 0, padding: 0, overflow: 'hidden' }}>
      {/* Executive Dossier Header */}
      <div className="sb-case-header">
        <div>
          <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 4 }}>
            <span className="sb-case-badge">📁 EXECUTIVE CASE BRIEFING</span>
            {wordCount > 0 && (
              <span className="sb-case-meta">
                ⏱ ~{readMins} min read · {paragraphs.length || 1} {paragraphs.length === 1 ? 'section' : 'sections'}
              </span>
            )}
          </div>
          {title && <h3 style={{ margin: 0, color: '#fff', fontSize: 18 }}>{title}</h3>}
        </div>
        <button
          type="button"
          className="sb-hud-btn"
          onClick={() => setCollapsed((v) => !v)}
          style={{ flexShrink: 0 }}
        >
          {collapsed ? '▸ Expand Case' : '▾ Collapse Case'}
        </button>
      </div>

      {!collapsed && (
        <div className="sb-case-body">
          {/* Audio Player */}
          {(description || intro) && (
            <div style={{ marginBottom: 14 }}>
              <TextToSpeech
                text={[title, description, intro].filter(Boolean).join('\n\n')}
                label="Listen to Case Study"
              />
            </div>
          )}

          {/* Lead-in Summary */}
          {description && (
            <div className="sb-case-lead">
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#1b4d2e', marginBottom: 4 }}>
                Case Overview
              </div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: 'var(--ink)' }}>
                {renderHighlightedText(description)}
              </p>
            </div>
          )}

          {/* Structured Animated Case Paragraphs */}
          {paragraphs.length > 0 && (
            <div className="sb-case-sections">
              {paragraphs.map((para, idx) => {
                const lines = para.split('\n');
                const firstLine = lines[0]?.trim() || '';
                const hasHeading =
                  lines.length > 1 &&
                  firstLine.length <= 75 &&
                  (/^[A-Z0-9][^.!?]{2,70}:?$/.test(firstLine) || firstLine.endsWith(':'));

                return (
                  <div
                    key={idx}
                    className="sb-case-section"
                    style={{ animationDelay: `${Math.min(idx * 55, 330)}ms` }}
                  >
                    {paragraphs.length > 1 && (
                      <div className="sb-case-num">{String(idx + 1).padStart(2, '0')}</div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {hasHeading ? (
                        <>
                          <div className="sb-case-heading">{firstLine.replace(/:$/, '')}</div>
                          <p style={{ margin: 0, lineHeight: 1.72, whiteSpace: 'pre-line', fontSize: 14.2 }}>
                            {renderHighlightedText(lines.slice(1).join('\n').trim())}
                          </p>
                        </>
                      ) : (
                        <p style={{ margin: 0, lineHeight: 1.72, whiteSpace: 'pre-line', fontSize: 14.2 }}>
                          {renderHighlightedText(para)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Attached Case Documents */}
          {documents.length > 0 && (
            <div className="sb-case-docs">
              <span className="muted" style={{ fontSize: 12, fontWeight: 700, marginRight: 6 }}>
                Attached Files:
              </span>
              {documents.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="btn light"
                  style={{ fontSize: 12.5, padding: '6px 12px' }}
                  onClick={() => onDownloadDoc?.(d)}
                >
                  📄 {d.filename}
                </button>
              ))}
            </div>
          )}

          {/* Lecturer Feedback */}
          {feedback && (
            <div className="sb-case-feedback">
              <b>Lecturer Feedback:</b> {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
