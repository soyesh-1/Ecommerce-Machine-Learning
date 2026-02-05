// __tests__/order.test.js
const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

let adminToken;
let regularUserToken;
let testProduct;

// --- Setup: Runs before all tests in this file ---
beforeAll(async () => {
  // Clean up previous test data
  await User.deleteMany({ email: { $in: ['admin_order_test@example.com', 'reg_order_test@example.com'] } });
  await Product.deleteMany({ category: 'OrderTesting' });

  // Create an admin user
  await request(app).post('/api/auth/register').send({ name: 'Admin Order Test', email: 'admin_order_test@example.com', password: 'password123' });
  await User.updateOne({ email: 'admin_order_test@example.com' }, { $set: { role: 'admin' } });
  const adminLoginRes = await request(app).post('/api/auth/login').send({ email: 'admin_order_test@example.com', password: 'password123' });
  adminToken = adminLoginRes.body.token;

  // Create a regular user
  await request(app).post('/api/auth/register').send({ name: 'Regular Order Test', email: 'reg_order_test@example.com', password: 'password123' });
  const regularUserLoginRes = await request(app).post('/api/auth/login').send({ email: 'reg_order_test@example.com', password: 'password123' });
  regularUserToken = regularUserLoginRes.body.token;

  // Create a product to be used in orders
  const productRes = await request(app).post('/api/products').set('x-auth-token', adminToken).send({
    name: 'Order Test Product', price: 100, description: '...', image: '/uploads/order_test.jpg', category: 'OrderTesting', stock: 10
  });
  testProduct = productRes.body;
});

// --- Teardown: Runs after all tests in this file ---
afterAll(async () => {
  await User.deleteMany({ email: { $in: ['admin_order_test@example.com', 'reg_order_test@example.com'] } });
  await Product.deleteMany({ category: 'OrderTesting' });
  await Order.deleteMany({}); // Clean up any orders created
  await mongoose.disconnect();
});

// --- Test Suite for Order API ---
describe('Order API - /api/orders', () => {

  let testOrderId;

  // Test Case for creating an order successfully
  test('should allow a logged-in user to create an order', async () => {
    const orderItems = [
      { name: testProduct.name, qty: 2, image: testProduct.image, price: testProduct.price, id: testProduct._id },
    ];
    const shippingInfo = { address: '123 Test St', city: 'Testville', phoneNo: '1234567890' };
    const res = await request(app).post('/api/orders').set('x-auth-token', regularUserToken).send({ orderItems, shippingInfo, totalPrice: testProduct.price * 2 });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('totalPrice', 200);
    testOrderId = res.body._id;
  });

  // Test Case for getting all orders as an admin
  test('should allow an admin to get all orders', async () => {
    const res = await request(app).get('/api/orders').set('x-auth-token', adminToken);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // Test Case for getting a single order by ID as an admin
  test('should allow an admin to get a single order by ID', async () => {
    const res = await request(app).get(`/api/orders/${testOrderId}`).set('x-auth-token', adminToken);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('_id', testOrderId);
  });

  // Test Case for updating an order's status as an admin
  test('should allow an admin to update an order status', async () => {
    const res = await request(app).put(`/api/orders/${testOrderId}/status`).set('x-auth-token', adminToken).send({ paymentStatus: 'Paid', orderStatus: 'Shipped' });
    expect(res.statusCode).toBe(200);
    expect(res.body.paymentInfo.status).toBe('Paid');
    expect(res.body.orderStatus).toBe('Shipped');
  });

  // Test Case for deleting an order as an admin
  test('should allow an admin to delete an order', async () => {
    const res = await request(app).delete(`/api/orders/${testOrderId}`).set('x-auth-token', adminToken);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Order removed');
  });
});


// --- NEW TEST SUITE FOR SECURITY AND EDGE CASES ---
describe('Order API Security & Edge Cases', () => {
  let orderForTesting;

  // Create a sample order before running these tests
  beforeAll(async () => {
    const orderItems = [{ name: testProduct.name, qty: 1, image: testProduct.image, price: testProduct.price, id: testProduct._id }];
    const shippingInfo = { address: '456 Security St', city: 'Secureville', phoneNo: '0987654321' };
    const res = await request(app).post('/api/orders').set('x-auth-token', regularUserToken).send({ orderItems, shippingInfo, totalPrice: 100 });
    orderForTesting = res.body;
  });

  // Test Case: Regular user trying to get all orders
  test('should NOT allow a regular user to get all orders', async () => {
    const res = await request(app)
      .get('/api/orders')
      .set('x-auth-token', regularUserToken); // Use regular user's token
    
    expect(res.statusCode).toBe(403);
    expect(res.body.msg).toBe('Forbidden: Not authorized as an admin');
  });

  // Test Case: Regular user trying to update an order
  test('should NOT allow a regular user to update an order status', async () => {
    const res = await request(app)
      .put(`/api/orders/${orderForTesting._id}/status`)
      .set('x-auth-token', regularUserToken) // Use regular user's token
      .send({ orderStatus: 'Shipped' });

    expect(res.statusCode).toBe(403);
  });

  // Test Case: Creating an order with an empty cart
  test('should fail to create an order with no order items', async () => {
    const shippingInfo = { address: '123 Empty St', city: 'Nullville', phoneNo: '1234567890' };
    const res = await request(app)
      .post('/api/orders')
      .set('x-auth-token', regularUserToken)
      .send({
        orderItems: [], // Empty cart
        shippingInfo,
        totalPrice: 0,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('No order items');
  });
});
