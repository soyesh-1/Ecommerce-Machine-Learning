from flask import Flask, request, jsonify
from flask_cors import CORS
from pathlib import Path
import pickle
import numpy as np
import scipy.sparse as sp

app = Flask(__name__)
# Allow all origins during dev to avoid CORS issues
CORS(app, resources={r"/*": {"origins": "*"}})

# Explicitly handle preflight and ensure headers on every response
@app.after_request
def add_cors_headers(response):
    response.headers.setdefault("Access-Control-Allow-Origin", "*")
    response.headers.setdefault("Access-Control-Allow-Methods", "GET,OPTIONS")
    response.headers.setdefault("Access-Control-Allow-Headers", "Content-Type")
    return response

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"

# Load trained ALS model
with open(MODEL_DIR / "als_model.pkl", "rb") as f:
    model = pickle.load(f)

# Load user/product mappings
with open(MODEL_DIR / "mappings.pkl", "rb") as f:
    mappings = pickle.load(f)

# Load user-items matrix (CSR)
with open(MODEL_DIR / "user_items.pkl", "rb") as f:
    user_items = pickle.load(f)

user_map = mappings['user_map']         # actual user_id -> internal index
product_map = mappings.get('product_map') or mappings.get('item_map')   # actual product_id -> internal index
if product_map is None:
    raise ValueError("mappings.pkl must contain 'product_map' (preferred) or 'item_map'")
inv_product_map = {v: k for k, v in product_map.items()}  # internal index -> product_id

# Ensure user_items is CSR
user_items = user_items.tocsr()

# Precompute top items globally (no per-user personalization)
item_popularity = np.asarray(user_items.sum(axis=0)).ravel()
top_item_indices = item_popularity.argsort()[::-1]

@app.route("/")
def home():
    return "Recommendation WebApp is running!"

@app.route("/recommend", methods=["GET", "OPTIONS"])
def recommend():
    if request.method == "OPTIONS":
        return ("", 204)
    n = request.args.get("n", "5")
    try:
        n = max(1, min(20, int(n)))
    except ValueError:
        n = 5

    top_items = top_item_indices[:n]
    recommendations = [
        {"product_id": inv_product_map[int(item_idx)], "score": float(item_popularity[int(item_idx)])}
        for item_idx in top_items
    ]

    return jsonify({"recommendations": recommendations})

if __name__ == "__main__":
    app.run(debug=True)
