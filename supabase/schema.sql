-- NSE Alpha Assistant Supabase Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Portfolio Holdings
CREATE TABLE IF NOT EXISTS public.portfolio_holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    ticker TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    avg_price DECIMAL(10, 2) NOT NULL CHECK (avg_price > 0),
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, ticker)
);

-- Transaction Logs
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    ticker TEXT NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('BUY', 'SELL')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price DECIMAL(10, 2) NOT NULL CHECK (price > 0),
    commission DECIMAL(10, 2) NOT NULL DEFAULT 0,
    vat DECIMAL(10, 2) NOT NULL DEFAULT 0,
    stamp_duty DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total_cost DECIMAL(10, 2) NOT NULL,
    transaction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    advisory_id UUID, -- Reference to advisory that triggered this transaction
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Advisory History
CREATE TABLE IF NOT EXISTS public.advisory_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    timestamp_iso TIMESTAMP WITH TIME ZONE NOT NULL,
    ticker TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    signal TEXT NOT NULL CHECK (signal IN ('BUY', 'SELL', 'HOLD', 'WATCH')),
    confidence DECIMAL(3, 2) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    target_price DECIMAL(10, 2),
    stop_loss DECIMAL(10, 2),
    time_horizon_days INTEGER,
    rationale JSONB,
    model_summary JSONB,
    recommended_size_pct_of_portfolio DECIMAL(5, 2),
    alerts JSONB,
    explainability JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Backtest Results
CREATE TABLE IF NOT EXISTS public.backtest_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    ticker TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    initial_capital DECIMAL(12, 2) NOT NULL,
    final_capital DECIMAL(12, 2) NOT NULL,
    total_return DECIMAL(12, 2) NOT NULL,
    total_return_percent DECIMAL(5, 2) NOT NULL,
    sharpe_ratio DECIMAL(5, 2),
    max_drawdown DECIMAL(5, 2),
    win_rate DECIMAL(5, 2),
    trades INTEGER NOT NULL,
    parameters JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Market Data Cache (for real-time quotes)
CREATE TABLE IF NOT EXISTS public.market_data_cache (
    ticker TEXT PRIMARY KEY,
    price DECIMAL(10, 2) NOT NULL,
    change DECIMAL(10, 2) NOT NULL,
    change_percent DECIMAL(5, 2) NOT NULL,
    volume BIGINT NOT NULL,
    last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_portfolio_holdings_user_id ON public.portfolio_holdings(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_ticker ON public.transactions(ticker);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_advisory_history_user_id ON public.advisory_history(user_id);
CREATE INDEX IF NOT EXISTS idx_advisory_history_ticker ON public.advisory_history(ticker);
CREATE INDEX IF NOT EXISTS idx_advisory_history_timestamp ON public.advisory_history(timestamp_iso);
CREATE INDEX IF NOT EXISTS idx_backtest_results_user_id ON public.backtest_results(user_id);

-- Row Level Security (RLS) Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisory_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backtest_results ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own holdings" ON public.portfolio_holdings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own holdings" ON public.portfolio_holdings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own holdings" ON public.portfolio_holdings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own holdings" ON public.portfolio_holdings
    FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own transactions" ON public.transactions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions" ON public.transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own advisories" ON public.advisory_history
    FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert own advisories" ON public.advisory_history
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view own backtest results" ON public.backtest_results
    FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert own backtest results" ON public.backtest_results
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Market data is public (read-only)
ALTER TABLE public.market_data_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Market data is publicly readable" ON public.market_data_cache
    FOR SELECT USING (true);
