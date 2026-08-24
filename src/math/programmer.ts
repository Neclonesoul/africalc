import { CalcError } from './types';

export type IntegerBase = 2 | 8 | 10 | 16;
const MAX_BITS = 256;
const assertBound = (value: bigint): bigint => {
  if (value.toString(2).replace('-', '').length > MAX_BITS) throw new CalcError('BOUNDS', `Programmer values are limited to ${MAX_BITS} bits`);
  return value;
};

export function parseInteger(input: string, base?: IntegerBase): bigint {
  const text = input.trim().replace(/[\s_]/g, '').toLowerCase();
  try {
    if (/^-?0x[0-9a-f]+$/.test(text) || /^-?0b[01]+$/.test(text) || /^-?0o[0-7]+$/.test(text)) return assertBound(BigInt(text));
    if (!base || base === 10) return assertBound(BigInt(text));
    const sign = text.startsWith('-') ? -1n : 1n;
    const body = text.replace(/^-/, '');
    const valid = base === 16 ? /^[0-9a-f]+$/ : base === 8 ? /^[0-7]+$/ : /^[01]+$/;
    if (!valid.test(body)) throw new Error();
    return assertBound(sign * BigInt(`${base === 16 ? '0x' : base === 8 ? '0o' : '0b'}${body}`));
  } catch { throw new CalcError('SYNTAX', `Invalid base-${base || 'detected'} integer`); }
}

export function formatInteger(value: bigint): { dec: string; hex: string; oct: string; bin: string } {
  assertBound(value);
  const sign = value < 0n ? '-' : ''; const absolute = value < 0n ? -value : value;
  const group = (text: string, size: number): string => text.replace(new RegExp(`\\B(?=(?:.{${size}})+$)`, 'g'), ' ');
  return { dec: value.toString(), hex: `${sign}${group(absolute.toString(16).toUpperCase(), 4)}`, oct: `${sign}${group(absolute.toString(8), 3)}`, bin: `${sign}${group(absolute.toString(2), 4)}` };
}

export function bitOperation(op: 'and' | 'or' | 'xor' | 'not' | 'shl' | 'shr', a: bigint, b = 0n): bigint {
  if ((op === 'shl' || op === 'shr') && (b < 0n || b > 255n)) throw new CalcError('BOUNDS', 'Shift count must be from 0 to 255');
  return assertBound(op === 'and' ? a & b : op === 'or' ? a | b : op === 'xor' ? a ^ b : op === 'not' ? ~a : op === 'shl' ? a << b : a >> b);
}
