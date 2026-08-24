export type AngleMode = 'deg' | 'rad' | 'grad';
export type DisplayMode = 'smart' | 'decimal' | 'fraction' | 'percent' | 'scientific' | 'engineering';

export interface EngineSettings {
  angleMode: AngleMode;
  precision: number;
  displayMode: DisplayMode;
}

export interface EvaluationContext {
  settings: EngineSettings;
  variables: ReadonlyMap<string, import('./numbers').Scalar>;
  ans?: import('./numbers').Scalar;
}

export interface EvaluationResult {
  value: import('./numbers').Scalar;
  formatted: string;
  exact?: string;
  normalizedExpression: string;
}

export class CalcError extends Error {
  constructor(
    public readonly code:
      | 'SYNTAX'
      | 'DOMAIN'
      | 'DIV_ZERO'
      | 'BOUNDS'
      | 'UNKNOWN'
      | 'INCOMPLETE',
    message: string,
    public readonly position?: number
  ) {
    super(message);
    this.name = 'CalcError';
  }
}

export const DEFAULT_SETTINGS: EngineSettings = {
  angleMode: 'deg',
  precision: 34,
  displayMode: 'smart'
};
