import numpy as np
import joblib
import os
from typing import Tuple, Optional, Dict, Any
from sklearn.preprocessing import MinMaxScaler
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import Ridge


class LSTMPredictor:
    """LSTM model for stock price prediction with technical indicators"""

    def __init__(self, lookback: int = 60, model_path: Optional[str] = None):
        self.lookback = lookback
        self.model = None
        self.scaler = MinMaxScaler(feature_range=(0, 1))
        self.feature_scaler = MinMaxScaler(feature_range=(0, 1))
        self.model_path = model_path
        self.is_trained = False
        self.history = None

    def create_sequences(self, data: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """Create sequences for LSTM input"""
        X, y = [], []
        for i in range(self.lookback, len(data)):
            X.append(data[i - self.lookback:i])
            y.append(data[i, 0])
        return np.array(X), np.array(y)

    def prepare_data(self, features: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """Prepare data for training"""
        scaled_features = self.feature_scaler.fit_transform(features)
        X, y = self.create_sequences(scaled_features)
        X = X.reshape((X.shape[0], X.shape[1], X.shape[2]))
        return X, y

    def prepare_prediction_data(self, features: np.ndarray) -> np.ndarray:
        """Prepare data for prediction"""
        scaled_features = self.feature_scaler.transform(features)
        X = []
        for i in range(self.lookback, len(scaled_features)):
            X.append(scaled_features[i - self.lookback:i])
        return np.array(X).reshape((len(X), self.lookback, scaled_features.shape[1]))

    def inverse_transform(self, scaled_data: np.ndarray) -> np.ndarray:
        """Inverse transform scaled data back to original scale"""
        dummy = np.zeros((len(scaled_data), self.feature_scaler.n_features_in_))
        dummy[:, 0] = scaled_data.flatten()
        inversed = self.feature_scaler.inverse_transform(dummy)
        return inversed[:, 0]

    def predict_future(self, last_sequence: np.ndarray, days: int) -> np.ndarray:
        """Predict future prices iteratively"""
        predictions = []
        current_sequence = last_sequence.copy()

        for _ in range(days):
            pred = self.model.predict(current_sequence.reshape(1, self.lookback, -1), verbose=0)
            predictions.append(pred[0, 0])
            new_row = current_sequence[-1].copy()
            new_row[0] = pred[0, 0]
            current_sequence = np.vstack([current_sequence[1:], new_row])

        return np.array(predictions)

    def save(self, path: str):
        """Save model and scalers"""
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump({
            'model': self.model,
            'scaler': self.scaler,
            'feature_scaler': self.feature_scaler,
            'lookback': self.lookback,
            'is_trained': self.is_trained
        }, path)

    def load(self, path: str):
        """Load model and scalers"""
        data = joblib.load(path)
        self.model = data['model']
        self.scaler = data['scaler']
        self.feature_scaler = data['feature_scaler']
        self.lookback = data['lookback']
        self.is_trained = data['is_trained']
        return self

    def build_model(self, input_shape: Tuple[int, int]):
        """Build LSTM model architecture using TensorFlow Keras"""
        try:
            import tensorflow as tf
            from tensorflow.keras.models import Sequential
            from tensorflow.keras.layers import LSTM, Dense, Dropout, Bidirectional
            from tensorflow.keras.optimizers import Adam
            from tensorflow.keras.callbacks import EarlyStopping
        except ImportError:
            self.model = None
            return None

        # Bidirectional LSTM for better pattern capture
        self.model = Sequential([
            Bidirectional(LSTM(128, return_sequences=True, input_shape=input_shape)),
            Dropout(0.2),
            Bidirectional(LSTM(64, return_sequences=True)),
            Dropout(0.2),
            LSTM(32, return_sequences=False),
            Dropout(0.2),
            Dense(32, activation='relu'),
            Dense(16, activation='relu'),
            Dense(1)
        ])

        self.model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='mse',
            metrics=['mae']
        )
        
        return self.model

    def train(self, X: np.ndarray, y: np.ndarray, validation_split: float = 0.1, epochs: int = 50, batch_size: int = 32) -> Dict:
        """Train LSTM model with early stopping"""
        try:
            import tensorflow as tf
            from tensorflow.keras.callbacks import EarlyStopping
            
            early_stop = EarlyStopping(
                monitor='val_loss',
                patience=10,
                restore_best_weights=True
            )
            
            self.history = self.model.fit(
                X, y,
                epochs=epochs,
                batch_size=batch_size,
                validation_split=validation_split,
                callbacks=[early_stop],
                verbose=1
            )
            
            self.is_trained = True
            return {
                'status': 'success',
                'loss': float(self.history.history['loss'][-1]),
                'val_loss': float(self.history.history['val_loss'][-1])
            }
        except Exception as e:
            return {'status': 'error', 'message': str(e)}


class GRUPredictor:
    """GRU model for stock price prediction - more efficient than LSTM"""

    def __init__(self, lookback: int = 60, model_path: Optional[str] = None):
        self.lookback = lookback
        self.model = None
        self.feature_scaler = MinMaxScaler(feature_range=(0, 1))
        self.model_path = model_path
        self.is_trained = False
        self.history = None

    def create_sequences(self, data: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        X, y = [], []
        for i in range(self.lookback, len(data)):
            X.append(data[i - self.lookback:i])
            y.append(data[i, 0])
        return np.array(X), np.array(y)

    def prepare_data(self, features: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        scaled_features = self.feature_scaler.fit_transform(features)
        X, y = self.create_sequences(scaled_features)
        X = X.reshape((X.shape[0], X.shape[1], X.shape[2]))
        return X, y

    def inverse_transform(self, scaled_data: np.ndarray) -> np.ndarray:
        dummy = np.zeros((len(scaled_data), self.feature_scaler.n_features_in_))
        dummy[:, 0] = scaled_data.flatten()
        return self.feature_scaler.inverse_transform(dummy)[:, 0]

    def predict_future(self, last_sequence: np.ndarray, days: int) -> np.ndarray:
        predictions = []
        current_sequence = last_sequence.copy()

        for _ in range(days):
            pred = self.model.predict(current_sequence.reshape(1, self.lookback, -1), verbose=0)
            predictions.append(pred[0, 0])
            new_row = current_sequence[-1].copy()
            new_row[0] = pred[0, 0]
            current_sequence = np.vstack([current_sequence[1:], new_row])

        return np.array(predictions)

    def save(self, path: str):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump({
            'model': self.model,
            'feature_scaler': self.feature_scaler,
            'lookback': self.lookback,
            'is_trained': self.is_trained
        }, path)

    def load(self, path: str):
        data = joblib.load(path)
        self.model = data['model']
        self.feature_scaler = data['feature_scaler']
        self.lookback = data['lookback']
        self.is_trained = data['is_trained']
        return self

    def build_model(self, input_shape: Tuple[int, int]):
        """Build GRU model architecture - faster training than LSTM"""
        try:
            import tensorflow as tf
            from tensorflow.keras.models import Sequential
            from tensorflow.keras.layers import GRU, Dense, Dropout
            from tensorflow.keras.optimizers import Adam
        except ImportError:
            self.model = None
            return None

        # GRU architecture from TensorFlow docs
        self.model = Sequential([
            GRU(64, return_sequences=True, input_shape=input_shape),
            Dropout(0.2),
            GRU(32, return_sequences=False),
            Dropout(0.2),
            Dense(32, activation='relu'),
            Dense(16, activation='relu'),
            Dense(1)
        ])

        self.model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='mse',
            metrics=['mae']
        )
        return self.model

    def train(self, X: np.ndarray, y: np.ndarray, validation_split: float = 0.1, epochs: int = 50, batch_size: int = 32) -> Dict:
        """Train GRU model"""
        try:
            import tensorflow as tf
            from tensorflow.keras.callbacks import EarlyStopping
            
            early_stop = EarlyStopping(
                monitor='val_loss',
                patience=10,
                restore_best_weights=True
            )
            
            self.history = self.model.fit(
                X, y,
                epochs=epochs,
                batch_size=batch_size,
                validation_split=validation_split,
                callbacks=[early_stop],
                verbose=1
            )
            
            self.is_trained = True
            return {
                'status': 'success',
                'loss': float(self.history.history['loss'][-1]),
                'val_loss': float(self.history.history['val_loss'][-1])
            }
        except Exception as e:
            return {'status': 'error', 'message': str(e)}


class EnsemblePredictor:
    """Ensemble model combining multiple prediction approaches"""

    def __init__(self, lookback: int = 60):
        self.lookback = lookback
        self.feature_scaler = MinMaxScaler(feature_range=(0, 1))
        self.is_trained = False
        self.weights = {'rf': 0.33, 'gb': 0.33, 'ridge': 0.34}
        
        # Individual models
        self.rf_model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
        self.gb_model = GradientBoostingRegressor(n_estimators=100, max_depth=5, random_state=42)
        self.ridge_model = Ridge(alpha=1.0)

    def create_sequences_flat(self, data: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """Create flattened sequences for ML models"""
        X, y = [], []
        for i in range(self.lookback, len(data)):
            X.append(data[i - self.lookback:i].flatten())
            y.append(data[i, 0])
        return np.array(X), np.array(y)

    def prepare_data(self, features: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        scaled_features = self.feature_scaler.fit_transform(features)
        X, y = self.create_sequences_flat(scaled_features)
        return X, y

    def prepare_prediction_data(self, features: np.ndarray) -> np.ndarray:
        scaled_features = self.feature_scaler.transform(features)
        X = []
        for i in range(self.lookback, len(scaled_features)):
            X.append(scaled_features[i - self.lookback:i].flatten())
        return np.array(X)

    def train(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Train all ensemble models"""
        train_size = int(len(X) * 0.8)
        X_train, X_test = X[:train_size], X[train_size:]
        y_train, y_test = y[:train_size], y[train_size:]

        # Train Random Forest
        self.rf_model.fit(X_train, y_train)
        rf_pred = self.rf_model.predict(X_test)
        rf_mae = np.mean(np.abs(rf_pred - y_test))

        # Train Gradient Boosting
        self.gb_model.fit(X_train, y_train)
        gb_pred = self.gb_model.predict(X_test)
        gb_mae = np.mean(np.abs(gb_pred - y_test))

        # Train Ridge
        self.ridge_model.fit(X_train, y_train)
        ridge_pred = self.ridge_model.predict(X_test)
        ridge_mae = np.mean(np.abs(ridge_pred - y_test))

        # Calculate weights based on inverse MAE (better models get higher weights)
        total_inv = (1/rf_mae) + (1/gb_mae) + (1/ridge_mae)
        self.weights = {
            'rf': (1/rf_mae) / total_inv,
            'gb': (1/gb_mae) / total_inv,
            'ridge': (1/ridge_mae) / total_inv
        }
        
        self.is_trained = True
        
        return {
            'rf_mae': float(rf_mae),
            'gb_mae': float(gb_mae),
            'ridge_mae': float(ridge_mae),
            'weights': self.weights,
            'ensemble_mae': float(np.mean(np.abs(
                self.weights['rf'] * rf_pred +
                self.weights['gb'] * gb_pred +
                self.weights['ridge'] * ridge_pred - y_test
            )))
        }

    def predict(self, X: np.ndarray) -> np.ndarray:
        """Ensemble prediction"""
        if not self.is_trained:
            raise ValueError("Model not trained yet")

        rf_pred = self.rf_model.predict(X)
        gb_pred = self.gb_model.predict(X)
        ridge_pred = self.ridge_model.predict(X)

        return (
            self.weights['rf'] * rf_pred +
            self.weights['gb'] * gb_pred +
            self.weights['ridge'] * ridge_pred
        )

    def predict_future(self, last_sequence: np.ndarray, days: int) -> np.ndarray:
        """Predict future using iterative approach"""
        predictions = []
        current = last_sequence.copy()

        for _ in range(days):
            pred = self.predict(current.reshape(1, -1))
            predictions.append(pred[0])
            
            # Update sequence
            current = np.roll(current, -1)
            current[-1] = pred[0]

        return np.array(predictions)

    def inverse_transform(self, scaled_data: np.ndarray) -> np.ndarray:
        """Inverse transform predictions"""
        dummy = np.zeros((len(scaled_data), self.feature_scaler.n_features_in_))
        dummy[:, 0] = scaled_data.flatten()
        return self.feature_scaler.inverse_transform(dummy)[:, 0]

    def save(self, path: str):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        joblib.dump({
            'rf_model': self.rf_model,
            'gb_model': self.gb_model,
            'ridge_model': self.ridge_model,
            'feature_scaler': self.feature_scaler,
            'lookback': self.lookback,
            'weights': self.weights,
            'is_trained': self.is_trained
        }, path)

    def load(self, path: str):
        data = joblib.load(path)
        self.rf_model = data['rf_model']
        self.gb_model = data['gb_model']
        self.ridge_model = data['ridge_model']
        self.feature_scaler = data['feature_scaler']
        self.lookback = data['lookback']
        self.weights = data['weights']
        self.is_trained = data['is_trained']
        return self


class ProphetPredictor:
    """Facebook Prophet model for time series forecasting"""

    def __init__(self):
        self.model = None
        self.future = None
        self.is_trained = False
        self.lookback = 60

    def prepare_prophet_data(self, df):
        """Prepare data for Prophet - requires 'ds' and 'y' columns"""
        prophet_df = df.reset_index()[['Date', 'Close']].copy()
        prophet_df.columns = ['ds', 'y']
        # Convert Date to datetime if needed
        prophet_df['ds'] = pd.to_datetime(prophet_df['ds'])
        return prophet_df

    def train(self, df, periods: int = 30):
        """Train Prophet model"""
        try:
            from prophet import Prophet
        except ImportError:
            return {'status': 'failed', 'message': 'Prophet not installed'}

        try:
            prophet_df = self.prepare_prophet_data(df)

            # Prophet model configuration
            self.model = Prophet(
                daily_seasonality=True,
                weekly_seasonality=True,
                yearly_seasonality=True,
                changepoint_prior_scale=0.05,  # Control trend flexibility
                seasonality_mode='multiplicative'
            )
            
            # Add custom holidays
            self.model.add_country_holidays(country_name='US')
            
            # Fit model
            self.model.fit(prophet_df)

            # Create future dataframe
            self.future = self.model.make_future_dataframe(periods=periods)
            self.is_trained = True
            
            return {'status': 'success', 'periods': periods}
        except Exception as e:
            return {'status': 'error', 'message': str(e)}

    def predict(self, periods: int = 30) -> Optional[Dict]:
        """Generate predictions with uncertainty intervals"""
        if not self.is_trained or self.model is None:
            return None

        try:
            forecast = self.model.predict(self.future)
            
            # Get only future predictions
            last_date = self.model.history['ds'].max()
            future_mask = forecast['ds'] > last_date
            future_preds = forecast[future_mask].tail(periods)
            
            return {
                'dates': future_preds['ds'].dt.strftime('%Y-%m-%d').tolist(),
                'predictions': future_preds['yhat'].tolist(),
                'lower': future_preds['yhat_lower'].tolist(),
                'upper': future_preds['yhat_upper'].tolist(),
                'trend': future_preds['trend'].tolist()
            }
        except Exception as e:
            return {'error': str(e)}

    def get_components(self) -> Optional[Dict]:
        """Get trend and seasonality components"""
        if not self.is_trained or self.model is None:
            return None
        
        try:
            forecast = self.model.predict(self.future)
            return {
                'trend': forecast['trend'].tolist(),
                'weekly': forecast['weekly'].tolist() if 'weekly' in forecast.columns else [],
                'yearly': forecast['yearly'].tolist() if 'yearly' in forecast.columns else [],
                'dates': forecast['ds'].dt.strftime('%Y-%m-%d').tolist()
            }
        except Exception as e:
            return {'error': str(e)}

    def save(self, path: str):
        """Save Prophet model"""
        try:
            import pickle
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, 'wb') as f:
                pickle.dump(self.model, f)
        except Exception as e:
            print(f"Save error: {e}")

    def load(self, path: str):
        """Load Prophet model"""
        try:
            import pickle
            with open(path, 'rb') as f:
                self.model = pickle.load(f)
            self.is_trained = True
            return self
        except Exception as e:
            print(f"Load error: {e}")
            return self


def get_predictor(model_type: str = 'lstm', lookback: int = 60) -> Any:
    """Factory function to get predictor instance"""
    predictors = {
        'lstm': LSTMPredictor,
        'gru': GRUPredictor,
        'ensemble': EnsemblePredictor,
        'prophet': ProphetPredictor
    }
    
    if model_type.lower() == 'prophet':
        return ProphetPredictor()
    
    predictor_class = predictors.get(model_type.lower(), LSTMPredictor)
    return predictor_class(lookback=lookback)
