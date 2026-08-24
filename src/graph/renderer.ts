import type { GraphPoint, Viewport } from './sampler';

export interface GraphSeries { colour: string; points: GraphPoint[]; visible: boolean }

export function renderGraph(canvas: HTMLCanvasElement, viewport: Viewport, series: readonly GraphSeries[], cursor?: { x: number; y: number }): void {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewport.width * ratio); canvas.height = Math.round(viewport.height * ratio);
  canvas.style.width = `${viewport.width}px`; canvas.style.height = `${viewport.height}px`;
  const context = canvas.getContext('2d'); if (!context) return;
  context.scale(ratio, ratio); context.clearRect(0, 0, viewport.width, viewport.height);
  context.fillStyle = getComputedStyle(canvas).getPropertyValue('--graph-bg') || '#071312'; context.fillRect(0, 0, viewport.width, viewport.height);
  drawGrid(context, viewport);
  context.save(); context.beginPath(); context.rect(0, 0, viewport.width, viewport.height); context.clip();
  for (const item of series) {
    if (!item.visible) continue;
    context.beginPath(); context.strokeStyle = item.colour; context.lineWidth = 2; context.shadowColor = item.colour; context.shadowBlur = 5;
    for (const point of item.points) {
      if (!Number.isFinite(point.y) || point.screenY < -viewport.height * 4 || point.screenY > viewport.height * 5) continue;
      if (point.breakBefore) context.moveTo(point.screenX, point.screenY); else context.lineTo(point.screenX, point.screenY);
    }
    context.stroke();
  }
  context.restore();
  if (cursor) {
    context.setLineDash([3, 4]); context.strokeStyle = '#f8b84e99'; context.lineWidth = 1;
    context.beginPath(); context.moveTo(cursor.x, 0); context.lineTo(cursor.x, viewport.height); context.moveTo(0, cursor.y); context.lineTo(viewport.width, cursor.y); context.stroke(); context.setLineDash([]);
  }
}

function drawGrid(context: CanvasRenderingContext2D, viewport: Viewport): void {
  const colour = getComputedStyle(context.canvas).getPropertyValue('--graph-grid') || '#49e3cf22';
  context.lineWidth = 1; context.strokeStyle = colour; context.fillStyle = '#9bc6bd'; context.font = '10px monospace';
  const xStep = niceStep((viewport.xMax - viewport.xMin) / 8); const yStep = niceStep((viewport.yMax - viewport.yMin) / 6);
  for (let x = Math.ceil(viewport.xMin / xStep) * xStep; x <= viewport.xMax; x += xStep) {
    const sx = (x - viewport.xMin) / (viewport.xMax - viewport.xMin) * viewport.width;
    context.beginPath(); context.moveTo(sx, 0); context.lineTo(sx, viewport.height); context.stroke();
    if (Math.abs(x) > xStep / 100) context.fillText(Number(x.toPrecision(5)).toString(), sx + 3, Math.min(viewport.height - 4, Math.max(12, axisY(viewport) - 4)));
  }
  for (let y = Math.ceil(viewport.yMin / yStep) * yStep; y <= viewport.yMax; y += yStep) {
    const sy = viewport.height - (y - viewport.yMin) / (viewport.yMax - viewport.yMin) * viewport.height;
    context.beginPath(); context.moveTo(0, sy); context.lineTo(viewport.width, sy); context.stroke();
    if (Math.abs(y) > yStep / 100) context.fillText(Number(y.toPrecision(5)).toString(), Math.min(viewport.width - 50, Math.max(4, axisX(viewport) + 4)), sy - 3);
  }
  context.strokeStyle = '#e7fff0aa'; context.lineWidth = 1.5;
  if (viewport.xMin <= 0 && viewport.xMax >= 0) { const x = axisX(viewport); context.beginPath(); context.moveTo(x, 0); context.lineTo(x, viewport.height); context.stroke(); }
  if (viewport.yMin <= 0 && viewport.yMax >= 0) { const y = axisY(viewport); context.beginPath(); context.moveTo(0, y); context.lineTo(viewport.width, y); context.stroke(); }
}

const axisX = (v: Viewport): number => (0 - v.xMin) / (v.xMax - v.xMin) * v.width;
const axisY = (v: Viewport): number => v.height - (0 - v.yMin) / (v.yMax - v.yMin) * v.height;
const niceStep = (rough: number): number => {
  const power = 10 ** Math.floor(Math.log10(rough)); const fraction = rough / power;
  return (fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10) * power;
};
