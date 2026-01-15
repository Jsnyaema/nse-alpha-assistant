import { supabase } from './supabase';

export interface PortfolioHolding {
  ticker: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  totalValue: number;
  pnl: number;
  pnlPercent: number;
}

export interface SupabaseHolding {
  id: string;
  ticker: string;
  quantity: number;
  avg_price: number;
  purchase_date: string;
}

/**
 * Fetch current price for a ticker from the API or market data cache
 */
async function getCurrentPrice(ticker: string): Promise<number> {
  try {
    // Try to fetch from API first
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const response = await fetch(`${apiUrl}/api/quote/${ticker}`);
    
    if (response.ok) {
      const data = await response.json();
      return data.price || 0;
    }
  } catch (error) {
    console.error(`Error fetching price for ${ticker}:`, error);
  }

  // Fallback: Try to get from Supabase market_data_cache
  try {
    const { data, error } = await supabase
      .from('market_data_cache')
      .select('price')
      .eq('ticker', ticker)
      .single();

    if (!error && data) {
      return parseFloat(data.price) || 0;
    }
  } catch (error) {
    console.error(`Error fetching from cache for ${ticker}:`, error);
  }

  // Final fallback: return 0 (will show as N/A)
  return 0;
}

/**
 * Fetch all portfolio holdings for the current user
 */
export async function fetchPortfolioHoldings(): Promise<PortfolioHolding[]> {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.warn('No authenticated user, returning empty portfolio');
      return [];
    }

    // Fetch holdings from Supabase
    const { data: holdings, error } = await supabase
      .from('portfolio_holdings')
      .select('*')
      .eq('user_id', user.id)
      .order('ticker', { ascending: true });

    if (error) {
      console.error('Error fetching portfolio holdings:', error);
      throw error;
    }

    if (!holdings || holdings.length === 0) {
      return [];
    }

    // Fetch current prices for all tickers
    const holdingsWithPrices = await Promise.all(
      holdings.map(async (holding: SupabaseHolding) => {
        const currentPrice = await getCurrentPrice(holding.ticker);
        const totalValue = holding.quantity * currentPrice;
        const costBasis = holding.quantity * parseFloat(holding.avg_price.toString());
        const pnl = totalValue - costBasis;
        const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

        return {
          ticker: holding.ticker,
          quantity: holding.quantity,
          avgPrice: parseFloat(holding.avg_price.toString()),
          currentPrice: currentPrice,
          totalValue: totalValue,
          pnl: pnl,
          pnlPercent: pnlPercent,
        };
      })
    );

    return holdingsWithPrices;
  } catch (error) {
    console.error('Error in fetchPortfolioHoldings:', error);
    throw error;
  }
}

/**
 * Add a new holding to the portfolio
 */
export async function addHolding(
  ticker: string,
  quantity: number,
  avgPrice: number
): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { error } = await supabase
    .from('portfolio_holdings')
    .upsert({
      user_id: user.id,
      ticker: ticker.toUpperCase(),
      quantity: quantity,
      avg_price: avgPrice,
    }, {
      onConflict: 'user_id,ticker',
    });

  if (error) {
    throw error;
  }
}

/**
 * Update an existing holding
 */
export async function updateHolding(
  ticker: string,
  quantity: number,
  avgPrice: number
): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { error } = await supabase
    .from('portfolio_holdings')
    .update({
      quantity: quantity,
      avg_price: avgPrice,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
    .eq('ticker', ticker.toUpperCase());

  if (error) {
    throw error;
  }
}

/**
 * Delete a holding from the portfolio
 */
export async function deleteHolding(ticker: string): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    throw new Error('User not authenticated');
  }

  const { error } = await supabase
    .from('portfolio_holdings')
    .delete()
    .eq('user_id', user.id)
    .eq('ticker', ticker.toUpperCase());

  if (error) {
    throw error;
  }
}
