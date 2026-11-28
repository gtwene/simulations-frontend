// Mathematical Handwriting & Mixed Typed+Ink Recognizer
// Converts handwritten strokes (and mixed typed text + drawn fraction bars/operators)
// into clean typed mathematical text.

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 440;

const strokeBBox = (stroke) => {
  const pts = stroke?.points || [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2
  };
};

const mergeBBoxes = (boxes) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2
  };
};

const isHorizontalBar = (b) => b.width >= 10 && b.height / b.width <= 0.32;
const isVerticalBar = (b) => b.height >= 12 && b.width / b.height <= 0.34;
const isDot = (b) => b.width <= 9 && b.height <= 9;

// Rasterize a group of strokes into a 7x7 normalized grayscale grid (49 values)
const rasterizeStrokes = (strokes, box, size = 7) => {
  const grid = new Float32Array(size * size);
  const span = Math.max(box.width, box.height, 4);
  const offsetX = (span - box.width) / 2;
  const offsetY = (span - box.height) / 2;

  for (const s of strokes) {
    const pts = s.points || [];
    for (let i = 0; i < pts.length; i += 1) {
      const p0 = pts[i];
      const p1 = i + 1 < pts.length ? pts[i + 1] : p0;
      const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2));
      for (let t = 0; t <= steps; t += 1) {
        const x = p0.x + ((p1.x - p0.x) * t) / steps;
        const y = p0.y + ((p1.y - p0.y) * t) / steps;
        const nx = (x - box.minX + offsetX) / span;
        const ny = (y - box.minY + offsetY) / span;
        const gx = Math.min(size - 1, Math.max(0, Math.floor(nx * size)));
        const gy = Math.min(size - 1, Math.max(0, Math.floor(ny * size)));
        grid[gy * size + gx] = 1;
      }
    }
  }
  return grid;
};

const cosineSimilarity = (a, b) => {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
};

// Canonical 7x7 templates for digits and math operators
const RAW_TEMPLATES = {
  '0': [
    '0111110',
    '1100011',
    '1000001',
    '1000001',
    '1000001',
    '1100011',
    '0111110'
  ],
  '1': [
    '0011000',
    '0111000',
    '0011000',
    '0011000',
    '0011000',
    '0011000',
    '0111110'
  ],
  '2': [
    '0111110',
    '1000001',
    '0000011',
    '0001100',
    '0110000',
    '1100000',
    '1111111'
  ],
  '3': [
    '0111110',
    '1000001',
    '0000011',
    '0011110',
    '0000011',
    '1000001',
    '0111110'
  ],
  '4': [
    '0001100',
    '0010100',
    '0100100',
    '1000100',
    '1111111',
    '0000100',
    '0000100'
  ],
  '5': [
    '1111111',
    '1000000',
    '1111100',
    '0000011',
    '0000001',
    '1000001',
    '0111110'
  ],
  '6': [
    '0011110',
    '0100000',
    '1000000',
    '1111110',
    '1000001',
    '1000001',
    '0111110'
  ],
  '7': [
    '1111111',
    '0000010',
    '0000100',
    '0001000',
    '0010000',
    '0010000',
    '0010000'
  ],
  '8': [
    '0111110',
    '1000001',
    '1000001',
    '0111110',
    '1000001',
    '1000001',
    '0111110'
  ],
  '9': [
    '0111110',
    '1000001',
    '1000001',
    '0111111',
    '0000001',
    '0000010',
    '0111100'
  ],
  '(': [
    '0001100',
    '0010000',
    '0100000',
    '0100000',
    '0100000',
    '0010000',
    '0001100'
  ],
  ')': [
    '0011000',
    '0000100',
    '0000010',
    '0000010',
    '0000010',
    '0000100',
    '0011000'
  ],
  '/': [
    '0000001',
    '0000010',
    '0000100',
    '0001000',
    '0010000',
    '0100000',
    '1000000'
  ]
};

const PARSED_TEMPLATES = Object.entries(RAW_TEMPLATES).map(([char, rows]) => {
  const arr = new Float32Array(49);
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      arr[r * 7 + c] = rows[r][c] === '1' ? 1 : 0;
    }
  }
  return { char, vec: arr };
});

// Check if two strokes cross each other
const strokesIntersect = (s1, s2) => {
  const b1 = strokeBBox(s1);
  const b2 = strokeBBox(s2);
  const pad = 6;
  return !(
    b1.maxX + pad < b2.minX ||
    b2.maxX + pad < b1.minX ||
    b1.maxY + pad < b2.minY ||
    b2.maxY + pad < b1.minY
  );
};

// Determine angle/direction of a straight-ish stroke
const strokeVector = (s) => {
  const pts = s.points || [];
  if (pts.length < 2) return { dx: 0, dy: 0 };
  const first = pts[0];
  const last = pts[pts.length - 1];
  return { dx: last.x - first.x, dy: last.y - first.y };
};

// Group raw strokes into candidate symbol clusters
const groupStrokesIntoSymbols = (strokes) => {
  const items = strokes
    .filter((s) => s.tool !== 'eraser' && s.points?.length > 0)
    .map((s, idx) => ({ stroke: s, box: strokeBBox(s), idx }));

  const used = new Set();
  const groups = [];

  for (let i = 0; i < items.length; i += 1) {
    if (used.has(i)) continue;
    used.add(i);
    const cluster = [items[i]];

    // Iteratively absorb overlapping / multi-stroke symbol parts (=, +, ×, ÷, %)
    let changed = true;
    while (changed) {
      changed = false;
      const curBox = mergeBBoxes(cluster.map((c) => c.box));

      for (let j = 0; j < items.length; j += 1) {
        if (used.has(j)) continue;
        const cand = items[j];
        const b = cand.box;

        // 1. Overlapping / intersecting strokes (e.g. +, ×, 4, 5, 7)
        const horizOverlap = Math.min(curBox.maxX, b.maxX) - Math.max(curBox.minX, b.minX);
        const vertOverlap = Math.min(curBox.maxY, b.maxY) - Math.max(curBox.minY, b.minY);
        if (horizOverlap >= -3 && vertOverlap >= -3) {
          const centersCloseX = Math.abs(curBox.cx - b.cx) < Math.max(curBox.width, b.width, 12) * 0.75;
          const centersCloseY = Math.abs(curBox.cy - b.cy) < Math.max(curBox.height, b.height, 12) * 0.75;
          if (centersCloseX && centersCloseY) {
            used.add(j);
            cluster.push(cand);
            changed = true;
            continue;
          }
        }

        // 2. Stacked horizontal bars -> '='
        if (
          cluster.length === 1 &&
          isHorizontalBar(curBox) &&
          isHorizontalBar(b) &&
          Math.abs(curBox.cx - b.cx) < Math.max(curBox.width, b.width) * 0.45 &&
          Math.abs(curBox.cy - b.cy) < Math.max(curBox.width, b.width) * 0.9 &&
          Math.abs(curBox.cy - b.cy) > 3
        ) {
          used.add(j);
          cluster.push(cand);
          changed = true;
          continue;
        }

        // 3. Division '÷' (horizontal bar + dots above/below)
        if (
          isHorizontalBar(curBox) &&
          isDot(b) &&
          b.cx >= curBox.minX - 6 &&
          b.cx <= curBox.maxX + 6 &&
          Math.abs(b.cy - curBox.cy) < curBox.width * 0.9
        ) {
          used.add(j);
          cluster.push(cand);
          changed = true;
        }
      }
    }

    const box = mergeBBoxes(cluster.map((c) => c.box));
    groups.push({ strokes: cluster.map((c) => c.stroke), box });
  }

  return groups;
};

// Classify a single symbol group
const classifySymbolGroup = (group) => {
  const { strokes, box } = group;

  // Dot / decimal point
  if (isDot(box)) {
    return { char: '.', isBar: false };
  }

  // Single horizontal bar (candidate minus or fraction bar)
  if (strokes.length === 1 && isHorizontalBar(box)) {
    return { char: '-', isBar: true };
  }

  // Equals '=': 2 horizontal bars stacked
  if (strokes.length === 2 && strokes.every((s) => isHorizontalBar(strokeBBox(s)))) {
    return { char: '=', isBar: false };
  }

  // Division '÷': 1 horizontal bar + 2 dots
  if (
    strokes.length === 3 &&
    strokes.some((s) => isHorizontalBar(strokeBBox(s))) &&
    strokes.filter((s) => isDot(strokeBBox(s))).length === 2
  ) {
    return { char: '÷', isBar: false };
  }

  // '+' or '×': 2 intersecting strokes
  if (strokes.length === 2 && strokesIntersect(strokes[0], strokes[1])) {
    const b0 = strokeBBox(strokes[0]);
    const b1 = strokeBBox(strokes[1]);
    if (
      (isHorizontalBar(b0) && isVerticalBar(b1)) ||
      (isVerticalBar(b0) && isHorizontalBar(b1))
    ) {
      return { char: '+', isBar: false };
    }
    const v0 = strokeVector(strokes[0]);
    const v1 = strokeVector(strokes[1]);
    const slope0 = Math.abs(v0.dx) > 2 ? v0.dy / v0.dx : 99;
    const slope1 = Math.abs(v1.dx) > 2 ? v1.dy / v1.dx : 99;
    if (slope0 * slope1 < 0 && Math.abs(slope0) > 0.35 && Math.abs(slope1) > 0.35) {
      return { char: '×', isBar: false };
    }
  }

  // Tall single vertical stroke -> '1'
  if (strokes.length === 1 && isVerticalBar(box)) {
    return { char: '1', isBar: false };
  }

  // '%' symbol: 3 strokes (slash + 2 small loops/dots)
  if (strokes.length === 3) {
    const sorted = [...strokes].sort((a, b) => strokeBBox(a).width * strokeBBox(a).height - strokeBBox(b).width * strokeBBox(b).height);
    const small0 = strokeBBox(sorted[0]);
    const small1 = strokeBBox(sorted[1]);
    const big = strokeBBox(sorted[2]);
    if (small0.width < big.width * 0.55 && small1.width < big.width * 0.55 && big.height > 14) {
      return { char: '%', isBar: false };
    }
  }

  // Fallback: 7x7 template matching
  const vec = rasterizeStrokes(strokes, box, 7);
  let bestChar = '';
  let bestScore = -1;
  for (const tpl of PARSED_TEMPLATES) {
    const sim = cosineSimilarity(vec, tpl.vec);
    if (sim > bestScore) {
      bestScore = sim;
      bestChar = tpl.char;
    }
  }

  return { char: bestScore >= 0.32 ? bestChar : '', isBar: false };
};

// Extract typed tokens with approximate logical bounding boxes from textarea text
const extractTypedTokens = (text) => {
  if (!text || !text.trim()) return [];
  const tokens = [];
  const lines = text.split('\n');
  const padLeft = 18;
  const padTop = 14;
  const lineH = 40;
  const charW = 8.4;

  lines.forEach((line, rowIdx) => {
    const regex = /\S+/g;
    let match;
    while ((match = regex.exec(line)) !== null) {
      const word = match[0];
      const startCol = match.index;
      const minX = padLeft + startCol * charW;
      const maxX = minX + word.length * charW;
      const minY = padTop + rowIdx * lineH + 8;
      const maxY = minY + 24;
      tokens.push({
        char: word,
        isTyped: true,
        isBar: false,
        box: {
          minX,
          maxX,
          minY,
          maxY,
          width: maxX - minX,
          height: maxY - minY,
          cx: (minX + maxX) / 2,
          cy: (minY + maxY) / 2
        }
      });
    }
  });

  return tokens;
};

// Group tokens on the same horizontal row and join adjacent digits into numbers
const formatLineTokens = (tokens) => {
  if (!tokens.length) return '';
  const sorted = [...tokens].sort((a, b) => a.box.minX - b.box.minX);
  let out = '';
  let prev = null;

  for (const tok of sorted) {
    if (!prev) {
      out += tok.char;
      prev = tok;
      continue;
    }
    const gap = tok.box.minX - prev.box.maxX;
    const isDigitOrDot = (c) => /^[0-9.]+$/.test(c);
    if (gap < 14 && isDigitOrDot(prev.char) && isDigitOrDot(tok.char)) {
      out += tok.char;
    } else if (gap < 10 && tok.char === '%') {
      out += tok.char;
    } else {
      out += ` ${tok.char}`;
    }
    prev = tok;
  }
  return out.replace(/\.\s*$/g, '').trim();
};

// Main entry: recognize handwritten strokes + typed text into clean typed lines
export const recognizeMathPage = (strokes = [], typedText = '') => {
  const groups = groupStrokesIntoSymbols(strokes);
  const inkTokens = groups
    .map((g) => {
      const cls = classifySymbolGroup(g);
      return {
        char: cls.char,
        isBar: cls.isBar,
        isTyped: false,
        box: g.box
      };
    })
    .filter((t) => t.char !== '');

  const typedTokens = extractTypedTokens(typedText);
  const allTokens = [...inkTokens, ...typedTokens];

  if (allTokens.length === 0) return '';

  // Detect fraction bars: horizontal bar with tokens above AND below within its X-span
  const consumed = new Set();
  const fractionTokens = [];

  allTokens.forEach((tok, idx) => {
    if (!tok.isBar || tok.box.width < 22) return;
    const bar = tok.box;
    const padX = 16;

    const above = [];
    const below = [];

    allTokens.forEach((other, oIdx) => {
      if (oIdx === idx || consumed.has(oIdx)) return;
      if (other.box.cx >= bar.minX - padX && other.box.cx <= bar.maxX + padX) {
        if (other.box.cy < bar.cy && bar.cy - other.box.cy <= 75) {
          above.push({ idx: oIdx, tok: other });
        } else if (other.box.cy > bar.cy && other.box.cy - bar.cy <= 75) {
          below.push({ idx: oIdx, tok: other });
        }
      }
    });

    if (above.length > 0 && below.length > 0) {
      consumed.add(idx);
      above.forEach((a) => consumed.add(a.idx));
      below.forEach((b) => consumed.add(b.idx));

      const numText = formatLineTokens(above.map((a) => a.tok));
      const denText = formatLineTokens(below.map((b) => b.tok));
      const combinedBox = mergeBBoxes([
        bar,
        ...above.map((a) => a.tok.box),
        ...below.map((b) => b.tok.box)
      ]);
      fractionTokens.push({
        char: `${numText} / ${denText}`,
        isBar: false,
        box: { ...combinedBox, cy: bar.cy }
      });
    } else if (above.length > 0 && below.length === 0 && bar.width > 36) {
      // Pure underline beneath a number/word — ignore underline stroke
      consumed.add(idx);
    }
  });

  const remaining = allTokens.filter((_, idx) => !consumed.has(idx));
  const finalTokens = [...remaining, ...fractionTokens];

  // Cluster remaining tokens into lines by vertical center (cy)
  finalTokens.sort((a, b) => a.box.cy - b.box.cy);
  const lines = [];
  for (const tok of finalTokens) {
    const lastLine = lines[lines.length - 1];
    if (lastLine && Math.abs(tok.box.cy - lastLine.avgCy) <= 28) {
      lastLine.items.push(tok);
      lastLine.avgCy =
        lastLine.items.reduce((acc, it) => acc + it.box.cy, 0) / lastLine.items.length;
    } else {
      lines.push({ avgCy: tok.box.cy, items: [tok] });
    }
  }

  return lines
    .map((ln) => formatLineTokens(ln.items))
    .filter(Boolean)
    .join('\n');
};

export const PAGE_DIMENSIONS = { LOGICAL_WIDTH, LOGICAL_HEIGHT };

// Clean up handwritten strokes in-place while preserving exact 2D stacked layout (fractions, operators, numbers)
export const beautifyMathPage = (strokes = [], typedText = '') => {
  const alreadyClean = strokes.filter((s) => s.tool === 'glyph' || s.tool === 'line');
  const penStrokes = strokes.filter(
    (s) => s.tool !== 'eraser' && s.tool !== 'glyph' && s.tool !== 'line' && s.points?.length > 0
  );
  const groups = groupStrokesIntoSymbols(penStrokes);
  const typedTokens = extractTypedTokens(typedText);

  const cleanedStrokes = [...alreadyClean];

  for (const g of groups) {
    // Preserve already-cleaned glyphs/lines
    if (g.strokes.length === 1 && (g.strokes[0].tool === 'glyph' || g.strokes[0].tool === 'line')) {
      cleanedStrokes.push(g.strokes[0]);
      continue;
    }

    const cls = classifySymbolGroup(g);
    const box = g.box;
    const color = g.strokes[0]?.color || '#111827';

    // Straighten horizontal fraction bars / underlines into crisp straight lines
    if (cls.isBar && box.width >= 14) {
      // Snap X-span to cover any typed/glyph numerator & denominator cleanly if nearby
      let x1 = box.minX;
      let x2 = box.maxX;
      for (const t of typedTokens) {
        if (t.box.cx >= box.minX - 18 && t.box.cx <= box.maxX + 18 && Math.abs(t.box.cy - box.cy) <= 65) {
          x1 = Math.min(x1, t.box.minX - 4);
          x2 = Math.max(x2, t.box.maxX + 4);
        }
      }
      for (const gItem of alreadyClean) {
        if (gItem.tool !== 'glyph') continue;
        const gw = (gItem.text?.length || 1) * (gItem.fontSize || 18) * 0.6;
        const gMinX = gItem.align === 'left' ? gItem.x : gItem.x - gw / 2;
        const gMaxX = gItem.align === 'left' ? gItem.x + gw : gItem.x + gw / 2;
        const gCx = (gMinX + gMaxX) / 2;
        if (gCx >= box.minX - 18 && gCx <= box.maxX + 18 && Math.abs(gItem.y - box.cy) <= 65) {
          x1 = Math.min(x1, gMinX - 4);
          x2 = Math.max(x2, gMaxX + 4);
        }
      }
      cleanedStrokes.push({
        tool: 'line',
        x1: Math.round(x1),
        y1: Math.round(box.cy),
        x2: Math.round(x2),
        y2: Math.round(box.cy),
        width: 2.2,
        color
      });
      continue;
    }

    // Replace recognized handwritten symbols/digits with crisp typeset glyphs at exact 2D position
    if (cls.char) {
      const fontSize = Math.round(Math.max(18, Math.min(34, box.height * 0.95)));
      cleanedStrokes.push({
        tool: 'glyph',
        text: cls.char,
        x: Math.round(box.cx),
        y: Math.round(box.cy),
        fontSize,
        color
      });
    } else {
      // Keep unrecognized freehand diagrams/marks untouched
      cleanedStrokes.push(...g.strokes);
    }
  }

  return cleanedStrokes;
};
