'use client';

import { useEffect, useState } from 'react';
import SignalRibbon from '@/components/SignalRibbon';
import Navigation from '@/components/Navigation';
import ChatWindow from '@/components/ChatWindow';
import PredictedPriceCard from '@/components/PredictedPriceCard';
import { API_BASE_URL } from '@/lib/config';
import { Quote, Advisory } from '@/types/advisory';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Gauge,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import BentoCard from '@/components/BentoCard';
import Skeleton from '@/components/Skeleton';
import { fetchPortfolioHoldings, PortfolioHolding } from '@/lib/portfolio';

const SAMPLE_TICKERS = ['SCOM', 'EQTY', 'KCB', 'COOP', 'ABSA', 'NCBA'];

export default function Dashboard() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [isLoadingMarket, setIsLoadingMarket] = useState(true);
  const [isLoadingPortfolio, setIsLoadingPortfolio] = useState(true);
  const [portfolioHoldings, setPortfolioHoldings] = useState<PortfolioHolding[]>([]);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);

  useEffect(() => {
    // Load real data from backend API
    const loadInitialData = async () => {
      try {
        setIsLoadingMarket(true);

        // Fetch quotes for all sample tickers
        const quotePromises = SAMPLE_TICKERS.map(async (ticker) => {
          const response = await fetch(`${API_BASE_URL}/api/quote/${ticker}`);
          if (!response.ok) throw new Error(`Failed to fetch ${ticker}`);
          const quote = await response.json();
          
          // Also get advisory for risk score and signal
          try {
            const advisoryResponse = await fetch(`${API_BASE_URL}/api/advisory/${ticker}`);
            if (advisoryResponse.ok) {
              const advisory = await advisoryResponse.json();
              setAdvisories((prev) => {
                const next = prev.filter((a) => a.ticker !== advisory.ticker);
                next.push(advisory);
                return next;
              });
              return {
                ...quote,
                signal: advisory.signal,
                confidence: advisory.confidence,
                risk_score: advisory.risk_score,
              };
            }
          } catch (advisoryError) {
            console.warn(`Failed to fetch advisory for ${ticker}:`, advisoryError);
          }
          
          return quote;
        });

        const quotes = await Promise.all(quotePromises);
        setQuotes(quotes);
        setIsLoadingMarket(false);
      } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to mock data if API fails
        const mockQuotes: Quote[] = SAMPLE_TICKERS.map((ticker) => ({
          ticker,
          price: Math.random() * 100 + 50,
          change: (Math.random() - 0.5) * 10,
          changePercent: (Math.random() - 0.5) * 5,
          volume: Math.floor(Math.random() * 1000000),
          lastUpdate: new Date().toISOString(),
        }));
        setQuotes(mockQuotes);
        setIsLoadingMarket(false);
      }
    };

    loadInitialData();

    // Set up real-time updates
    const interval = setInterval(() => {
      loadInitialData();
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadPortfolio = async () => {
      try {
        setIsLoadingPortfolio(true);
        setPortfolioError(null);
        const holdings = await fetchPortfolioHoldings();
        setPortfolioHoldings(holdings);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to load portfolio';
        setPortfolioError(msg);
        setPortfolioHoldings([]);
      } finally {
        setIsLoadingPortfolio(false);
      }
    };

    loadPortfolio();
  }, []);

  const handleTickerClick = (ticker: string) => {
    router.push(`/ticker/${ticker}`);
  };

  const advancers = quotes.filter((q) => q.change >= 0).length;
  const decliners = Math.max(0, quotes.length - advancers);
  const avgRisk = quotes.length
    ? quotes.reduce((sum, q) => sum + (q.risk_score ?? 50), 0) / quotes.length
    : 50;
  const avgChangePct = quotes.length
    ? quotes.reduce((sum, q) => sum + (q.changePercent ?? 0), 0) / quotes.length
    : 0;

  const sentimentIndex = Math.max(
    0,
    Math.min(100, 50 + avgChangePct * 6 - (avgRisk - 50) * 0.6)
  );
  const sentimentLabel =
    sentimentIndex >= 62 ? 'Bullish' : sentimentIndex <= 38 ? 'Bearish' : 'Neutral';

  const sortedByChange = [...quotes].sort(
    (a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0)
  );
  const topGainers = sortedByChange.slice(0, 3);
  const topLosers = [...sortedByChange].reverse().slice(0, 3);

  const totalValue = portfolioHoldings.reduce((sum, h) => sum + h.totalValue, 0);
  const totalPnl = portfolioHoldings.reduce((sum, h) => sum + h.pnl, 0);
  const costBasis = portfolioHoldings.reduce((sum, h) => sum + h.avgPrice * h.quantity, 0);
  const totalPnlPct = costBasis > 0 ? (totalPnl / costBasis) * 100 : 0;

  return (
    <div className="min-h-screen bg-navy">
      <header className="bg-navy/80 backdrop-blur-sm border-b border-slate-800/60 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">NSE Alpha Assistant</h1>
          <p className="text-neutral/70">
            Real-time market data, predictive signals, and risk analytics
          </p>
          <div className="mt-4 text-sm text-yellow-500/80">
            ⚠️ Not a licensed financial advisor under CMA. Educational purposes
            only. Prioritize capital preservation.
          </div>
        </div>
      </header>

      <Navigation />

      <SignalRibbon advisories={advisories} />

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <BentoCard
              title="Market Overview"
              icon={<BarChart3 className="h-5 w-5" />}
              right={
                <div className="text-xs text-neutral/70 font-mono">
                  {quotes[0]?.lastUpdate ? new Date(quotes[0].lastUpdate).toLocaleTimeString() : '--:--'}
                </div>
              }
            >
              {isLoadingMarket ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                    <div className="text-xs text-neutral/70">Tracked</div>
                    <div className="mt-1 text-2xl font-mono font-semibold">
                      {quotes.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                    <div className="text-xs text-neutral/70">Advancers</div>
                    <div className="mt-1 text-2xl font-mono font-semibold text-bullish">
                      {advancers}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                    <div className="text-xs text-neutral/70">Decliners</div>
                    <div className="mt-1 text-2xl font-mono font-semibold text-bearish">
                      {decliners}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-3">
                    <div className="text-xs text-neutral/70">Avg Risk</div>
                    <div className="mt-1 text-2xl font-mono font-semibold">
                      {avgRisk.toFixed(0)}
                    </div>
                  </div>
                </div>
              )}
            </BentoCard>
          </motion.div>

          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
          >
            <BentoCard
              title="AI Sentiment Gauge"
              icon={<Gauge className="h-5 w-5" />}
              right={
                <span
                  className={
                    sentimentLabel === 'Bullish'
                      ? 'text-xs font-semibold text-bullish'
                      : sentimentLabel === 'Bearish'
                      ? 'text-xs font-semibold text-bearish'
                      : 'text-xs font-semibold text-neutral'
                  }
                >
                  {sentimentLabel}
                </span>
              }
            >
              {isLoadingMarket ? (
                <div className="space-y-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-10" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-neutral/70">Sentiment Index</div>
                        <div className="mt-1 text-3xl font-mono font-bold">
                          {sentimentIndex.toFixed(0)}
                        </div>
                      </div>
                      <div className="w-28">
                        <div className="h-2 w-full bg-slate-800/60 rounded-full overflow-hidden">
                          <div
                            className={
                              sentimentIndex >= 62
                                ? 'h-full bg-bullish'
                                : sentimentIndex <= 38
                                ? 'h-full bg-bearish'
                                : 'h-full bg-neutral'
                            }
                            style={{ width: `${sentimentIndex}%` }}
                          />
                        </div>
                        <div className="mt-2 text-xs text-neutral/70 font-mono">
                          Avg Δ {avgChangePct.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-4">
                    <PredictedPriceCard ticker="SCOM" />
                  </div>
                </div>
              )}
            </BentoCard>
          </motion.div>

          <motion.div
            className="lg:col-span-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
          >
            <BentoCard title="Portfolio Performance" icon={<Wallet className="h-5 w-5" />}>
              {isLoadingPortfolio ? (
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                </div>
              ) : portfolioError ? (
                <div className="rounded-xl border border-bearish/30 bg-bearish/10 p-4">
                  <div className="text-sm font-semibold text-bearish">Portfolio unavailable</div>
                  <div className="mt-1 text-xs text-neutral/70">{portfolioError}</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-4">
                    <div className="text-xs text-neutral/70">Total Value</div>
                    <div className="mt-1 text-xl font-mono font-semibold">
                      KES {totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800/60 bg-slate-950/30 p-4">
                    <div className="text-xs text-neutral/70">Total P&L</div>
                    <div
                      className={
                        totalPnl >= 0
                          ? 'mt-1 text-xl font-mono font-semibold text-bullish'
                          : 'mt-1 text-xl font-mono font-semibold text-bearish'
                      }
                    >
                      {totalPnl >= 0 ? '+' : ''}
                      {totalPnl.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      <span className="ml-2 text-xs text-neutral/70">
                        ({totalPnlPct >= 0 ? '+' : ''}
                        {totalPnlPct.toFixed(2)}%)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </BentoCard>
          </motion.div>

          <motion.div
            className="lg:col-span-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.15 }}
          >
            <BentoCard title="Top Gainers / Losers" icon={<TrendingUp className="h-5 w-5" />}>
              {isLoadingMarket ? (
                <div className="space-y-3">
                  <Skeleton className="h-8" />
                  <Skeleton className="h-8" />
                  <Skeleton className="h-8" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-bullish">
                      <TrendingUp className="h-4 w-4" /> Gainers
                    </div>
                    <div className="space-y-2">
                      {topGainers.map((q) => (
                        <button
                          key={`g-${q.ticker}`}
                          onClick={() => handleTickerClick(q.ticker)}
                          className="w-full rounded-lg border border-slate-800/60 bg-slate-950/30 px-3 py-2 text-left hover:bg-slate-950/50"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold">{q.ticker}</span>
                            <span className="font-mono text-bullish">
                              +{(q.changePercent ?? 0).toFixed(2)}%
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-bearish">
                      <TrendingDown className="h-4 w-4" /> Losers
                    </div>
                    <div className="space-y-2">
                      {topLosers.map((q) => (
                        <button
                          key={`l-${q.ticker}`}
                          onClick={() => handleTickerClick(q.ticker)}
                          className="w-full rounded-lg border border-slate-800/60 bg-slate-950/30 px-3 py-2 text-left hover:bg-slate-950/50"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold">{q.ticker}</span>
                            <span className="font-mono text-bearish">
                              {(q.changePercent ?? 0).toFixed(2)}%
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </BentoCard>
          </motion.div>
        </div>
      </main>
      
      <ChatWindow />
    </div>
  );
}
