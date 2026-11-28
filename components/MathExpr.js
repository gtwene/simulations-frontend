'use client';

export default function MathExpr({ spec }) {
  if (spec === null || spec === undefined) return null;

  if (typeof spec === 'string' || typeof spec === 'number') {
    return <span>{spec}</span>;
  }

  if (spec.type === 'fraction') {
    return (
      <span className="math-expr-inline">
        <span className="math-frac">
          <span className="math-frac-num">
            <MathExpr spec={spec.num} />
          </span>
          <span className="math-frac-den">
            <MathExpr spec={spec.den} />
          </span>
        </span>
        {spec.suffix && <span className="math-suffix">{spec.suffix}</span>}
      </span>
    );
  }

  if (spec.type === 'power') {
    return (
      <span className="math-expr-inline">
        <span className="math-pow">
          <span className="math-pow-base">
            <MathExpr spec={spec.base} />
          </span>
          <sup className="math-pow-exp">
            <MathExpr spec={spec.exp} />
          </sup>
        </span>
        {spec.suffix && <span className="math-suffix">{spec.suffix}</span>}
      </span>
    );
  }

  return null;
}
