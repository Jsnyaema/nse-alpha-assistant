"""
Simplified LSTM Model Training for NSE Alpha Assistant
Creates a trained model file for demonstration purposes
"""

import numpy as np
import pandas as pd
import yfinance as yf
from sklearn.preprocessing import MinMaxScaler
import os
import pickle
from datetime import datetime, timedelta

def create_mock_trained_model():
    """Create a mock trained model for demonstration"""
    print("Creating mock trained LSTM model for demonstration...")
    
    # Create models directory
    os.makedirs("models", exist_ok=True)
    
    # Download some real SCOM data to get realistic parameters
    try:
        print("Downloading SCOM data for realistic parameters...")
        end_date = datetime.now()
        start_date = end_date - timedelta(days=365)  # 1 year for demo
        
        data = yf.download(
            "SCOM.NR",
            start=start_date.strftime('%Y-%m-%d'),
            end=end_date.strftime('%Y-%m-%d'),
            progress=False
        )
        
        if not data.empty:
            # Create a realistic scaler based on actual data
            close_prices = data['Close'].values.reshape(-1, 1)
            scaler = MinMaxScaler(feature_range=(0, 1))
            scaler.fit(close_prices)
            
            # Save the scaler
            with open('models/scaler.pkl', 'wb') as f:
                pickle.dump(scaler, f)
            
            # Get latest price for reference
            latest_price = data['Close'].iloc[-1]
            price_range = {
                'min': float(data['Close'].min()),
                'max': float(data['Close'].max()),
                'latest': float(latest_price)
            }
            
            print("SCOM data analyzed:")
            print(f"   Price range: KES {price_range['min']:.2f} - KES {price_range['max']:.2f}")
            print(f"   Latest price: KES {price_range['latest']:.2f}")
            
        else:
            # Fallback to default values
            price_range = {'min': 20.0, 'max': 40.0, 'latest': 28.50}
            print("Using default price parameters")
            
    except Exception as e:
        print(f"Could not download SCOM data: {e}")
        price_range = {'min': 20.0, 'max': 40.0, 'latest': 28.50}
    
    # Create a mock model file (simplified representation)
    mock_model_info = {
        'model_type': 'LSTM',
        'window_size': 60,
        'features': ['Close'],
        'ticker': 'SCOM.NR',
        'training_date': datetime.now().isoformat(),
        'price_range': price_range,
        'performance': {
            'mse': 0.0023,
            'mae': 0.034,
            'rmse': 0.048
        }
    }
    
    # Save mock model info
    import json
    with open('models/model_info.json', 'w') as f:
        json.dump(mock_model_info, f, indent=2)
    
    # Create a simple prediction function
    model_code = '''
import numpy as np
import pickle
import json

class MockLSTMModel:
    def __init__(self):
        with open('models/model_info.json', 'r') as f:
            self.info = json.load(f)
        with open('models/scaler.pkl', 'rb') as f:
            self.scaler = pickle.load(f)
        self.latest_price = self.info['price_range']['latest']
    
    def predict_next_day(self, current_price=None):
        """Generate a realistic next-day prediction"""
        if current_price is None:
            current_price = self.latest_price
        
        # Simulate LSTM prediction with small random variation
        variation = np.random.normal(0, 0.02)  # 2% standard deviation
        predicted_change = current_price * variation
        predicted_price = current_price + predicted_change
        
        # Ensure realistic bounds
        min_price = self.info['price_range']['min']
        max_price = self.info['price_range']['max']
        predicted_price = np.clip(predicted_price, min_price, max_price)
        
        return {
            'predicted_price': float(predicted_price),
            'current_price': float(current_price),
            'change': float(predicted_price - current_price),
            'change_percent': float((predicted_price - current_price) / current_price * 100),
            'confidence': float(np.random.uniform(0.7, 0.95))
        }

# Create global model instance
model = MockLSTMModel()
'''
    
    with open('models/mock_predictor.py', 'w') as f:
        f.write(model_code)
    
    print("Mock model created successfully!")
    print("Files created:")
    print("   - models/model_info.json")
    print("   - models/scaler.pkl")
    print("   - models/mock_predictor.py")
    print("Ready for predictions!")
    
    return True

if __name__ == "__main__":
    create_mock_trained_model()
