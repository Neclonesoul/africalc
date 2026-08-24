import { CalcError } from './types';

export type TokenType = 'number' | 'identifier' | 'operator' | 'left' | 'right' | 'comma' | 'eof';
export interface Token { type: TokenType; value: string; position: number }

const isDigit = (char: string | undefined) => Boolean(char && /[0-9]/.test(char));
const isNameStart = (char: string | undefined) => Boolean(char && /[A-Za-z_πφµ]/.test(char));
const isName = (char: string | undefined) => Boolean(char && /[A-Za-z0-9_πφµ]/.test(char));

export function tokenize(input: string): Token[] {
  if (input.length > 4096) throw new CalcError('BOUNDS', 'Expression is limited to 4096 characters');
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const char = input[i]!;
    if (/\s/.test(char)) { i++; continue; }
    if (char === '(') { tokens.push({ type: 'left', value: char, position: i++ }); continue; }
    if (char === ')') { tokens.push({ type: 'right', value: char, position: i++ }); continue; }
    if (char === ',') { tokens.push({ type: 'comma', value: char, position: i++ }); continue; }
    if ('+-*/%^!'.includes(char)) { tokens.push({ type: 'operator', value: char, position: i++ }); continue; }
    if (char === '×' || char === '÷' || char === '−') {
      tokens.push({ type: 'operator', value: char === '×' ? '*' : char === '÷' ? '/' : '-', position: i++ });
      continue;
    }
    if (char === '√') { tokens.push({ type: 'identifier', value: 'sqrt', position: i++ }); continue; }
    if (char === '°') { tokens.push({ type: 'identifier', value: 'deg', position: i++ }); continue; }
    if (isDigit(char) || (char === '.' && isDigit(input[i + 1]))) {
      const start = i;
      if (char === '0' && /[xXbBoO]/.test(input[i + 1] || '')) {
        i += 2;
        const pattern = input[start + 1]!.toLowerCase() === 'x' ? /[0-9a-fA-F]/ : input[start + 1]!.toLowerCase() === 'b' ? /[01]/ : /[0-7]/;
        while (i < input.length && pattern.test(input[i]!)) i++;
      } else {
        while (isDigit(input[i])) i++;
        if (input[i] === '.') { i++; while (isDigit(input[i])) i++; }
        if (/[eE]/.test(input[i] || '')) {
          i++;
          if (/[+-]/.test(input[i] || '')) i++;
          if (!isDigit(input[i])) throw new CalcError('SYNTAX', 'Malformed exponent', i);
          while (isDigit(input[i])) i++;
        }
      }
      tokens.push({ type: 'number', value: input.slice(start, i), position: start });
      continue;
    }
    if (isNameStart(char)) {
      const start = i++;
      while (isName(input[i])) i++;
      tokens.push({ type: 'identifier', value: input.slice(start, i).toLowerCase(), position: start });
      continue;
    }
    throw new CalcError('SYNTAX', `Unexpected character “${char}”`, i);
  }
  if (tokens.length > 1024) throw new CalcError('BOUNDS', 'Expression contains too many tokens');
  tokens.push({ type: 'eof', value: '', position: input.length });
  return tokens;
}
