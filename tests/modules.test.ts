import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import { convert, parseConversionCommand } from '../src/math/units';
import { parseDataset, statistics } from '../src/math/statistics';
import * as finance from '../src/math/finance';
import { bitOperation, formatInteger, parseInteger } from '../src/math/programmer';
import { formatComplex, solveEquation } from '../src/math/equations';
import { evaluateExpression } from '../src/math/evaluator';

describe('unit conversion', () => {
  it('converts km/h to m/s', () => expect(convert(120, 'kmh', 'mps').toNumber()).toBeCloseTo(33.3333333333333, 12));
  it('converts kPa to bar', () => expect(convert(250, 'kpa', 'bar').toString()).toBe('2.5'));
  it('converts litres to cubic metres', () => expect(convert(1000, 'l', 'm3').toString()).toBe('1'));
  it('converts hectares to square metres', () => expect(convert(1, 'ha', 'm2').toString()).toBe('10000'));
  it('handles affine Celsius/Fahrenheit conversion', () => {
    expect(convert(0, 'celsius', 'fahrenheit').toNumber()).toBeCloseTo(32, 12);
    expect(convert(212, 'fahrenheit', 'celsius').toNumber()).toBeCloseTo(100, 12);
  });
  it('round-trips every compatible unit pair', () => {
    const pairs = [['km', 'mi'], ['kpa', 'psi'], ['celsius', 'kelvin'], ['lpm', 'm3h'], ['gb', 'gib']] as const;
    for (const [from, to] of pairs) expect(convert(convert('12.345', from, to), to, from).toNumber()).toBeCloseTo(12.345, 12);
  });
  it('parses natural conversion commands', () => {
    const result = parseConversionCommand('120 km/h in m/s');
    expect(result?.result.toNumber()).toBeCloseTo(33.3333333333, 10);
  });
  it('rejects dimension mismatch', () => expect(() => convert(1, 'm', 'kg')).toThrow(/Cannot convert/));
});

describe('statistics', () => {
  const result = statistics(parseDataset('12, 14, 11, 9, 16, 18'));
  it('calculates count and sum', () => { expect(result.count).toBe(6); expect(result.sum.toString()).toBe('80'); });
  it('calculates mean and median', () => { expect(result.mean.toNumber()).toBeCloseTo(13.3333333333, 10); expect(result.median.toString()).toBe('13'); });
  it('distinguishes sample and population variance', () => {
    expect(result.populationVariance.toNumber()).toBeCloseTo(9.2222222222, 10);
    expect(result.sampleVariance?.toNumber()).toBeCloseTo(11.0666666667, 10);
  });
  it('reports the famous six-number mean', () => expect(statistics(parseDataset('[4,8,15,16,23,42]')).mean.toString()).toBe('18'));
});

describe('financial formulas', () => {
  it('calculates simple interest', () => expect(finance.simpleInterest(1000, 10, 2).toString()).toBe('200'));
  it('calculates compound value', () => expect(finance.compoundFutureValue(1000, 12, 1, 12).toNumber()).toBeCloseTo(1126.82503013, 8));
  it('calculates a zero-interest loan', () => expect(finance.loanPayment(12000, 0, 12).toString()).toBe('1000'));
  it('calculates CAGR', () => expect(finance.cagr(100, 121, 2).toNumber()).toBeCloseTo(10, 12));
  it('keeps VAT configurable', () => {
    expect(finance.addVat(100, 15).toString()).toBe('115');
    expect(finance.addVat(100, 20).toString()).toBe('120');
    expect(finance.removeVat(115, 15).toString()).toBe('100');
  });
});

describe('programmer tools', () => {
  it('converts CAFE', () => expect(formatInteger(parseInteger('0xCAFE')).dec).toBe('51966'));
  it('groups binary digits', () => expect(formatInteger(255n).bin).toBe('1111 1111'));
  it('performs bit operations', () => {
    expect(bitOperation('and', 0xffn, 0x0fn)).toBe(15n);
    expect(bitOperation('xor', 0xffn, 0x0fn)).toBe(240n);
    expect(bitOperation('shl', 1n, 8n)).toBe(256n);
  });
});

describe('equation solver', () => {
  it('solves a linear equation', () => expect(solveEquation('2x + 4 = 12').roots[0]?.re.toString()).toBe('4'));
  it('solves a quadratic equation', () => expect(solveEquation('x² - 5x + 6 = 0').roots.map((root) => root.re.toString())).toEqual(['2', '3']));
  it('returns complex roots', () => {
    const roots = solveEquation('x^2 + 1 = 0').roots;
    expect(formatComplex(roots[0]!)).toBe('0 + 1i');
    expect(formatComplex(roots[1]!)).toBe('0 − 1i');
  });
});

describe('algebraic invariants', () => {
  const values = ['-1000.125', '-1', '0', '0.1', '42', '999999999999999999999'];
  it('preserves additive identity', () => { for (const item of values) expect(evaluateExpression(`${item}+0`).value.decimal.eq(item)).toBe(true); });
  it('preserves multiplicative identity', () => { for (const item of values) expect(evaluateExpression(`${item}*1`).value.decimal.eq(item)).toBe(true); });
});
