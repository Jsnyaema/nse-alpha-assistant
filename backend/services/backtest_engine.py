"""
Backtest Engine - Runs backtests on historical data
"""

from typing import Dict, Any
from datetime import datetime, timedelta
import numpy as np
try:
    from backend.services.market_data import MarketDataService
    from backend.models.decision_engine import DecisionEngine
    from backend.models.advisory_generator import AdvisoryGenerator
except ImportError:
    from services.market_data import MarketDataService
    from models.decision_engine import DecisionEngine
    from models.advisory_generator import AdvisoryGenerator


class BacktestEngine:
    """Engine for running backtests"""

    def __init__(self):
        self.market_data_service = MarketDataService()
        self.decision_engine = DecisionEngine()
        self.advisory_generator = AdvisoryGenerator()

    async def run_backtest(
        self, ticker: str, start_date: str, end_date: str, initial_capital: float
    ) -> Dict[str, Any]:
        """
        Run backtest and return results
        """
        # In production, fetch real historical data
        # For now, generate mock results

        # Simulate trading
        capital = initial_capital
        positions = 0
        trades = 0
        winning_trades = 0
        returns = []

        # Mock backtest logic
        days = 252  # Trading days
        daily_returns = np.random.normal(0.0005, 0.02, days)  # Mock returns

        for i, daily_return in enumerate(daily_returns):
            # Simplified: buy and hold with some trading logic
            if i % 10 == 0:  # Trade every 10 days
                trades += 1
                if daily_return > 0:
                    winning_trades += 1

            capital *= (1 + daily_return)
            returns.append(daily_return)

        final_capital = capital
        total_return = final_capital - initial_capital
        total_return_percent = (total_return / initial_capital) * 100

        # Calculate metrics
        returns_array = np.array(returns)
        sharpe_ratio = (
            np.mean(returns_array) / np.std(returns_array) * np.sqrt(252)
            if np.std(returns_array) > 0
            else 0
        )

        # Calculate max drawdown
        cumulative = np.cumprod(1 + returns_array)
        running_max = np.maximum.accumulate(cumulative)
        drawdown = (cumulative - running_max) / running_max
        max_drawdown = abs(np.min(drawdown)) * 100

        win_rate = winning_trades / trades if trades > 0 else 0

        return {
            "start_date": start_date,
            "end_date": end_date,
            "initial_capital": round(initial_capital, 2),
            "final_capital": round(final_capital, 2),
            "total_return": round(total_return, 2),
            "total_return_percent": round(total_return_percent, 2),
            "sharpe_ratio": round(sharpe_ratio, 2),
            "max_drawdown": round(max_drawdown, 2),
            "win_rate": round(win_rate, 3),
            "trades": trades,
        }
