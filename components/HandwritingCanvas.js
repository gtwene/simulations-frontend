'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { beautifyMathPage } from '../lib/inkToText';

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 440;

const INK_COLORS = [
  { id: 'black', label: 'Black Ink', value: '#111827' },
  { id: 'blue', label: 'Blue Ink', value: '#1d4ed8' }
];

const PEN_WIDTHS = [
  { id: 'fine', label: 'Fine', value: 2.0 },
  { id: 'med', label: 'Medium', value: 3.2 }
];

const normalizePage = (p) => {
  if (Array.isArray(p)) return { strokes: p, text: '' };
  if (p && typeof p === 'object') {
    return {
      strokes: Array.isArray(p.strokes) ? p.strokes : [],
      text: typeof p.text === 'string' ? p.text : ''
    };
  }
  return { strokes: [], text: '' };
};

const normalizePages = (value) => {
  if (Array.isArray(value) && value.length > 0) {
    return value.map(normalizePage);
  }
  return [{ strokes: [], text: '' }];
};

const drawStroke = (ctx, stroke) => {
  if (!stroke) return;

  if (stroke.tool === 'line') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color || '#111827';
    ctx.lineWidth = stroke.width || 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(stroke.x1, stroke.y1);
    ctx.lineTo(stroke.x2, stroke.y2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'glyph') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = stroke.color || '#111827';
    ctx.font = `600 ${stroke.fontSize || 24}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = stroke.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stroke.text || '', stroke.x, stroke.y);
    ctx.restore();
    return;
  }

  const pts = stroke?.points;
  if (!pts || pts.length === 0) return;

  ctx.save();
  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color || '#111827';
    ctx.fillStyle = stroke.color || '#111827';
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const baseW = stroke.width || 2.4;

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, baseW / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    const pressure = pts[i].p && pts[i].p > 0 ? 0.6 + pts[i].p * 0.8 : 1;
    ctx.lineWidth = baseW * pressure;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
};

export default function HandwritingCanvas({
  pages: initialPages,
  onChange,
  readOnly = false
}) {
  const [pages, setPages] = useState(() => normalizePages(initialPages));
  const [pageIdx, setPageIdx] = useState(0);
  const [redoStacks, setRedoStacks] = useState({});
  const [convertBackups, setConvertBackups] = useState({});
  const [tool, setTool] = useState('type'); // 'type' | 'pen' | 'eraser'
  const [inkColor, setInkColor] = useState(INK_COLORS[0].value);
  const [penWidth, setPenWidth] = useState(PEN_WIDTHS[0].value);
  const [activeTextBox, setActiveTextBox] = useState(null); // { x, y, text, editIndex? }

  const canvasRef = useRef(null);
  const floatingInputRef = useRef(null);
  const activeStrokeRef = useRef(null);
  const isDrawingRef = useRef(false);

  // Sync when switching questions/targets
  useEffect(() => {
    const next = normalizePages(initialPages);
    setPages(next);
    setPageIdx(0);
    setRedoStacks({});
    setConvertBackups({});
    setActiveTextBox(null);
  }, [initialPages]);

  useEffect(() => {
    if (activeTextBox) {
      setTimeout(() => floatingInputRef.current?.focus(), 0);
    }
  }, [activeTextBox]);

  const currentPage = pages[pageIdx] || { strokes: [], text: '' };
  const currentStrokes = currentPage.strokes || [];
  const currentText = currentPage.text || '';
  const currentRedo = redoStacks[pageIdx] || [];
  const isEmptyPage = currentStrokes.length === 0 && !currentText.trim();

  const renderCanvas = useCallback((strokesToDraw, liveStroke = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const targetW = LOGICAL_WIDTH * dpr;
    const targetH = LOGICAL_HEIGHT * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    for (const s of strokesToDraw) {
      drawStroke(ctx, s);
    }
    if (liveStroke) {
      drawStroke(ctx, liveStroke);
    }
  }, []);

  useEffect(() => {
    renderCanvas(currentStrokes);
  }, [currentStrokes, pageIdx, renderCanvas]);

  const commitPages = (nextPages) => {
    setPages(nextPages);
    onChange?.(nextPages);
  };

  const commitActiveTextBox = (boxToCommit = activeTextBox) => {
    if (!boxToCommit) return;
    const trimmed = boxToCommit.text.trimEnd();
    setActiveTextBox(null);

    if (boxToCommit.editIndex !== undefined) {
      const nextStrokes = trimmed
        ? currentStrokes.map((s, idx) =>
            idx === boxToCommit.editIndex ? { ...s, text: trimmed } : s
          )
        : currentStrokes.filter((_, idx) => idx !== boxToCommit.editIndex);
      const nextPages = pages.map((pg, idx) =>
        idx === pageIdx ? { ...pg, strokes: nextStrokes } : pg
      );
      commitPages(nextPages);
      return;
    }

    if (!trimmed) return;
    const newGlyph = {
      tool: 'glyph',
      text: trimmed,
      x: Math.round(boxToCommit.x),
      y: Math.round(boxToCommit.y),
      fontSize: 18,
      align: 'left',
      color: inkColor
    };
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { ...pg, strokes: [...pg.strokes, newGlyph] } : pg
    );
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
    commitPages(nextPages);
  };

  const selectTool = (nextTool) => {
    if (activeTextBox) commitActiveTextBox();
    setTool(nextTool);
  };

  const handlePaperClickForType = (e) => {
    if (readOnly || tool !== 'type') return;
    if (e.target === floatingInputRef.current) return;

    if (activeTextBox) {
      commitActiveTextBox();
      return;
    }

    const pt = getLogicalPoint(e);
    // Check if user clicked on an existing glyph to edit it
    const hitIdx = [...currentStrokes].reverse().findIndex((s) => {
      if (s.tool !== 'glyph') return false;
      const fs = s.fontSize || 18;
      const approxW = Math.max(24, (s.text?.length || 1) * fs * 0.62);
      const minX = s.align === 'left' ? s.x - 6 : s.x - approxW / 2 - 6;
      const maxX = s.align === 'left' ? s.x + approxW + 6 : s.x + approxW / 2 + 6;
      return pt.x >= minX && pt.x <= maxX && Math.abs(pt.y - s.y) <= fs * 0.85;
    });

    if (hitIdx !== -1) {
      const actualIdx = currentStrokes.length - 1 - hitIdx;
      const g = currentStrokes[actualIdx];
      setActiveTextBox({
        x: g.align === 'left' ? g.x : g.x - ((g.text?.length || 1) * (g.fontSize || 18) * 0.3),
        y: g.y,
        text: g.text || '',
        editIndex: actualIdx
      });
      return;
    }

    setActiveTextBox({
      x: Math.min(LOGICAL_WIDTH - 80, Math.max(12, pt.x)),
      y: Math.min(LOGICAL_HEIGHT - 16, Math.max(16, pt.y)),
      text: ''
    });
  };

  const getLogicalPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    const p = e.pointerType === 'pen' && e.pressure ? e.pressure : 0.5;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      p: Math.round(p * 100) / 100
    };
  };

  const handlePointerDown = (e) => {
    if (readOnly || tool === 'type') return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (canvas && canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {}
    }
    isDrawingRef.current = true;
    const pt = getLogicalPoint(e);
    activeStrokeRef.current = {
      tool,
      color: inkColor,
      width: tool === 'eraser' ? 18 : penWidth,
      points: [pt]
    };
    renderCanvas(currentStrokes, activeStrokeRef.current);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || !activeStrokeRef.current || readOnly || tool === 'type') return;
    e.preventDefault();
    const pt = getLogicalPoint(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 1.2) return;
    pts.push(pt);
    renderCanvas(currentStrokes, activeStrokeRef.current);
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (!finished.points.length) return;

    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { ...pg, strokes: [...pg.strokes, finished] } : pg
    );
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
    commitPages(nextPages);
  };

  const handleUndo = () => {
    if (readOnly || currentStrokes.length === 0) return;
    const removed = currentStrokes[currentStrokes.length - 1];
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { ...pg, strokes: pg.strokes.slice(0, -1) } : pg
    );
    setRedoStacks((prev) => ({
      ...prev,
      [pageIdx]: [...(prev[pageIdx] || []), removed]
    }));
    commitPages(nextPages);
  };

  const handleRedo = () => {
    if (readOnly || currentRedo.length === 0) return;
    const restored = currentRedo[currentRedo.length - 1];
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { ...pg, strokes: [...pg.strokes, restored] } : pg
    );
    setRedoStacks((prev) => ({
      ...prev,
      [pageIdx]: currentRedo.slice(0, -1)
    }));
    commitPages(nextPages);
  };

  const handleClearPage = () => {
    if (readOnly || isEmptyPage) return;
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { strokes: [], text: '' } : pg
    );
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
    commitPages(nextPages);
  };

  const handleAddPage = () => {
    if (readOnly) return;
    const nextPages = [...pages, { strokes: [], text: '' }];
    commitPages(nextPages);
    setPageIdx(nextPages.length - 1);
  };

  const handleConvertToTyped = () => {
    if (readOnly || currentStrokes.length === 0) return;
    const cleaned = beautifyMathPage(currentStrokes, currentText);
    if (!cleaned.length) return;
    setConvertBackups((prev) => ({
      ...prev,
      [pageIdx]: { strokes: currentStrokes, text: currentText }
    }));
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? { ...pg, strokes: cleaned } : pg
    );
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
    commitPages(nextPages);
  };

  const handleRestoreInk = () => {
    const backup = convertBackups[pageIdx];
    if (readOnly || !backup) return;
    const nextPages = pages.map((pg, idx) =>
      idx === pageIdx ? backup : pg
    );
    setConvertBackups((prev) => {
      const copy = { ...prev };
      delete copy[pageIdx];
      return copy;
    });
    commitPages(nextPages);
  };

  return (
    <div className="exam-canvas-wrap">
      {/* Writing & Typing Toolbar */}
      <div className="exam-toolbar">
        {!readOnly && (
          <div className="exam-tool-group">
            <button
              type="button"
              onClick={() => selectTool('type')}
              className={`exam-tool-btn ${tool === 'type' ? 'is-active' : ''}`}
              title="Type on lined paper"
            >
              ⌨️ Type
            </button>
            <button
              type="button"
              onClick={() => selectTool('pen')}
              className={`exam-tool-btn ${tool === 'pen' ? 'is-active' : ''}`}
              title="Write / Draw with pen"
            >
              ✏️ Write
            </button>
            <button
              type="button"
              onClick={() => selectTool('eraser')}
              className={`exam-tool-btn ${tool === 'eraser' ? 'is-active' : ''}`}
              title="Erase ink strokes"
            >
              🧹 Eraser
            </button>

            {tool === 'pen' && (
              <>
                <span className="exam-tool-sep" aria-hidden="true" />
                {INK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setInkColor(c.value)}
                    className={`exam-ink-dot ${inkColor === c.value ? 'is-active' : ''}`}
                    style={{ background: c.value }}
                    title={c.label}
                    aria-label={c.label}
                  />
                ))}
                <span className="exam-tool-sep" aria-hidden="true" />
                {PEN_WIDTHS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setPenWidth(w.value)}
                    className={`exam-tool-btn exam-tool-sm ${penWidth === w.value ? 'is-active' : ''}`}
                  >
                    {w.label}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        <div className="exam-tool-group">
          {!readOnly && (
            <>
              {currentStrokes.length > 0 && (
                <button
                  type="button"
                  onClick={handleConvertToTyped}
                  className="exam-convert-btn"
                  title="Clean up handwritten strokes & fraction bars while keeping your exact layout"
                >
                  ✨ Clean Up Writing
                </button>
              )}
              {convertBackups[pageIdx] && (
                <button
                  type="button"
                  onClick={handleRestoreInk}
                  className="exam-tool-btn exam-tool-sm"
                  title="Restore original handwritten strokes"
                >
                  ↶ Restore Ink
                </button>
              )}
              <button
                type="button"
                onClick={handleUndo}
                disabled={currentStrokes.length === 0}
                className="exam-tool-btn exam-tool-sm"
                title="Undo last stroke"
              >
                ↶ Undo
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={currentRedo.length === 0}
                className="exam-tool-btn exam-tool-sm"
                title="Redo stroke"
              >
                ↷ Redo
              </button>
              <button
                type="button"
                onClick={handleClearPage}
                disabled={isEmptyPage}
                className="exam-tool-btn exam-tool-sm"
                title="Clear current page"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Ruled Paper + Click-Anywhere Type Layer + Interactive Ink Canvas */}
      <div
        className={`exam-paper-surface ${
          tool === 'eraser' ? 'is-eraser' : tool === 'type' ? 'is-typing' : ''
        }`}
        onPointerDown={tool === 'type' && !readOnly ? handlePaperClickForType : undefined}
      >
        <div className="exam-ruled-lines" aria-hidden="true" />
        {currentText && (
          <pre className="exam-legacy-text" aria-hidden="true">{currentText}</pre>
        )}
        {isEmptyPage && !activeTextBox && (
          <div className="exam-paper-placeholder" aria-hidden="true">
            {readOnly
              ? 'No working recorded on this page.'
              : tool === 'type'
              ? 'Click anywhere on the sheet to type, or switch to ✏️ Write...'
              : 'The student starts writing here...'}
          </div>
        )}
        {activeTextBox && !readOnly && (
          <input
            ref={floatingInputRef}
            type="text"
            value={activeTextBox.text}
            onChange={(e) => setActiveTextBox((prev) => ({ ...prev, text: e.target.value }))}
            onBlur={() => commitActiveTextBox()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitActiveTextBox();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setActiveTextBox(null);
              }
            }}
            placeholder="Type here..."
            className="exam-floating-type-input"
            style={{
              left: `${(activeTextBox.x / LOGICAL_WIDTH) * 100}%`,
              top: `${(activeTextBox.y / LOGICAL_HEIGHT) * 100}%`,
              color: inkColor
            }}
          />
        )}
        <canvas
          ref={canvasRef}
          className={`exam-ink-canvas ${tool !== 'type' && !readOnly ? 'is-interactive' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
      </div>

      {/* Multi-Page Navigation */}
      <div className="exam-page-bar">
        <div className="exam-page-nav">
          <button
            type="button"
            className="exam-tool-btn exam-tool-sm"
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
          >
            ← Prev
          </button>
          <span className="exam-page-indicator">
            Page {pageIdx + 1} of {pages.length}
          </span>
          <button
            type="button"
            className="exam-tool-btn exam-tool-sm"
            disabled={pageIdx >= pages.length - 1}
            onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
          >
            Next →
          </button>
        </div>
        {!readOnly && (
          <button
            type="button"
            className="exam-tool-btn exam-tool-sm"
            onClick={handleAddPage}
          >
            + Add Page
          </button>
        )}
      </div>
    </div>
  );
}
