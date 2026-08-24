import { describe, expect, it } from 'vitest';
import { CalculatorEngine, evaluateExpression } from '../src/math/evaluator';
import { CalcError, DEFAULT_SETTINGS } from '../src/math/types';

const value = (expression: string, angleMode: 'deg' | 'rad' | 'grad' = 'deg') =>
  evaluateExpression(expression, { ...DEFAULT_SETTINGS, angleMode }).value.decimal;

describe('expression engine', () => {
  it('obeys operator precedence', () => expect(value('2 + 3 * 4').toString()).toBe('14'));
  it('obeys parentheses', () => expect(value('(2 + 3) * 4').toString()).toBe('20'));
  it('binds exponentiation right-to-left', () => expect(value('2^3^2').toString()).toBe('512'));
  it('binds unary minus below powers', () => expect(value('-2^2').toString()).toBe('-4'));
  it('handles negative values', () => expect(value('4 + -7').toString()).toBe('-3'));
  it('keeps decimal arithmetic exact', () => expect(evaluateExpression('0.1 + 0.2').formatted).toBe('0.3'));
  it('keeps rational arithmetic exact', () => {
    const result = evaluateExpression('1/3 + 1/6');
    expect(result.exact).toBe('1/2');
    expect(result.formatted).toBe('1/2');
  });
  it('supports postfix percent', () => expect(value('15% * 840').toString()).toBe('126'));
  it('supports factorial', () => expect(value('10!').toString()).toBe('3628800'));
  it('supports large factorials exactly', () => expect(value('100!').toFixed(0)).toHaveLength(158));
  it('supports roots and powers', () => {
    expect(value('sqrt(144) + cbrt(27)').toString()).toBe('15');
    expect(value('root(32, 5)').toNumber()).toBeCloseTo(2, 12);
  });
  it('supports logarithms', () => {
    expect(value('log(1000)').toNumber()).toBeCloseTo(3, 14);
    expect(value('logn(81, 3)').toNumber()).toBeCloseTo(4, 14);
  });
  it('uses degree mode', () => expect(value('sin(30)').toNumber()).toBeCloseTo(0.5, 14));
  it('supports explicit degree suffix', () => expect(value('sin(45°)^2 + cos(45°)^2').toNumber()).toBeCloseTo(1, 14));
  it('uses radian mode', () => expect(value('sin(pi/2)', 'rad').toNumber()).toBeCloseTo(1, 14));
  it('uses gradian mode', () => expect(value('cos(200)', 'grad').toNumber()).toBeCloseTo(-1, 14));
  it('supports hyperbolic functions', () => expect(value('tanh(0)').toString()).toBe('0'));
  it('supports min, max, abs and rounding', () => expect(value('max(abs(-4), round(3.55, 1))').toString()).toBe('4'));
  it('supports variables and ans', () => {
    const engine = new CalculatorEngine();
    expect(engine.evaluate('a = 12').assignment).toBe('a');
    expect(engine.evaluate('b = 4').assignment).toBe('b');
    expect(engine.evaluate('a / b').formatted).toBe('3');
    expect(engine.evaluate('ans + 2').formatted).toBe('5');
  });
  it('protects reserved names', () => expect(() => new CalculatorEngine().evaluate('pi = 3')).toThrow(CalcError));
  it('reports division by zero', () => expect(() => value('1/0')).toThrowError(/Division by zero/));
  it('reports incomplete expressions', () => expect(() => value('(2 + 3')).toThrowError(/Missing/));
  it('rejects arbitrary properties and strings', () => {
    expect(() => value('window.document')).toThrow(CalcError);
    expect(() => value('constructor(1)')).toThrow(CalcError);
  });
  it('bounds pathological calculations', () => {
    expect(() => value('5001!')).toThrowError(/limited/);
    expect(() => value('2^100001')).toThrowError(/bound/);
  });
});
