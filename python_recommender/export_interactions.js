// export_interactions.js
const mongoose = require('mongoose');
const fs = require('fs');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const OrderSchema = new mongoose.Schema({}, { strict: false, collection: 'orders' });
const ViewSchema = new mongoose.Schema({}, { strict: false, collection: 'views' });
const ProductSchema = new mongoose.Schema({}, { strict: false, collection: 'products' });
const UserSchema = new mongoose.Schema({}, { strict: false, collection: 'users' });

const Order = mongoose.model('Order', OrderSchema);
const View = mongoose.model('View', ViewSchema);
const Product = mongoose.model('Product', ProductSchema);
const User = mongoose.model('User', UserSchema);

async function exportInteractions() {
  try {
    const out = fs.createWriteStream('./interactions.csv');
    out.write('user,product,weight\n');

    const orders = await Order.find({}).lean().cursor();
    for await (const ord of orders) {
      const userId = ord.userId || ord.user || (ord.user && ord.user._id);
      if (!userId) continue;
      const items = ord.items || ord.products || [];
      for (const it of items) {
        const pid = it.productId || it.product || it._id;
        if (!pid) continue;
        out.write(`${userId},${pid},5\n`);
      }
    }

    const views = await View.find({}).lean().cursor();
    for await (const v of views) {
      const userId = v.userId || v.user;
      const pid = v.productId || v.product;
      if (!userId || !pid) continue;
      out.write(`${userId},${pid},1\n`);
    }

    console.log('Export finished: interactions.csv');
    out.end();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

exportInteractions();
