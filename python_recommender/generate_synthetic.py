import csv
import random
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
import json

RANDOM_SEED = 42
NUM_USERS = 800
NUM_PRODUCTS = 400
NUM_INTERACTIONS = 10000

USER_ID_START = 1
PRODUCT_ID_START = 1

BASE_DIR = Path(__file__).resolve().parent
PRODUCTS_JS = BASE_DIR.parent / "data" / "products.js"
PRODUCTS_MAP_JSON = BASE_DIR / "products_map.json"
OUT_FILES = [
    BASE_DIR / "interactions.csv",
]


def load_products_from_js(path: Path):
    if not path.exists():
        return []

    text = path.read_text(encoding="utf-8", errors="ignore")

    # Remove specifications blocks to avoid nested "name" keys
    text = re.sub(r"specifications\s*:\s*\[[\s\S]*?\]", "specifications: []", text)

    # Extract array content between first [ and last ]
    start = text.find("[")
    end = text.rfind("]")
    if start == -1 or end == -1 or end <= start:
        return []

    arr_text = text[start + 1 : end]
    blocks = arr_text.split("},")

    products = []
    for block in blocks:
        name_match = re.search(r'name\s*:\s*"([^"]+)"', block)
        price_match = re.search(r"price\s*:\s*([0-9]+(?:\.[0-9]+)?)", block)
        if not name_match or not price_match:
            continue
        products.append(
            {
                "name": name_match.group(1).strip(),
                "price": float(price_match.group(1)),
            }
        )

    return products


def load_products_from_json(path: Path):
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    products = []
    for item in data:
        pid = item.get("_id") or item.get("id")
        price = item.get("price")
        if not pid or price is None:
            continue
        products.append({"id": str(pid), "price": float(price)})
    return products


def main() -> None:
    random.seed(RANDOM_SEED)

    users = list(range(USER_ID_START, USER_ID_START + NUM_USERS))
    json_products = load_products_from_json(PRODUCTS_MAP_JSON)
    if json_products:
        product_ids = [p["id"] for p in json_products]
        product_price_map = {p["id"]: p["price"] for p in json_products}
    else:
        product_list = load_products_from_js(PRODUCTS_JS)
        if product_list:
            product_ids = list(range(PRODUCT_ID_START, PRODUCT_ID_START + len(product_list)))
            product_price_map = {pid: product_list[i]["price"] for i, pid in enumerate(product_ids)}
        else:
            product_ids = list(range(PRODUCT_ID_START, PRODUCT_ID_START + NUM_PRODUCTS))
            product_price_map = {pid: round(random.uniform(10, 1200), 2) for pid in product_ids}

    rows = []
    now = datetime.now(timezone.utc)
    for _ in range(NUM_INTERACTIONS):
        user_id = random.choice(users)
        product_id = random.choice(product_ids)

        # Simulate event types similar to the app
        # views are most common, then cart, then purchase
        r = random.random()
        if r < 0.70:
            event_type = "view"
            weight = 1
            qty = 1
        elif r < 0.90:
            event_type = "add_to_cart"
            weight = 3
            qty = random.randint(1, 2)
        else:
            event_type = "purchase"
            weight = 5
            qty = random.randint(1, 3)

        price = product_price_map[product_id]

        # Random timestamp within last 180 days
        ts = now - timedelta(
            days=random.randint(0, 180),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59),
            seconds=random.randint(0, 59),
        )
        timestamp = ts.strftime("%Y-%m-%d %H:%M:%S")

        rows.append((user_id, product_id, weight, event_type, timestamp, qty, price))

    for out_path in OUT_FILES:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with out_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["user", "product", "weight", "event_type", "timestamp", "qty", "price"])
            writer.writerows(rows)

    print(f"Wrote {NUM_INTERACTIONS} interactions to {', '.join(str(p) for p in OUT_FILES)}")


if __name__ == "__main__":
    main()
