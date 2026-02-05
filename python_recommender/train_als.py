# train_als.py
import os
import pickle
from pathlib import Path

import implicit
import pandas as pd
from scipy.sparse import coo_matrix

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "interactions.csv"
MODEL_DIR = BASE_DIR / "model"

# Load interactions
df = pd.read_csv(DATA_PATH)

# Normalize column names for compatibility:
# preferred columns: user, product, rating
if 'user' not in df.columns:
    raise ValueError("CSV must contain a 'user' column")

if 'product' in df.columns:
    product_col = 'product'
elif 'item' in df.columns:
    product_col = 'item'
else:
    raise ValueError("CSV must contain a 'product' or 'item' column")

if 'rating' in df.columns:
    rating_col = 'rating'
elif 'weight' in df.columns:
    rating_col = 'weight'
else:
    # fallback to implicit feedback of 1
    rating_col = None

# Create user/product id mappings
user_ids = df['user'].unique()
product_ids = df[product_col].unique()
user_map = {uid: idx for idx, uid in enumerate(user_ids)}
product_map = {pid: idx for idx, pid in enumerate(product_ids)}

# Save mappings
MODEL_DIR.mkdir(parents=True, exist_ok=True)
with open(MODEL_DIR / 'mappings.pkl', 'wb') as f:
    pickle.dump({'user_map': user_map, 'product_map': product_map}, f)

# Build sparse matrix (users x products)
rows = df['user'].map(user_map)
cols = df[product_col].map(product_map)
if rating_col:
    data = df[rating_col]
else:
    data = 1
user_items = coo_matrix((data, (rows, cols))).tocsr()

# Train ALS model
model = implicit.als.AlternatingLeastSquares(factors=20, regularization=0.1, iterations=20)
model.fit(user_items.T.tocsr())  # implicit expects items x users (CSR)

# Save model
with open(MODEL_DIR / 'als_model.pkl', 'wb') as f:
    pickle.dump(model, f)

# Save user_items matrix for recommend()
with open(MODEL_DIR / 'user_items.pkl', 'wb') as f:
    pickle.dump(user_items, f)

print("ALS model training complete!")

# Optional: save a single model.pkl for app.py
with open(MODEL_DIR / "model.pkl", "wb") as f:
    pickle.dump(model, f)

print("Model saved as model.pkl")
