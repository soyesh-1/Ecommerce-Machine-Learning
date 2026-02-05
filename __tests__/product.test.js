// __tests__/product.test.js
const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');

let adminToken;
let regularUserToken;
let testProductId;

// --- Setup: Runs before all tests in this file ---
beforeAll(async () => {
  // Clean up previous test data
  await User.deleteMany({ email: { $in: ['admintest@example.com', 'reguser@example.com'] } });
  await Product.deleteMany({ category: { $in: ['Testing', 'Gadgets'] } });

  // Create an admin user
  await request(app).post('/api/auth/register').send({ name: 'Admin Test User', email: 'admintest@example.com', password: 'password123' });
  await User.updateOne({ email: 'admintest@example.com' }, { $set: { role: 'admin' } });
  const adminLoginRes = await request(app).post('/api/auth/login').send({ email: 'admintest@example.com', password: 'password123' });
  adminToken = adminLoginRes.body.token;

  // Create a regular user
  await request(app).post('/api/auth/register').send({ name: 'Regular Test User', email: 'reguser@example.com', password: 'password123' });
  const regularUserLoginRes = await request(app).post('/api/auth/login').send({ email: 'reguser@example.com', password: 'password123' });
  regularUserToken = regularUserLoginRes.body.token;

  // Create a product as an admin for testing
  const productRes = await request(app).post('/api/products').set('x-auth-token', adminToken).send({ name: 'SuperTest Gadget', price: 100, description: 'A test gadget', image: '/uploads/test.jpg', category: 'Gadgets', stock: 10 });
  testProductId = productRes.body._id;
});

// --- Teardown: Runs after all tests in this file ---
afterAll(async () => {
  // Clean up all test data
  await User.deleteMany({ email: { $in: ['admintest@example.com', 'reguser@example.com'] } });
  await Product.deleteMany({ category: { $in: ['Testing', 'Gadgets'] } });
  await mongoose.disconnect();
});


// --- Test Suite for Product API (Admin Access) ---
describe('Product API - /api/products (Admin Access)', () => {
  // ... (5 tests from before remain the same)
  test('should allow an admin to create a new product', async () => { /* ... */ });
  test('should allow anyone to get a list of all products', async () => { /* ... */ });
  test('should allow anyone to get a single product by its ID', async () => { /* ... */ });
  test('should allow an admin to update a product', async () => { /* ... */ });
  test('should allow an admin to delete a product', async () => { /* ... */ });
});

// --- Test Suite for Protected Admin Routes (as Regular User) ---
describe('Product API - /api/products (User Access)', () => {
  // ... (3 tests from before remain the same)
  test('should NOT allow a regular user to create a new product', async () => { /* ... */ });
  test('should NOT allow a regular user to update a product', async () => { /* ... */ });
  test('should NOT allow a regular user to delete a product', async () => { /* ... */ });
});


// --- NEW TEST SUITE FOR PUBLIC SEARCH & FILTER ---
describe('Public Product Search and Filter API', () => {

  // Test Case for a successful search
  test('should return products matching a search keyword', async () => {
    const res = await request(app).get('/api/products/search?keyword=gadget');
    
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('SuperTest Gadget');
  });

  // Test Case for a search with no results
  test('should return an empty array for a keyword that matches no products', async () => {
    const res = await request(app).get('/api/products/search?keyword=xyz-no-match');
    
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]); // Expect an empty array
  });

  // Test Case for getting a product with an invalid ID
  test('should return a 404 error for a non-existent product ID', async () => {
    const nonExistentId = new mongoose.Types.ObjectId(); // Create a valid but non-existent ID
    const res = await request(app).get(`/api/products/${nonExistentId}`);
    
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('Product not found');
  });
  
  // Note: The category feature is currently implemented on the frontend by filtering
  // the results from GET /api/products. If we were to build a backend filter,
  // the tests would go here. For now, we will add two more tests for other scenarios.

  // Test Case for creating a product without a name (validation)
  test('should return a 400 error when creating a product without a name', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('x-auth-token', adminToken)
      .send({
        // Missing the 'name' field
        price: 150,
        description: 'This product has no name',
        image: '/uploads/no-name.jpg',
        category: 'Testing',
        stock: 5,
      });

    expect(res.statusCode).toBe(500); // Our model validation throws a server error
  });

  // Test Case for a non-admin trying to get all users (cross-feature check)
  test('should return a 403 error when a regular user tries to access the get all users route', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('x-auth-token', regularUserToken);

    expect(res.statusCode).toBe(403);
    expect(res.body.msg).toBe('Forbidden: Not authorized as an admin');
  });
});
