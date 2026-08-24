import { evaluateNode } from '../math/evaluator';
import { parse, type Node } from '../math/parser';
import { Scalar } from '../math/numbers';
import { DEFAULT_SETTINGS, type AngleMode } from '../math/types';

export interface Viewport { xMin: number; xMax: number; yMin: number; yMax: number; width: number; height: number }
export interface GraphPoint { x: number; y: number; screenX: number; screenY: number; breakBefore: boolean }

export function compileGraphExpression(expression: string): Node { return parse(expression); }

export function sampleGraph(expression: Node, viewport: Viewport, angleMode: AngleMode = 'rad'): GraphPoint[] {
  const count = Math.min(Math.max(Math.ceil(viewport.width * 1.5), 240), 2400);
  const points: GraphPoint[] = [];
  let previousY: number | undefined;
  for (let index = 0; index <= count; index++) {
    const x = viewport.xMin + (index / count) * (viewport.xMax - viewport.xMin);
    let y = Number.NaN;
    try {
      y = evaluateNode(expression, {
        settings: { ...DEFAULT_SETTINGS, angleMode }, variables: new Map([['x', Scalar.fromDecimal(x)]])
      }).decimal.toNumber();
    } catch { y = Number.NaN; }
    const screenX = (x - viewport.xMin) / (viewport.xMax - viewport.xMin) * viewport.width;
    const screenY = viewport.height - (y - viewport.yMin) / (viewport.yMax - viewport.yMin) * viewport.height;
    const verticalJump = previousY === undefined ? 0 : Math.abs(y - previousY);
    const breakBefore = !Number.isFinite(y) || previousY === undefined || !Number.isFinite(previousY) || verticalJump > (viewport.yMax - viewport.yMin) * 1.25;
    points.push({ x, y, screenX, screenY, breakBefore });
    previousY = y;
  }
  return points;
}
