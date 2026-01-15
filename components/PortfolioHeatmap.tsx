'use client';

import { useRouter } from 'next/navigation';

interface HeatmapItem {
  ticker: string;
  value: number;
  changePercent: number;
}

interface PortfolioHeatmapProps {
  data: HeatmapItem[];
}

export default function PortfolioHeatmap({ data }: PortfolioHeatmapProps) {
  const router = useRouter();

  const getColorIntensity = (changePercent: number) => {
    const absChange = Math.abs(changePercent);
    const maxChange = 10;
    const intensity = Math.min(absChange / maxChange, 1);

    if (changePercent >= 0) {
      return `rgba(34, 197, 94, ${0.3 + intensity * 0.7})`;
    } else {
      return `rgba(239, 68, 68, ${0.3 + intensity * 0.7})`;
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {data.map((item) => (
        <div
          key={item.ticker}
          className="p-6 rounded-lg border-2 cursor-pointer hover:scale-105 transition-all"
          style={{
            backgroundColor: getColorIntensity(item.changePercent),
            borderColor: item.changePercent >= 0 ? '#22c55e' : '#ef4444',
          }}
          onClick={() => router.push(`/ticker/${item.ticker}`)}
        >
          <div className="text-center">
            <h3 className="text-2xl font-bold font-mono mb-2">
              {item.ticker}
            </h3>
            <p className="text-sm text-neutral/70 mb-1">Value</p>
            <p className="text-lg font-mono mb-4">
              KES {item.value.toLocaleString()}
            </p>
            <p className="text-sm text-neutral/70 mb-1">Change</p>
            <p
              className={`text-xl font-mono font-semibold ${
                item.changePercent >= 0 ? 'text-bullish' : 'text-bearish'
              }`}
            >
              {item.changePercent >= 0 ? '+' : ''}
              {item.changePercent.toFixed(2)}%
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
