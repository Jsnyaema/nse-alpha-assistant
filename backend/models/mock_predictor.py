
import numpy as np
import pickle
import json
import os

class MockLSTMModel:
    def __init__(self):
        # Get the correct path to models directory
        current_dir = os.path.dirname(os.path.abspath(__file__))
        models_dir = os.path.join(current_dir, '..', 'models')
        
        with open(os.path.join(models_dir, 'model_info.json'), 'r') as f:
            self.info = json.load(f)
        
        # Create a simple scaler if it doesn't exist
        scaler_path = os.path.join(models_dir, 'scaler.pkl')
        if os.path.exists(scaler_path):
            with open(scaler_path, 'rb') as f:
                self.scaler = pickle.load(f)
        else:
            # Create a simple mock scaler
            from sklearn.preprocessing import MinMaxScaler
            self.scaler = MinMaxScaler(feature_range=(0, 1))
            # Fit with some dummy data
            dummy_data = [[20.0], [40.0]]
            self.scaler.fit(dummy_data)
        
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
