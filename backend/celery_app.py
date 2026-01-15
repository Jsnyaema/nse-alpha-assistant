"""
Celery App - Background tasks for news scraping and model retraining
"""

from celery import Celery
from celery.schedules import crontab
import os
from dotenv import load_dotenv

load_dotenv()

# Redis configuration
redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "nse_alpha_assistant",
    broker=redis_url,
    backend=redis_url,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Africa/Nairobi",
    enable_utc=True,
)


@celery_app.task
def scrape_news():
    """Scrape financial news from Business Daily, The Standard, etc."""
    from services.news_scraper import NewsScraper

    scraper = NewsScraper()
    articles = scraper.scrape_all_sources()
    
    # Store in database or process for sentiment analysis
    return {"articles_scraped": len(articles)}


@celery_app.task
def retrain_models():
    """Retrain ML models with latest data"""
    from services.ml_models import MLModelService

    ml_service = MLModelService()
    ml_service.retrain_models()
    
    return {"status": "models_retrained"}


@celery_app.task
def update_market_data_cache():
    """Update market data cache"""
    from services.market_data import MarketDataService

    market_service = MarketDataService()
    # Update cache for all active tickers
    return {"status": "cache_updated"}


# Scheduled tasks
celery_app.conf.beat_schedule = {
    "scrape-news-every-hour": {
        "task": "celery_app.scrape_news",
        "schedule": crontab(minute=0),  # Every hour
    },
    "retrain-models-daily": {
        "task": "celery_app.retrain_models",
        "schedule": crontab(hour=2, minute=0),  # Daily at 2 AM
    },
    "update-market-cache": {
        "task": "celery_app.update_market_data_cache",
        "schedule": crontab(minute="*/5"),  # Every 5 minutes
    },
}
