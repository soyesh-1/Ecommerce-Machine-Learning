require('dotenv').config();
const path = require('path');
const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');

const app = express();

// Connect to Database
connectDB();

// Init Middleware
app.use(cors());
app.use(express.json({ extended: false }));

// Define Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/product'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/users', require('./routes/user'));
app.use('/api/orders', require('./routes/order'));

// Make the 'uploads' folder static
const dirname = path.resolve();
app.use('/uploads', express.static(path.join(dirname, '/uploads')));

app.get('/', (req, res) => {
  res.send('Gadgetify API Running');
});

// Export the app for testing
module.exports = app;