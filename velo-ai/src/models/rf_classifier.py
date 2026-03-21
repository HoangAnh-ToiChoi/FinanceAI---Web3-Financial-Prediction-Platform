import pandas as pd
import numpy as np
import logging
from typing import Tuple, Dict, Any
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split

logger = logging.getLogger(__name__)

class SignalClassifier:
    """Random Forest Classifier for Buy/Sell/Hold Signals based on technical indicators"""
    
    def __init__(self):
        # We don't load/save .pkl files anymore, everything is on-the-fly.
        self.model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
        self.is_trained = False
        
        # Define the exact features we expect to extract
        self.feature_cols = [
            'SMA_5', 'SMA_10', 'SMA_20', 'SMA_50', 'SMA_200', 
            'EMA_12', 'EMA_26', 'EMA_50', 'EMA_200',
            'MACD', 'MACD_signal', 'MACD_hist',
            'RSI', 'BB_upper', 'BB_middle', 'BB_lower',
            'STOCH_K', 'STOCH_D', 'ADX', 'ATR', 'OBV', 'CCI', 
            'WILLR', 'ROC', 'MOM', 'VWAP', 'KC_upper', 'KC_lower',
            'DC_upper', 'DC_lower', 'AROON_up', 'AROON_down', 
            'AROON_osc', 'MFI', 'TRIX', 'UO', 'CHAIKIN_osc', 
            'Force', 'Bull_power', 'Bear_power'
        ]

    def _extract_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Extract only the designated feature columns to ensure consistency"""
        available_cols = [col for col in self.feature_cols if col in df.columns]
        return df[available_cols]

    def prepare_data_and_train(self, df: pd.DataFrame) -> None:
        """Prepare features, create labels based on future returns, handle NaNs, and train"""
        if df.empty or len(df) < 50:
            logger.warning("Not enough data to train SignalClassifier.")
            return

        # 1. Calculate future returns 3 days ahead
        df_ml = df.copy()
        df_ml['Future_Return'] = (df_ml['Close'].shift(-3) - df_ml['Close']) / df_ml['Close']
        
        # 2. Assign labels based on returns (+1.5% -> Buy=1, -1.5% -> Sell=-1, else Hold=0)
        def assign_label(ret):
            if pd.isna(ret):
                return np.nan
            if ret >= 0.015:
                return 1 # BUY
            elif ret <= -0.015:
                return -1 # SELL
            else:
                return 0 # HOLD

        df_ml['Label'] = df_ml['Future_Return'].apply(assign_label)

        # 3. Create a clean subset for ML features and Label
        ml_features = self._extract_features(df_ml)
        ml_df = pd.concat([ml_features, df_ml['Label']], axis=1)

        # 4. Handle NaNs. Very important to drop NaNs caused by moving averages (start of dataset)
        # However, the LAST 3 rows will have NaN in 'Label' because of shift(-3). 
        # We must drop those last 3 rows from the training set to prevent Look-Ahead Bias, 
        # but the very newest row of `df` will still be valid for predict_today().
        # We use dropna() which removes rows where EITHER features OR label is NaN.
        ml_df_clean = ml_df.dropna()

        if len(ml_df_clean) < 10:
            logger.warning("After dropping NaNs, not enough rows left for training.")
            return

        # 5. Split X and y for training
        X = ml_df_clean.drop('Label', axis=1)
        y = ml_df_clean['Label']

        # 6. Evaluate on a time-series holdout set before fitting the final model
        try:
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=0.2, shuffle=False
            )

            self.model.fit(X_train, y_train)
            y_pred = self.model.predict(X_test)

            print("=== BÁO CÁO KIỂM ĐỊNH AI (RANDOM FOREST) ===")
            print(f"Accuracy trên tập Test 20%: {accuracy_score(y_test, y_pred)*100:.2f}%")
            print(classification_report(y_test, y_pred))

            importances = pd.Series(self.model.feature_importances_, index=X.columns)
            top_features = importances.sort_values(ascending=False).head(5)

            print("Top 5 chỉ báo quan trọng nhất:")
            for feature_name, importance in top_features.items():
                print(f"- {feature_name}: {importance:.4f}")

            # Refit on the full dataset so the latest prediction still uses all available history.
            self.model.fit(X, y)
            self.is_trained = True
        except Exception as e:
            logger.error(f"Error training Random Forest: {str(e)}")
            self.is_trained = False

    def predict_today(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Predict the signal for the latest available date"""
        if not self.is_trained:
            return {"signal": "HOLD", "confidence": 0.5}

        # Select the very last row for prediction
        latest_features = self._extract_features(df).iloc[[-1]]

        # We must handle NaNs in the prediction row (e.g. if a moving average isn't fully formed)
        # Using fillna with the strategy 'ffill' or simply filling with 0, or just calling self.model.
        # To be safe, fillna(0) for prediction row if any NaNs exist.
        latest_features = latest_features.fillna(0)

        try:
            # Predict
            pred = self.model.predict(latest_features)[0]
            
            # Predict Probabilities to extract dynamic confidence
            proba = self.model.predict_proba(latest_features)[0]
            confidence = float(max(proba)) # Returns the probability of the predicted class

            # Map the integer prediction back to label strings
            if pred == 1:
                signal_str = "BUY"
            elif pred == -1:
                signal_str = "SELL"
            else:
                signal_str = "HOLD"

            return {
                "signal": signal_str,
                "confidence": confidence
            }
        except Exception as e:
            logger.error(f"Error predicting today's signal: {str(e)}")
            return {"signal": "HOLD", "confidence": 0.5}
