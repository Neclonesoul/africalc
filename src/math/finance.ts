import Decimal from 'decimal.js';
import { CalcError } from './types';

const d = (value: Decimal.Value): Decimal => new Decimal(value);
const requireRate = (rate: Decimal): void => { if (rate.lte(-1)) throw new CalcError('DOMAIN', 'Rate must be greater than -100%'); };

export const percentChange = (oldValue: Decimal.Value, newValue: Decimal.Value): Decimal => {
  if (d(oldValue).isZero()) throw new CalcError('DIV_ZERO', 'Original value cannot be zero');
  return d(newValue).sub(oldValue).div(oldValue).mul(100);
};
export const discount = (price: Decimal.Value, ratePercent: Decimal.Value): Decimal => d(price).mul(d(1).sub(d(ratePercent).div(100)));
export const markupPrice = (cost: Decimal.Value, ratePercent: Decimal.Value): Decimal => d(cost).mul(d(1).add(d(ratePercent).div(100)));
export const marginPercent = (cost: Decimal.Value, selling: Decimal.Value): Decimal => {
  if (d(selling).isZero()) throw new CalcError('DIV_ZERO', 'Selling price cannot be zero');
  return d(selling).sub(cost).div(selling).mul(100);
};
export const simpleInterest = (principal: Decimal.Value, annualRatePercent: Decimal.Value, years: Decimal.Value): Decimal =>
  d(principal).mul(d(annualRatePercent).div(100)).mul(years);
export const compoundFutureValue = (principal: Decimal.Value, annualRatePercent: Decimal.Value, years: Decimal.Value, periodsPerYear: Decimal.Value = 12): Decimal => {
  const rate = d(annualRatePercent).div(100); requireRate(rate);
  const periods = d(periodsPerYear); if (periods.lte(0)) throw new CalcError('DOMAIN', 'Compounding frequency must be positive');
  return d(principal).mul(d(1).add(rate.div(periods)).pow(periods.mul(years)));
};
export const presentValue = (future: Decimal.Value, annualRatePercent: Decimal.Value, years: Decimal.Value, periodsPerYear: Decimal.Value = 12): Decimal => {
  const rate = d(annualRatePercent).div(100); requireRate(rate);
  const periods = d(periodsPerYear); return d(future).div(d(1).add(rate.div(periods)).pow(periods.mul(years)));
};
export const loanPayment = (principal: Decimal.Value, annualRatePercent: Decimal.Value, months: Decimal.Value): Decimal => {
  const count = d(months); if (count.lte(0)) throw new CalcError('DOMAIN', 'Loan term must be positive');
  const rate = d(annualRatePercent).div(1200);
  if (rate.isZero()) return d(principal).div(count);
  return d(principal).mul(rate).div(d(1).sub(d(1).add(rate).pow(count.neg())));
};
export const cagr = (begin: Decimal.Value, end: Decimal.Value, years: Decimal.Value): Decimal => {
  if (d(begin).lte(0) || d(end).lt(0) || d(years).lte(0)) throw new CalcError('DOMAIN', 'CAGR requires a positive start, non-negative end and positive term');
  return d(end).div(begin).pow(d(1).div(years)).sub(1).mul(100);
};
export const addVat = (exclusive: Decimal.Value, ratePercent: Decimal.Value): Decimal => d(exclusive).mul(d(1).add(d(ratePercent).div(100)));
export const removeVat = (inclusive: Decimal.Value, ratePercent: Decimal.Value): Decimal => d(inclusive).div(d(1).add(d(ratePercent).div(100)));
export const vatAmount = (exclusive: Decimal.Value, ratePercent: Decimal.Value): Decimal => d(exclusive).mul(d(ratePercent).div(100));
