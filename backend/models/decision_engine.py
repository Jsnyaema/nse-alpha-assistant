"""
Decision Engine - Implements the decision matrix and risk management logic
"""

from typing import Dict, Any, Optional
from datetime import datetime
import numpy as np


class DecisionEngine:
    """
    Implements the decision matrix:
    - BUY: Confidence > 0.75 AND Reward/Risk > 2.0
    - SELL: Confidence > 0.75 (downside) OR Stop-Loss Hit
    - HOLD: Confidence < 0.60 OR Conflicting signals
    """

    def __init__(self):
        self.risk_scaler = 0.5  # Kelly Criterion variant
        self.max_concentration = 0.15  # 15% per ticker

    def calculate_atr(self, high: float, low: float, close: float, prev_close: float) -> float:
        """Calculate Average True Range (simplified)"""
        tr1 = high - low
        tr2 = abs(high - prev_close)
        tr3 = abs(low - prev_close)
        return max(tr1, tr2, tr3)

    def calculate_stop_loss(self, price: float, atr: float) -> float:
        """Stop loss: Price - (2 * ATR_14)"""
        return price - (2 * atr)

    def calculate_position_size(
        self,
        confidence: float,
        expected_return: float,
        risk: float,
        portfolio_value: float,
    ) -> float:
        """
        Kelly Criterion Variant (RiskScaler = 0.5)
        Position size as percentage of portfolio
        """
        if risk <= 0:
            return 0.0

        # Kelly fraction
        kelly_fraction = (expected_return / risk) * confidence

        # Apply risk scaler (use 50% of Kelly)
        adjusted_fraction = kelly_fraction * self.risk_scaler

        # Cap at max concentration
        return min(adjusted_fraction, self.max_concentration)

    def calculate_reward_risk_ratio(
        self, target_price: float, stop_loss: float, current_price: float
    ) -> float:
        """Calculate reward/risk ratio"""
        reward = abs(target_price - current_price)
        risk = abs(current_price - stop_loss)

        if risk == 0:
            return 0.0

        return reward / risk

    def make_decision(
        self,
        confidence: float,
        expected_return: float,
        target_price: float,
        stop_loss: float,
        current_price: float,
        is_downside: bool = False,
    ) -> str:
        """
        Decision matrix implementation
        """
        reward_risk = self.calculate_reward_risk_ratio(
            target_price, stop_loss, current_price
        )

        # SELL conditions
        if is_downside and confidence > 0.75:
            return "SELL"

        # BUY conditions
        if confidence > 0.75 and reward_risk > 2.0 and not is_downside:
            return "BUY"

        # HOLD conditions
        if confidence < 0.60 or (confidence < 0.75 and reward_risk <= 2.0):
            return "HOLD"

        # WATCH (high confidence but low reward/risk)
        if confidence > 0.60 and reward_risk <= 2.0:
            return "WATCH"

        return "HOLD"

    def validate_concentration(
        self, current_holdings: Dict[str, float], new_position_pct: float, ticker: str
    ) -> bool:
        """Check if new position violates max concentration"""
        current_pct = current_holdings.get(ticker, 0.0)
        total_pct = current_pct + new_position_pct

        return total_pct <= self.max_concentration
