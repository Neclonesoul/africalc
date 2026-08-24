import Decimal from 'decimal.js';
import { CalcError } from './types';

export interface StatisticsResult {
  count: number; sum: Decimal; mean: Decimal; median: Decimal; min: Decimal; max: Decimal;
  range: Decimal; sampleVariance?: Decimal; populationVariance: Decimal;
  sampleStdDev?: Decimal; populationStdDev: Decimal; q1: Decimal; q3: Decimal; iqr: Decimal;
}

export function parseDataset(text: string): Decimal[] {
  const normalized = text.replace(/[\[\]]/g, ' ').trim();
  if (!normalized) throw new CalcError('INCOMPLETE', 'Enter at least one data value');
  const pieces = normalized.split(/[\s,;]+/).filter(Boolean);
  if (pieces.length > 10_000) throw new CalcError('BOUNDS', 'Datasets are limited to 10,000 values');
  try { return pieces.map((item) => new Decimal(item)); }
  catch { throw new CalcError('SYNTAX', 'Dataset contains an invalid number'); }
}

const medianOfSorted = (values: Decimal[]): Decimal => {
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle]! : values[middle - 1]!.add(values[middle]!).div(2);
};

export function statistics(values: readonly Decimal.Value[]): StatisticsResult {
  if (!values.length) throw new CalcError('INCOMPLETE', 'Enter at least one data value');
  const sorted = values.map((value) => new Decimal(value)).sort((a, b) => a.comparedTo(b));
  const sum = sorted.reduce((total, value) => total.add(value), new Decimal(0));
  const mean = sum.div(sorted.length);
  const squares = sorted.reduce((total, value) => total.add(value.sub(mean).pow(2)), new Decimal(0));
  const populationVariance = squares.div(sorted.length);
  const lower = sorted.slice(0, Math.floor(sorted.length / 2));
  const upper = sorted.slice(Math.ceil(sorted.length / 2));
  const q1 = lower.length ? medianOfSorted(lower) : sorted[0]!;
  const q3 = upper.length ? medianOfSorted(upper) : sorted[0]!;
  return {
    count: sorted.length, sum, mean, median: medianOfSorted(sorted), min: sorted[0]!, max: sorted.at(-1)!,
    range: sorted.at(-1)!.sub(sorted[0]!), populationVariance,
    ...(sorted.length > 1 ? { sampleVariance: squares.div(sorted.length - 1), sampleStdDev: squares.div(sorted.length - 1).sqrt() } : {}),
    populationStdDev: populationVariance.sqrt(), q1, q3, iqr: q3.sub(q1)
  };
}
