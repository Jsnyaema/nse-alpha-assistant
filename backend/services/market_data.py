"""
Market Data Service - Handles real-time NSE data
"""

from typing import Dict, Any, Optional, List
import asyncio
from datetime import datetime
import json


class MarketDataService:
    """Service for fetching and caching market data"""

    def __init__(self):
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.cache_ttl = 5  # 5 seconds

    async def initialize(self):
        """Initialize market data service"""
        # In production, connect to NSE live feed
        pass

    async def cleanup(self):
        """Cleanup resources"""
        pass

    async def get_quote(self, ticker: str) -> Optional[Dict[str, Any]]:
        """
        Get real-time quote for a ticker
        Enhanced for Safaricom (SCOM) with more realistic data
        """
        # Check cache
        if ticker in self.cache:
            cached = self.cache[ticker]
            age = (datetime.now() - cached["timestamp"]).total_seconds()
            if age < self.cache_ttl:
                return cached["data"]

        # Enhanced mock data for SCOM with realistic Safaricom values
        if ticker == "SCOM":
            import random
            base_price = 28.50  # Realistic SCOM price range
            quote = {
                "ticker": ticker,
                "price": base_price + random.uniform(-2.0, 2.0),
                "change": random.uniform(-1.5, 1.5),
                "changePercent": random.uniform(-5.0, 5.0),
                "volume": random.randint(500000, 5000000),
                "lastUpdate": datetime.now().isoformat(),
                "market_cap": random.uniform(900e9, 1.1e12),  # KES billions
                "pe_ratio": random.uniform(15.0, 25.0),
                "dividend_yield": random.uniform(3.0, 7.0),
            }
        else:
            # Standard mock data for other tickers
            quote = {
                "ticker": ticker,
                "price": 75.50 + (hash(ticker) % 50),
                "change": (hash(ticker) % 20) - 10,
                "changePercent": ((hash(ticker) % 20) - 10) / 100,
                "volume": (hash(ticker) % 1000000) + 100000,
                "lastUpdate": datetime.now().isoformat(),
            }

        # Update cache
        self.cache[ticker] = {
            "data": quote,
            "timestamp": datetime.now(),
        }

        return quote

    async def get_indices(self) -> List[Dict[str, Any]]:
        """Get NSE indices data"""
        indices = [
            {
                "name": "NSE 20",
                "value": 1850.25,
                "change": 12.5,
                "changePercent": 0.68,
            },
            {
                "name": "NASI",
                "value": 142.30,
                "change": -0.5,
                "changePercent": -0.35,
            },
            {
                "name": "NSE 25",
                "value": 3850.75,
                "change": 25.0,
                "changePercent": 0.65,
            },
        ]
        return indices

    async def get_historical_data(
        self, ticker: str, start_date: str, end_date: str
    ) -> List[Dict[str, Any]]:
        """Get historical OHLCV data"""
        # In production, fetch from NSE API or database
        # Mock data for development
        historical = []
        # Generate mock data
        return historical
