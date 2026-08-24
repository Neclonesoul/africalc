import Decimal from 'decimal.js';
import { parse, type Node } from './parser';
import { Scalar, factorial } from './numbers';
import { angleToRadians, callFunction, FUNCTION_NAMES } from './functions';
import { formatScalar } from './formatting';
import { CalcError, DEFAULT_SETTINGS, type EngineSettings, type EvaluationContext, type EvaluationResult } from './types';

const CONSTANTS = new Map<string, Scalar>([
  ['pi', Scalar.fromDecimal(Decimal.acos(-1))], ['π', Scalar.fromDecimal(Decimal.acos(-1))],
  ['e', Scalar.fromDecimal(Decimal.exp(1))], ['phi', Scalar.fromDecimal('1.61803398874989484820458683436563811772')],
  ['φ', Scalar.fromDecimal('1.61803398874989484820458683436563811772')]
]);

export const RESERVED_NAMES = new Set([...CONSTANTS.keys(), ...FUNCTION_NAMES, 'ans', 'deg', 'rad', 'grad']);

export function evaluateNode(node: Node, context: EvaluationContext): Scalar {
  switch (node.kind) {
    case 'number': return Scalar.fromLiteral(node.value);
    case 'name': {
      const value = node.name === 'ans' ? context.ans : CONSTANTS.get(node.name) ?? context.variables.get(node.name);
      if (!value) throw new CalcError('UNKNOWN', `Unknown value “${node.name}”`);
      return value;
    }
    case 'unary': {
      const value = evaluateNode(node.value, context);
      return node.op === '-' ? value.neg() : value;
    }
    case 'binary': {
      const left = evaluateNode(node.left, context);
      const right = evaluateNode(node.right, context);
      switch (node.op) {
        case '+': return left.add(right);
        case '-': return left.sub(right);
        case '*': return left.mul(right);
        case '/': return left.div(right);
        case '%': return left.mod(right);
        case '^': return left.pow(right);
      }
    }
    case 'factorial': return factorial(evaluateNode(node.value, context));
    case 'percent': return evaluateNode(node.value, context).div(Scalar.integer(100));
    case 'angle': return angleToRadians(evaluateNode(node.value, context), node.unit);
    case 'call': {
      const explicitAngle = node.args.length === 1 && node.args[0]?.kind === 'angle';
      const args = node.args.map((arg) => evaluateNode(arg, context));
      return callFunction(node.name, args, context.settings.angleMode, explicitAngle);
    }
  }
}

export function normalizeNaturalExpression(input: string): string {
  const text = input.trim()
    .replace(/\bof\b/gi, '*')
    .replace(/\bsqrt\s+([\d.]+)/gi, 'sqrt($1)')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  return text;
}

export function evaluateExpression(
  expression: string,
  settings: EngineSettings = DEFAULT_SETTINGS,
  variables: ReadonlyMap<string, Scalar> = new Map(),
  ans?: Scalar
): EvaluationResult {
  const normalizedExpression = normalizeNaturalExpression(expression);
  const value = evaluateNode(parse(normalizedExpression), { settings, variables, ans });
  const preferFraction = /\//.test(normalizedExpression) && !/[.eE]/.test(normalizedExpression);
  return {
    value,
    formatted: formatScalar(value, settings.displayMode, settings.precision, preferFraction),
    exact: value.rational?.toString(),
    normalizedExpression
  };
}

export class CalculatorEngine {
  readonly variables = new Map<string, Scalar>();
  ans?: Scalar;
  settings: EngineSettings;

  constructor(settings: Partial<EngineSettings> = {}) { this.settings = { ...DEFAULT_SETTINGS, ...settings }; }

  evaluate(input: string): EvaluationResult & { assignment?: string } {
    const assignment = /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/.exec(input);
    if (assignment) {
      const name = assignment[1]!.toLowerCase();
      if (RESERVED_NAMES.has(name)) throw new CalcError('DOMAIN', `“${name}” is reserved and cannot be overwritten`);
      if (this.variables.size >= 100 && !this.variables.has(name)) throw new CalcError('BOUNDS', 'Workspace is limited to 100 variables');
      const result = evaluateExpression(assignment[2]!, this.settings, this.variables, this.ans);
      this.variables.set(name, result.value);
      this.ans = result.value;
      return { ...result, assignment: name };
    }
    const result = evaluateExpression(input, this.settings, this.variables, this.ans);
    this.ans = result.value;
    return result;
  }
}
