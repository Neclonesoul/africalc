import { CalcError } from './types';
import { tokenize, type Token } from './lexer';

export type Node =
  | { kind: 'number'; value: string }
  | { kind: 'name'; name: string }
  | { kind: 'unary'; op: '+' | '-'; value: Node }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '%' | '^'; left: Node; right: Node }
  | { kind: 'factorial'; value: Node }
  | { kind: 'percent'; value: Node }
  | { kind: 'angle'; unit: 'deg' | 'rad' | 'grad'; value: Node }
  | { kind: 'call'; name: string; args: Node[] };

const bindingPower: Record<string, [number, number]> = {
  '+': [10, 11], '-': [10, 11], '*': [20, 21], '/': [20, 21], '%': [20, 21], '^': [30, 30]
};

class Parser {
  private index = 0;
  private depth = 0;
  constructor(private readonly tokens: Token[]) {}
  private get current(): Token { return this.tokens[this.index]!; }
  private take(): Token { return this.tokens[this.index++]!; }

  parse(): Node {
    if (this.current.type === 'eof') throw new CalcError('INCOMPLETE', 'Enter an expression');
    const node = this.expression(0);
    const finalToken = this.current;
    if ((finalToken.type as string) !== 'eof') throw new CalcError('SYNTAX', `Unexpected token “${finalToken.value}”`, finalToken.position);
    return node;
  }

  private expression(minimum: number): Node {
    if (++this.depth > 64) throw new CalcError('BOUNDS', 'Expression nesting exceeds 64 levels');
    let left = this.prefix();
    while (true) {
      const token = this.current;
      if (token.type === 'operator' && token.value === '!') {
        if (40 < minimum) break;
        this.take(); left = { kind: 'factorial', value: left }; continue;
      }
      if (token.type === 'operator' && token.value === '%' && this.isPostfixPercent()) {
        if (40 < minimum) break;
        this.take(); left = { kind: 'percent', value: left }; continue;
      }
      if (token.type === 'identifier' && ['deg', 'rad', 'grad'].includes(token.value)) {
        if (40 < minimum) break;
        this.take(); left = { kind: 'angle', unit: token.value as 'deg' | 'rad' | 'grad', value: left }; continue;
      }
      if (token.type !== 'operator' || !bindingPower[token.value]) break;
      const [leftPower, rightPower] = bindingPower[token.value]!;
      if (leftPower < minimum) break;
      this.take();
      left = { kind: 'binary', op: token.value as '+' | '-' | '*' | '/' | '%' | '^', left, right: this.expression(rightPower) };
    }
    this.depth--;
    return left;
  }

  private isPostfixPercent(): boolean {
    const next = this.tokens[this.index + 1];
    return !next || next.type === 'eof' || next.type === 'right' || next.type === 'comma' ||
      (next.type === 'operator' && next.value !== '!');
  }

  private prefix(): Node {
    const token = this.take();
    if (token.type === 'number') return { kind: 'number', value: token.value };
    if (token.type === 'operator' && (token.value === '+' || token.value === '-')) {
      return { kind: 'unary', op: token.value, value: this.expression(25) };
    }
    if (token.type === 'identifier') {
      if ((this.current.type as string) !== 'left') return { kind: 'name', name: token.value };
      this.take();
      const args: Node[] = [];
      if ((this.current.type as string) !== 'right') {
        do {
          args.push(this.expression(0));
          if ((this.current.type as string) !== 'comma') break;
          this.take();
        } while (true);
      }
      if ((this.current.type as string) !== 'right') throw new CalcError('INCOMPLETE', `Missing “)” after ${token.value}`, this.current.position);
      this.take();
      return { kind: 'call', name: token.value, args };
    }
    if (token.type === 'left') {
      const node = this.expression(0);
      if (this.current.type !== 'right') throw new CalcError('INCOMPLETE', 'Missing closing parenthesis', this.current.position);
      this.take();
      return node;
    }
    if (token.type === 'eof') throw new CalcError('INCOMPLETE', 'Expression ends unexpectedly', token.position);
    throw new CalcError('SYNTAX', `Expected a value, found “${token.value}”`, token.position);
  }
}

export const parse = (input: string): Node => new Parser(tokenize(input)).parse();
