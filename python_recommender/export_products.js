// export_products.js
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('MONGO_URI not found in .env');
  process.exit(1);
}

mongoose.connect(MONGO_URI);

const ProductSchema = new mongoose.Schema({}, { strict: false, collection: 'products' });
const Product = mongoose.model('Product', ProductSchema);

async function exportProducts() {
  try {
    const products = await Product.find({}, { _id: 1, name: 1, price: 1 }).lean();
    const outPath = path.resolve(__dirname, 'products_map.json');
    fs.writeFileSync(outPath, JSON.stringify(products, null, 2));
    console.log(`Exported ${products.length} products to ${outPath}`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

exportProducts();
