import Decimal from 'decimal.js';
import { CalcError, type AngleMode } from './types';
import { factorial, Scalar } from './numbers';

export const angleToRadians = (value: Scalar, unit: AngleMode): Scalar => {
  const factor = unit === 'deg' ? Decimal.acos(-1).div(180) : unit === 'grad' ? Decimal.acos(-1).div(200) : new Decimal(1);
  return Scalar.fromDecimal(value.decimal.mul(factor));
};

const requireCount = (name: string, args: Scalar[], min: number, max = min): void => {
  if (args.length < min || args.length > max) {
    throw new CalcError('DOMAIN', `${name} expects ${min === max ? min : `${min}–${max}`} argument${max === 1 ? '' : 's'}`);
  }
};

export function callFunction(name: string, args: Scalar[], angleMode: AngleMode, angleAlreadyRadians = false): Scalar {
  const unary = (): Scalar => { requireCount(name, args, 1); return args[0]!; };
  const trigArg = (): Decimal => {
    const value = unary();
    return (angleAlreadyRadians ? value : angleToRadians(value, angleMode)).decimal;
  };
  switch (name) {
    case 'sqrt': {
      const value = unary();
      if (value.decimal.isNegative()) throw new CalcError('DOMAIN', 'Square root requires a non-negative real value');
      return Scalar.fromDecimal(value.decimal.sqrt());
    }
    case 'cbrt': return Scalar.fromDecimal(unary().decimal.cbrt());
    case 'root': {
      requireCount(name, args, 2);
      const [value, degree] = args as [Scalar, Scalar];
      if (degree.decimal.isZero()) throw new CalcError('DOMAIN', 'Root degree cannot be zero');
      if (value.decimal.isNegative() && (!degree.rational?.isInteger() || degree.rational.n % 2n === 0n)) {
        throw new CalcError('DOMAIN', 'This root is not real');
      }
      const magnitude = value.decimal.abs().pow(new Decimal(1).div(degree.decimal));
      return Scalar.fromDecimal(value.decimal.isNegative() ? magnitude.neg() : magnitude);
    }
    case 'sin': return Scalar.fromDecimal(Decimal.sin(trigArg()));
    case 'cos': return Scalar.fromDecimal(Decimal.cos(trigArg()));
    case 'tan': return Scalar.fromDecimal(Decimal.tan(trigArg()));
    case 'asin': {
      const input = unary().decimal;
      if (input.abs().gt(1)) throw new CalcError('DOMAIN', 'Inverse sine requires a value from -1 to 1');
      const result = Decimal.asin(input);
      return Scalar.fromDecimal(angleMode === 'rad' ? result : result.mul(angleMode === 'deg' ? 180 : 200).div(Decimal.acos(-1)));
    }
    case 'acos': {
      const input = unary().decimal;
      if (input.abs().gt(1)) throw new CalcError('DOMAIN', 'Inverse cosine requires a value from -1 to 1');
      const result = Decimal.acos(input);
      return Scalar.fromDecimal(angleMode === 'rad' ? result : result.mul(angleMode === 'deg' ? 180 : 200).div(Decimal.acos(-1)));
    }
    case 'atan': {
      const result = Decimal.atan(unary().decimal);
      return Scalar.fromDecimal(angleMode === 'rad' ? result : result.mul(angleMode === 'deg' ? 180 : 200).div(Decimal.acos(-1)));
    }
    case 'sinh': return Scalar.fromDecimal(Decimal.sinh(unary().decimal));
    case 'cosh': return Scalar.fromDecimal(Decimal.cosh(unary().decimal));
    case 'tanh': return Scalar.fromDecimal(Decimal.tanh(unary().decimal));
    case 'ln': return checkedLog(unary(), 'Natural logarithm', (x) => Decimal.ln(x));
    case 'log':
    case 'log10': return checkedLog(unary(), 'Base-10 logarithm', (x) => Decimal.log10(x));
    case 'log2': return checkedLog(unary(), 'Base-2 logarithm', (x) => Decimal.log2(x));
    case 'logn': {
      requireCount(name, args, 2);
      const [value, base] = args as [Scalar, Scalar];
      if (value.decimal.lte(0) || base.decimal.lte(0) || base.decimal.eq(1)) throw new CalcError('DOMAIN', 'Logarithm value and base are outside the real domain');
      return Scalar.fromDecimal(Decimal.ln(value.decimal).div(Decimal.ln(base.decimal)));
    }
    case 'exp': return Scalar.fromDecimal(Decimal.exp(unary().decimal));
    case 'abs': return unary().abs();
    case 'floor': return Scalar.fromDecimal(unary().decimal.floor());
    case 'ceil': return Scalar.fromDecimal(unary().decimal.ceil());
    case 'round': {
      requireCount(name, args, 1, 2);
      const digits = args[1]?.decimal.toNumber() ?? 0;
      if (!Number.isInteger(digits) || Math.abs(digits) > 100) throw new CalcError('BOUNDS', 'Round precision must be an integer from -100 to 100');
      return Scalar.fromDecimal(args[0]!.decimal.toDecimalPlaces(digits));
    }
    case 'min': if (!args.length) throw new CalcError('DOMAIN', 'min expects at least one argument'); return args.reduce((a, b) => a.decimal.lte(b.decimal) ? a : b);
    case 'max': if (!args.length) throw new CalcError('DOMAIN', 'max expects at least one argument'); return args.reduce((a, b) => a.decimal.gte(b.decimal) ? a : b);
    case 'fact': return factorial(unary());
    default: throw new CalcError('UNKNOWN', `Unknown function “${name}”`);
  }
}

function checkedLog(value: Scalar, label: string, operation: (value: Decimal) => Decimal): Scalar {
  if (value.decimal.lte(0)) throw new CalcError('DOMAIN', `${label} requires a positive value`);
  return Scalar.fromDecimal(operation(value.decimal));
}

export const FUNCTION_NAMES = new Set([
  'sqrt', 'cbrt', 'root', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
  'ln', 'log', 'log10', 'log2', 'logn', 'exp', 'abs', 'floor', 'ceil', 'round', 'min', 'max', 'fact'
]);
