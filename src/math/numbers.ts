import Decimal from 'decimal.js';
import { CalcError } from './types';

Decimal.set({ precision: 80, rounding: Decimal.ROUND_HALF_EVEN, toExpNeg: -30, toExpPos: 40 });

const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
};

export class Rational {
  readonly n: bigint;
  readonly d: bigint;

  constructor(n: bigint, d: bigint = 1n) {
    if (d === 0n) throw new CalcError('DIV_ZERO', 'Division by zero');
    const sign = d < 0n ? -1n : 1n;
    const factor = gcd(n, d);
    this.n = (n / factor) * sign;
    this.d = (d / factor) * sign;
  }

  static fromLiteral(input: string): Rational {
    const text = input.toLowerCase();
    if (text.startsWith('0x')) return new Rational(BigInt(text));
    if (text.startsWith('0b')) return new Rational(BigInt(text));
    if (text.startsWith('0o')) return new Rational(BigInt(text));
    const match = /^([0-9]*)(?:\.([0-9]*))?(?:e([+-]?\d+))?$/.exec(text);
    if (!match) throw new CalcError('SYNTAX', `Invalid number: ${input}`);
    const whole = match[1] || '0';
    const fractional = match[2] || '';
    const exponent = Number(match[3] || 0) - fractional.length;
    const digits = BigInt(`${whole}${fractional}` || '0');
    return exponent >= 0
      ? new Rational(digits * 10n ** BigInt(exponent))
      : new Rational(digits, 10n ** BigInt(-exponent));
  }

  add(other: Rational): Rational { return new Rational(this.n * other.d + other.n * this.d, this.d * other.d); }
  sub(other: Rational): Rational { return new Rational(this.n * other.d - other.n * this.d, this.d * other.d); }
  mul(other: Rational): Rational { return new Rational(this.n * other.n, this.d * other.d); }
  div(other: Rational): Rational { return new Rational(this.n * other.d, this.d * other.n); }
  neg(): Rational { return new Rational(-this.n, this.d); }
  abs(): Rational { return new Rational(this.n < 0n ? -this.n : this.n, this.d); }
  isInteger(): boolean { return this.d === 1n; }
  toString(): string { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
  toDecimal(): Decimal { return new Decimal(this.n.toString()).div(this.d.toString()); }
}

export class Scalar {
  private constructor(
    readonly decimal: Decimal,
    readonly rational?: Rational
  ) {}

  static fromLiteral(text: string): Scalar {
    const rational = Rational.fromLiteral(text);
    return new Scalar(rational.toDecimal(), rational);
  }

  static fromRational(rational: Rational): Scalar { return new Scalar(rational.toDecimal(), rational); }
  static fromDecimal(value: Decimal.Value): Scalar { return new Scalar(new Decimal(value)); }
  static integer(value: bigint | number): Scalar { return Scalar.fromRational(new Rational(BigInt(value))); }

  add(b: Scalar): Scalar {
    return this.rational && b.rational
      ? Scalar.fromRational(this.rational.add(b.rational))
      : Scalar.fromDecimal(this.decimal.add(b.decimal));
  }
  sub(b: Scalar): Scalar {
    return this.rational && b.rational
      ? Scalar.fromRational(this.rational.sub(b.rational))
      : Scalar.fromDecimal(this.decimal.sub(b.decimal));
  }
  mul(b: Scalar): Scalar {
    return this.rational && b.rational
      ? Scalar.fromRational(this.rational.mul(b.rational))
      : Scalar.fromDecimal(this.decimal.mul(b.decimal));
  }
  div(b: Scalar): Scalar {
    if (b.decimal.isZero()) throw new CalcError('DIV_ZERO', 'Division by zero');
    return this.rational && b.rational
      ? Scalar.fromRational(this.rational.div(b.rational))
      : Scalar.fromDecimal(this.decimal.div(b.decimal));
  }
  mod(b: Scalar): Scalar {
    if (b.decimal.isZero()) throw new CalcError('DIV_ZERO', 'Modulo by zero');
    if (this.rational?.isInteger() && b.rational?.isInteger()) {
      return Scalar.integer(this.rational.n % b.rational.n);
    }
    return Scalar.fromDecimal(this.decimal.mod(b.decimal));
  }
  neg(): Scalar { return this.rational ? Scalar.fromRational(this.rational.neg()) : Scalar.fromDecimal(this.decimal.neg()); }
  abs(): Scalar { return this.rational ? Scalar.fromRational(this.rational.abs()) : Scalar.fromDecimal(this.decimal.abs()); }

  pow(b: Scalar): Scalar {
    const exponent = b.decimal;
    if (exponent.abs().gt(100_000)) throw new CalcError('BOUNDS', 'Exponent exceeds safe calculation bound');
    if (this.rational && b.rational?.isInteger()) {
      const e = b.rational.n;
      if (e >= -10_000n && e <= 10_000n) {
        if (e >= 0n) return Scalar.fromRational(new Rational(this.rational.n ** e, this.rational.d ** e));
        if (this.rational.n === 0n) throw new CalcError('DIV_ZERO', 'Zero cannot be raised to a negative power');
        const p = -e;
        return Scalar.fromRational(new Rational(this.rational.d ** p, this.rational.n ** p));
      }
    }
    if (this.decimal.isNegative() && !exponent.isInteger()) throw new CalcError('DOMAIN', 'Fractional power of a negative value is not real');
    return Scalar.fromDecimal(this.decimal.pow(exponent));
  }
}

export const isTerminating = (r: Rational): boolean => {
  let d = r.d;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  return d === 1n;
};

export const factorial = (value: Scalar): Scalar => {
  if (!value.rational?.isInteger() || value.rational.n < 0n) {
    throw new CalcError('DOMAIN', 'Factorial requires a non-negative integer');
  }
  if (value.rational.n > 5_000n) throw new CalcError('BOUNDS', 'Factorial is limited to 5000!');
  let result = 1n;
  for (let i = 2n; i <= value.rational.n; i++) result *= i;
  return Scalar.integer(result);
};
