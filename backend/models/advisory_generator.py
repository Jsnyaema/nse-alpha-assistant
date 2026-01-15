"""
Advisory Generator - Generates advisory JSON according to strict schema
"""

from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
import asyncio

try:
    from backend.models.decision_engine import DecisionEngine
    from backend.services.market_data import MarketDataService
    from backend.services.ml_models import MLModelService
except ImportError:
    from models.decision_engine import DecisionEngine
    from services.market_data import MarketDataService
    from services.ml_models import MLModelService


class AdvisoryGenerator:
    """Generates advisory JSON following the strict schema"""

    def __init__(self):
        self.decision_engine = DecisionEngine()
        self.market_data_service = MarketDataService()
        self.ml_service = MLModelService()

    async def generate_advisory(
        self, ticker: str, price_override: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Generate advisory following the strict JSON schema
        """
        # Get current market data
        quote = await self.market_data_service.get_quote(ticker)
        if not quote:
            raise ValueError(f"Ticker {ticker} not found")

        current_price = price_override or quote.get("price", 0.0)

        # Get ML predictions
        predictions = await self.ml_service.get_predictions(ticker, current_price)

        # Extract model outputs
        short_term_pred = predictions.get("short_term", {})
        medium_term_pred = predictions.get("medium_term", {})
        sentiment_score = predictions.get("sentiment", 0.0)
        risk_score = predictions.get("risk_score", 50.0)  # Default medium risk

        # Calculate metrics
        expected_return = medium_term_pred.get("expected_return_pct", 0.0)
        std_dev = medium_term_pred.get("std_dev_pct", 5.0)
        confidence = short_term_pred.get("confidence", 0.5)

        # Calculate target and stop loss
        target_price = current_price * (1 + expected_return / 100)
        
        # Simplified ATR calculation
        atr = current_price * (std_dev / 100) * 0.5
        stop_loss = self.decision_engine.calculate_stop_loss(current_price, atr)

        # Determine signal
        is_downside = expected_return < 0
        signal = self.decision_engine.make_decision(
            confidence=confidence,
            expected_return=expected_return,
            target_price=target_price,
            stop_loss=stop_loss,
            current_price=current_price,
            is_downside=is_downside,
        )

        # Calculate position size
        portfolio_value = 100000  # Default, should come from user portfolio
        position_size_pct = self.decision_engine.calculate_position_size(
            confidence=confidence,
            expected_return=abs(expected_return),
            risk=std_dev,
            portfolio_value=portfolio_value,
        )

        # Generate rationale
        rationale = self._generate_rationale(
            predictions, expected_return, sentiment_score, signal
        )

        # Generate alerts
        alerts = self._generate_alerts(confidence, expected_return, std_dev)

        # Generate explainability
        explainability = self._generate_explainability(predictions)

        # Time horizon based on model type
        time_horizon = 30 if medium_term_pred else 1

        # Build advisory JSON
        advisory = {
            "timestamp_iso": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "ticker": ticker,
            "price": round(current_price, 2),
            "signal": signal,
            "confidence": round(confidence, 3),
            "target_price": round(target_price, 2),
            "stop_loss": round(stop_loss, 2),
            "time_horizon_days": time_horizon,
            "rationale": rationale,
            "model_summary": {
                "model_type": medium_term_pred.get("model_type", "XGBoost"),
                "expected_return_pct": round(expected_return, 2),
                "std_dev_pct": round(std_dev, 2),
            },
            "recommended_size_pct_of_portfolio": round(position_size_pct * 100, 2),
            "alerts": alerts,
            "explainability": explainability,
            "risk_score": round(risk_score, 2),
        }

        return advisory

    def _generate_rationale(
        self,
        predictions: Dict[str, Any],
        expected_return: float,
        sentiment_score: float,
        signal: str,
    ) -> List[str]:
        """Generate rationale list"""
        rationale = []

        if expected_return > 0:
            rationale.append(f"Positive expected return of {expected_return:.2f}%")
        else:
            rationale.append(f"Negative expected return of {expected_return:.2f}%")

        if sentiment_score > 0.3:
            rationale.append("Positive sentiment from news and earnings")
        elif sentiment_score < -0.3:
            rationale.append("Negative sentiment from news and earnings")
        else:
            rationale.append("Neutral sentiment")

        short_term = predictions.get("short_term", {})
        if short_term.get("confidence", 0) > 0.7:
            rationale.append("High short-term model confidence")

        medium_term = predictions.get("medium_term", {})
        if medium_term:
            rationale.append("Medium-term model indicates favorable conditions")

        return rationale

    def _generate_alerts(
        self, confidence: float, expected_return: float, std_dev: float
    ) -> List[str]:
        """Generate alerts"""
        alerts = []

        if confidence < 0.5:
            alerts.append("Low confidence signal - exercise caution")

        if std_dev > 10:
            alerts.append("High volatility detected - increased risk")

        if expected_return < -5:
            alerts.append("Significant downside risk identified")

        if confidence > 0.9:
            alerts.append("Very high confidence signal")

        return alerts

    def _generate_explainability(self, predictions: Dict[str, Any]) -> List[str]:
        """Generate explainability features"""
        explainability = []

        short_term = predictions.get("short_term", {})
        if short_term:
            explainability.append(
                f"LSTM model: {short_term.get('feature_importance', 'N/A')}"
            )

        medium_term = predictions.get("medium_term", {})
        if medium_term:
            explainability.append(
                f"XGBoost model: {medium_term.get('feature_importance', 'N/A')}"
            )

        sentiment = predictions.get("sentiment", 0.0)
        explainability.append(f"Sentiment score: {sentiment:.2f}")

        return explainability
