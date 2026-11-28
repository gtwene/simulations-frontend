// Safe recursive-descent mathematical expression evaluator (no eval / no Function).
// Supports numbers, named variables, +, -, *, /, ^ (power), parentheses, and unary +/-.

const tokenize = (expr) => {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount += 1;
        if (dotCount > 1) return null;
        numStr += expr[i];
        i += 1;
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) return null;
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i];
        i += 1;
      }
      tokens.push({ type: 'var', value: ident });
      continue;
    }
    return null;
  }
  return tokens;
};

export const evaluateFormula = (expr, vars = {}) => {
  if (!expr || typeof expr !== 'string') return null;
  const tokens = tokenize(expr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = () => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = () => {
    let left = parsePower();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parsePower();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  const parsePower = () => {
    const base = parseUnary();
    if (base === null) return null;
    if (peek()?.type === 'op' && peek().value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const res = Math.pow(base, exp);
      return Number.isFinite(res) ? res : null;
    }
    return base;
  };

  const parseUnary = () => {
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary();
      if (val === null) return null;
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = () => {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'var') {
      consume();
      const raw = vars[tok.value];
      if (raw === undefined || raw === null || raw === '') return null;
      const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, '').trim());
      return Number.isFinite(num) ? num : null;
    }
    if (tok.type === 'op' && tok.value === '(') {
      consume();
      const inner = parseExpression();
      if (inner === null) return null;
      if (peek()?.type !== 'op' || peek().value !== ')') return null;
      consume();
      return inner;
    }
    return null;
  };

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
};

// Safely evaluate standalone arithmetic expression strings (backward-compatible helper)
export const safeEvaluateMath = (expr) => {
  if (!expr || !String(expr).trim()) return '';
  const cleaned = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const val = evaluateFormula(cleaned, {});
  if (val === null) return 'Error';
  return Number(val.toFixed(4));
};

// Parse student-typed numeric answer (strips commas, %, GHS/GH₵) and check against expected within rounding tolerance
export const checkStudentNumericAnswer = (raw, expected, decimalPlaces = 2) => {
  if (raw === null || raw === undefined || !Number.isFinite(expected)) return false;
  const cleaned = String(raw).replace(/,/g, '').replace(/%/g, '').replace(/GH[₵C]?|GHS/gi, '').trim();
  if (!cleaned || !/^-?\d*\.?\d+$/.test(cleaned)) return false;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return false;
  const tol = 0.5 * Math.pow(10, -Math.max(0, decimalPlaces)) + 1e-9;
  return Math.abs(val - expected) <= tol;
};

export default safeEvaluateMath;
