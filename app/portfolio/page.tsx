'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { fetchPortfolioHoldings, PortfolioHolding } from '@/lib/portfolio';
import Skeleton from '@/components/Skeleton';

export default function PortfolioPage() {
  const router = useRouter();
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPortfolio = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const portfolioData = await fetchPortfolioHoldings();
        setHoldings(portfolioData);
      } catch (error) {
        console.error('Error loading portfolio:', error);
        setError(
          error instanceof Error
            ? error.message
            : 'Failed to load portfolio. Please check your Supabase connection.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadPortfolio();
  }, []);

  const totalValue = holdings.reduce((sum, h) => sum + h.totalValue, 0);
  const totalPnl = holdings.reduce((sum, h) => sum + h.pnl, 0);
  const totalPnlPercent =
    holdings.reduce((sum, h) => sum + h.avgPrice * h.quantity, 0) > 0
      ? (totalPnl /
          holdings.reduce((sum, h) => sum + h.avgPrice * h.quantity, 0)) *
        100
      : 0;

  return (
    <div className="min-h-screen bg-navy">
      <header className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-neutral/20 rounded hover:bg-neutral/30"
            >
              ← Dashboard
            </button>
            <h1 className="text-3xl font-bold">Portfolio</h1>
          </div>
        </div>
      </header>

      <Navigation />

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h3 className="text-sm text-neutral/70 mb-2">Total Value</h3>
            {isLoading ? (
              <Skeleton className="h-8 w-44" />
            ) : (
              <p className="text-2xl font-mono font-bold">
                KES {totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h3 className="text-sm text-neutral/70 mb-2">Total P&L</h3>
            {isLoading ? (
              <Skeleton className="h-8 w-36" />
            ) : (
              <p
                className={`text-2xl font-mono font-bold ${
                  totalPnl >= 0 ? 'text-bullish' : 'text-bearish'
                }`}
              >
                {totalPnl >= 0 ? '+' : ''}
                {totalPnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h3 className="text-sm text-neutral/70 mb-2">Total P&L %</h3>
            {isLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <p
                className={`text-2xl font-mono font-bold ${
                  totalPnlPercent >= 0 ? 'text-bullish' : 'text-bearish'
                }`}
              >
                {totalPnlPercent >= 0 ? '+' : ''}
                {totalPnlPercent.toFixed(2)}%
              </p>
            )}
          </div>
        </div>

        <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Holdings</h2>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="bg-bearish/10 border border-bearish/30 rounded-lg p-4 max-w-md mx-auto">
                <p className="text-bearish font-semibold mb-2">Error Loading Portfolio</p>
                <p className="text-sm text-neutral/70">{error}</p>
                <p className="text-xs text-neutral/50 mt-2">
                  Make sure you've set up your .env.local file with Supabase credentials.
                  See SETUP.md for instructions.
                </p>
              </div>
            </div>
          ) : holdings.length === 0 ? (
            <div className="text-center py-12 text-neutral/50">
              <p className="mb-2">No holdings found</p>
              <p className="text-sm">Add holdings to your portfolio to see them here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral/20">
                    <th className="text-left py-3 px-4 text-sm text-neutral/70">
                      Ticker
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      Quantity
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      Avg Price
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      Current Price
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      Total Value
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      P&L
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-neutral/70">
                      P&L %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding) => (
                    <tr
                      key={holding.ticker}
                      className="border-b border-neutral/10 hover:bg-neutral/5 cursor-pointer"
                      onClick={() => router.push(`/ticker/${holding.ticker}`)}
                    >
                      <td className="py-3 px-4 font-mono font-semibold">
                        {holding.ticker}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {holding.quantity.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        KES {holding.avgPrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {holding.currentPrice > 0 ? (
                          `KES ${holding.currentPrice.toFixed(2)}`
                        ) : (
                          <span className="text-neutral/50">N/A</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {holding.currentPrice > 0 ? (
                          `KES ${holding.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        ) : (
                          <span className="text-neutral/50">N/A</span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono ${
                          holding.currentPrice > 0
                            ? holding.pnl >= 0
                              ? 'text-bullish'
                              : 'text-bearish'
                            : 'text-neutral/50'
                        }`}
                      >
                        {holding.currentPrice > 0 ? (
                          <>
                            {holding.pnl >= 0 ? '+' : ''}
                            {holding.pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </>
                        ) : (
                          'N/A'
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono ${
                          holding.currentPrice > 0
                            ? holding.pnlPercent >= 0
                              ? 'text-bullish'
                              : 'text-bearish'
                            : 'text-neutral/50'
                        }`}
                      >
                        {holding.currentPrice > 0 ? (
                          <>
                            {holding.pnlPercent >= 0 ? '+' : ''}
                            {holding.pnlPercent.toFixed(2)}%
                          </>
                        ) : (
                          'N/A'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
