export interface LinePoint {
  time: string;
  value: number;
}

export function calculateSMA(
  candles: Array<{ time: string; close: number }>,
  period: number
): LinePoint[] {
  if (period <= 0) return [];

  const result: LinePoint[] = [];
  const window: number[] = [];
  let sum = 0;

  for (let i = 0; i < candles.length; i++) {
    const close = candles[i]?.close;
    if (typeof close !== 'number' || Number.isNaN(close)) continue;

    window.push(close);
    sum += close;

    if (window.length > period) {
      const removed = window.shift();
      if (typeof removed === 'number') sum -= removed;
    }

    if (window.length === period) {
      result.push({ time: candles[i].time, value: sum / period });
    }
  }

  return result;
}
