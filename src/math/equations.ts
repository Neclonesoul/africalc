import Decimal from 'decimal.js';
import { CalcError } from './types';

export interface Complex { re: Decimal; im: Decimal }
export type EquationSolution = { kind: 'linear'; roots: Complex[] } | { kind: 'quadratic'; roots: Complex[] };

const normalize = (input: string): string => input.toLowerCase().replace(/\s/g, '').replace(/²/g, '^2');

// Deterministic v1 solver: expands coefficients from polynomial terms; it is intentionally not a general CAS.
export function solveEquation(input: string): EquationSolution {
  const sides = normalize(input).split('=');
  if (sides.length !== 2) throw new CalcError('SYNTAX', 'Equation must contain exactly one equals sign');
  const coefficients = polynomial(sides[0]!).map((v, i) => v.sub(polynomial(sides[1]!)[i]!)) as [Decimal, Decimal, Decimal];
  const [c, b, a] = coefficients;
  if (a.isZero()) {
    if (b.isZero()) throw new CalcError('DOMAIN', c.isZero() ? 'Equation has infinitely many solutions' : 'Equation has no solution');
    return { kind: 'linear', roots: [{ re: c.neg().div(b), im: new Decimal(0) }] };
  }
  const discriminant = b.pow(2).sub(a.mul(c).mul(4));
  const denominator = a.mul(2);
  if (discriminant.gte(0)) {
    const root = discriminant.sqrt();
    return { kind: 'quadratic', roots: [
      { re: b.neg().add(root).div(denominator), im: new Decimal(0) },
      { re: b.neg().sub(root).div(denominator), im: new Decimal(0) }
    ].sort((x, y) => x.re.comparedTo(y.re)) };
  }
  const imaginary = discriminant.neg().sqrt().div(denominator.abs());
  const real = b.neg().div(denominator);
  return { kind: 'quadratic', roots: [{ re: real, im: imaginary }, { re: real, im: imaginary.neg() }] };
}

function polynomial(expression: string): [Decimal, Decimal, Decimal] {
  const clean = expression.replace(/-/g, '+-').replace(/^\+/, '');
  const result = [new Decimal(0), new Decimal(0), new Decimal(0)] as [Decimal, Decimal, Decimal];
  for (const rawTerm of clean.split('+').filter(Boolean)) {
    const term = rawTerm.replace(/\*/g, '');
    const power = /x\^2/.test(term) ? 2 : /x/.test(term) ? 1 : 0;
    const coefficientText = power ? term.split('x')[0]! : term;
    const coefficient = coefficientText === '' || coefficientText === '+' ? new Decimal(1) : coefficientText === '-' ? new Decimal(-1) : new Decimal(coefficientText);
    result[power] = result[power].add(coefficient);
  }
  return result;
}

export const formatComplex = (value: Complex, digits = 14): string => {
  const re = value.re.toSignificantDigits(digits).toString(); const im = value.im.toSignificantDigits(digits);
  if (im.isZero()) return re;
  return `${re} ${im.isNegative() ? '−' : '+'} ${im.abs().toString()}i`;
};
