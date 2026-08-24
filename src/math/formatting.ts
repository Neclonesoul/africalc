import Decimal from 'decimal.js';
import type { DisplayMode } from './types';
import type { Scalar } from './numbers';

const trim = (value: string): string => value
  .replace(/(\.\d*?[1-9])0+(?=e|$)/, '$1')
  .replace(/\.0+(?=e|$)/, '')
  .replace('e+', 'e');

export function formatScalar(value: Scalar, mode: DisplayMode, precision: number, preferFraction = false): string {
  if (!value.decimal.isFinite()) return value.decimal.toString();
  if (mode === 'fraction' && value.rational) return value.rational.toString();
  if (mode === 'percent') return `${trim(value.decimal.mul(100).toSignificantDigits(precision).toString())}%`;
  if (mode === 'scientific') return value.decimal.toExponential(Math.max(0, precision - 1)).replace('e+', 'e');
  if (mode === 'engineering') return engineering(value.decimal, precision);
  if (mode === 'smart' && preferFraction && value.rational) return value.rational.toString();
  const decimal = value.decimal.toSignificantDigits(precision);
  if (decimal.isZero()) return '0';
  if (decimal.abs().gte('1e40') || decimal.abs().lt('1e-20')) return decimal.toExponential(Math.max(0, precision - 1)).replace('e+', 'e');
  return trim(decimal.toFixed());
}

export function engineering(value: Decimal, precision = 12): string {
  if (value.isZero()) return '0';
  const exponent = Math.floor(value.abs().logarithm(10).toNumber() / 3) * 3;
  const mantissa = value.div(new Decimal(10).pow(exponent)).toSignificantDigits(precision);
  return `${trim(mantissa.toString())}e${exponent >= 0 ? '+' : ''}${exponent}`;
}

export function grouped(value: string): string {
  const match = /^(-?)(\d+)(\.\d+)?(e[+-]?\d+)?$/i.exec(value);
  if (!match) return value;
  return `${match[1]}${match[2]!.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${match[3] || ''}${match[4] || ''}`;
}
