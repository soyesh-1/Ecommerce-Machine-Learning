// backend/routes/product.js
const express = require('express');
const router = express.Router();

// Import all necessary functions from the controller
const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts, // <-- Import the new search function
} = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// --- PUBLIC ROUTES ---

// GET all products
router.get('/', getAllProducts);

// --- IMPORTANT: The search route must be defined BEFORE the '/:id' route ---
// GET /api/products/search?keyword=...
router.get('/search', searchProducts);

// GET a single product by its ID
router.get('/:id', getProductById);


// --- ADMIN-ONLY ROUTES ---

// POST create a new product
router.post('/', [authMiddleware, adminMiddleware], createProduct);

// PUT update a product
router.put('/:id', [authMiddleware, adminMiddleware], updateProduct);

// DELETE a product
router.delete('/:id', [authMiddleware, adminMiddleware], deleteProduct);

module.exports = router;
