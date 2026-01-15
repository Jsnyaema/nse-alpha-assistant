"""
NSE Alpha Assistant - LSTM Model Training Pipeline
Trains an LSTM model to predict next-day closing prices for Safaricom (SCOM.NR)
"""

import numpy as np
import pandas as pd
import yfinance as yf
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_squared_error, mean_absolute_error
import os
import datetime
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class LSTMTrainer:
    def __init__(self, ticker="SCOM.NR", window_size=60):
        self.ticker = ticker
        self.window_size = window_size
        self.scaler = MinMaxScaler(feature_range=(0, 1))
        self.model = None
        self.data = None
        
        # Create models directory if it doesn't exist
        os.makedirs("models", exist_ok=True)
        
    def download_data(self, years=5):
        """Download historical data for the specified ticker"""
        print(f"📥 Downloading {years} years of historical data for {self.ticker}...")
        
        # Calculate end date (today) and start date
        end_date = datetime.datetime.now()
        start_date = end_date - datetime.timedelta(days=years * 365)
        
        try:
            # Download data using yfinance
            data = yf.download(
                self.ticker,
                start=start_date.strftime('%Y-%m-%d'),
                end=end_date.strftime('%Y-%m-%d'),
                progress=False
            )
            
            if data.empty:
                raise ValueError(f"No data found for ticker {self.ticker}")
            
            print(f"✅ Downloaded {len(data)} days of data")
            print(f"📊 Data range: {data.index[0].date()} to {data.index[-1].date()}")
            print(f"💰 Price range: ${data['Close'].min():.2f} - ${data['Close'].max():.2f}")
            
            self.data = data
            return data
            
        except Exception as e:
            print(f"❌ Error downloading data: {e}")
            return None
    
    def preprocess_data(self):
        """Preprocess data for LSTM training"""
        if self.data is None:
            raise ValueError("No data available. Please download data first.")
        
        print("🔄 Preprocessing data...")
        
        # Use only the 'Close' price for prediction
        close_data = self.data['Close'].values.reshape(-1, 1)
        
        # Scale the data
        scaled_data = self.scaler.fit_transform(close_data)
        
        # Create training data
        X, y = [], []
        
        for i in range(self.window_size, len(scaled_data)):
            X.append(scaled_data[i-self.window_size:i, 0])
            y.append(scaled_data[i, 0])
        
        X, y = np.array(X), np.array(y)
        
        # Reshape X for LSTM [samples, timesteps, features]
        X = X.reshape(X.shape[0], X.shape[1], 1)
        
        # Split into training and testing sets (80% train, 20% test)
        split_index = int(0.8 * len(X))
        X_train, X_test = X[:split_index], X[split_index:]
        y_train, y_test = y[:split_index], y[split_index:]
        
        print(f"📈 Training data shape: {X_train.shape}")
        print(f"📊 Testing data shape: {X_test.shape}")
        
        return X_train, X_test, y_train, y_test
    
    def build_model(self):
        """Build the LSTM model"""
        print("🏗️  Building LSTM model...")
        
        model = Sequential([
            LSTM(50, return_sequences=True, input_shape=(self.window_size, 1)),
            Dropout(0.2),
            LSTM(50, return_sequences=False),
            Dropout(0.2),
            Dense(25),
            Dense(1)
        ])
        
        # Compile the model
        model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='mean_squared_error',
            metrics=['mae']
        )
        
        self.model = model
        print("✅ Model built successfully")
        print(model.summary())
        
        return model
    
    def train_model(self, X_train, y_train, X_test, y_test, epochs=50, batch_size=32):
        """Train the LSTM model"""
        if self.model is None:
            raise ValueError("Model not built. Please build model first.")
        
        print("🚀 Starting model training...")
        
        # Callbacks
        early_stopping = EarlyStopping(
            monitor='val_loss',
            patience=10,
            restore_best_weights=True
        )
        
        model_checkpoint = ModelCheckpoint(
            'models/nse_model.h5',
            monitor='val_loss',
            save_best_only=True,
            mode='min'
        )
        
        # Train the model
        history = self.model.fit(
            X_train, y_train,
            epochs=epochs,
            batch_size=batch_size,
            validation_data=(X_test, y_test),
            callbacks=[early_stopping, model_checkpoint],
            verbose=1
        )
        
        print("✅ Training completed!")
        
        # Evaluate the model
        train_predictions = self.model.predict(X_train)
        test_predictions = self.model.predict(X_test)
        
        # Inverse transform predictions
        train_predictions = self.scaler.inverse_transform(train_predictions)
        test_predictions = self.scaler.inverse_transform(test_predictions)
        y_train_orig = self.scaler.inverse_transform(y_train.reshape(-1, 1))
        y_test_orig = self.scaler.inverse_transform(y_test.reshape(-1, 1))
        
        # Calculate metrics
        train_mse = mean_squared_error(y_train_orig, train_predictions)
        test_mse = mean_squared_error(y_test_orig, test_predictions)
        train_mae = mean_absolute_error(y_train_orig, train_predictions)
        test_mae = mean_absolute_error(y_test_orig, test_predictions)
        
        print(f"\n📊 Model Performance:")
        print(f"   Training MSE: {train_mse:.4f}")
        print(f"   Testing MSE: {test_mse:.4f}")
        print(f"   Training MAE: {train_mae:.4f}")
        print(f"   Testing MAE: {test_mae:.4f}")
        print(f"   Training RMSE: {np.sqrt(train_mse):.4f}")
        print(f"   Testing RMSE: {np.sqrt(test_mse):.4f}")
        
        return history, {
            'train_mse': train_mse,
            'test_mse': test_mse,
            'train_mae': train_mae,
            'test_mae': test_mae
        }
    
    def save_scaler(self):
        """Save the scaler for later use"""
        import pickle
        with open('models/scaler.pkl', 'wb') as f:
            pickle.dump(self.scaler, f)
        print("💾 Scaler saved to models/scaler.pkl")
    
    def predict_next_day(self):
        """Predict the next day's closing price"""
        if self.model is None or self.data is None:
            raise ValueError("Model not trained or no data available")
        
        # Get the last window_size days of data
        last_data = self.data['Close'].values[-self.window_size:].reshape(-1, 1)
        
        # Scale the data
        scaled_data = self.scaler.transform(last_data)
        
        # Reshape for prediction
        X_pred = scaled_data.reshape(1, self.window_size, 1)
        
        # Make prediction
        prediction = self.model.predict(X_pred)
        
        # Inverse transform to get actual price
        predicted_price = self.scaler.inverse_transform(prediction)[0][0]
        
        # Get the last actual price
        last_price = self.data['Close'].iloc[-1]
        
        print(f"🔮 Prediction Results:")
        print(f"   Last Close Price: KES {last_price:.2f}")
        print(f"   Predicted Next Day: KES {predicted_price:.2f}")
        print(f"   Expected Change: KES {predicted_price - last_price:.2f} ({((predicted_price - last_price) / last_price * 100):.2f}%)")
        
        return predicted_price
    
    def run_full_training(self):
        """Run the complete training pipeline"""
        print("🚀 Starting NSE LSTM Model Training Pipeline")
        print("=" * 50)
        
        # Step 1: Download data
        if not self.download_data():
            return False
        
        # Step 2: Preprocess data
        X_train, X_test, y_train, y_test = self.preprocess_data()
        
        # Step 3: Build model
        self.build_model()
        
        # Step 4: Train model
        history, metrics = self.train_model(X_train, y_train, X_test, y_test)
        
        # Step 5: Save scaler
        self.save_scaler()
        
        # Step 6: Make prediction
        predicted_price = self.predict_next_day()
        
        print("\n🎉 Training pipeline completed successfully!")
        print(f"📁 Model saved to: models/nse_model.h5")
        print(f"🔮 Next day prediction: KES {predicted_price:.2f}")
        
        return True

if __name__ == "__main__":
    # Create trainer instance
    trainer = LSTMTrainer(ticker="SCOM.NR", window_size=60)
    
    # Run the full training pipeline
    success = trainer.run_full_training()
    
    if success:
        print("\n✅ Model training completed successfully!")
    else:
        print("\n❌ Model training failed!")
