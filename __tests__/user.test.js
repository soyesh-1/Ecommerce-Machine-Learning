// __tests__/user.test.js
const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');

let adminToken;
let regularUserToken;

// --- Setup: Runs before all tests in this file ---
beforeAll(async () => {
  // Clean up previous test data
  await User.deleteMany({ email: { $in: ['admin_user_test@example.com', 'reg_user_test@example.com'] } });
  
  // Create an admin user for testing
  await request(app).post('/api/auth/register').send({
    name: 'Admin For User Test', email: 'admin_user_test@example.com', password: 'password123',
  });
  await User.updateOne({ email: 'admin_user_test@example.com' }, { $set: { role: 'admin' } });
  const adminLoginRes = await request(app).post('/api/auth/login').send({
    email: 'admin_user_test@example.com', password: 'password123',
  });
  adminToken = adminLoginRes.body.token;

  // Create a regular user for testing
  await request(app).post('/api/auth/register').send({
    name: 'Regular For User Test', email: 'reg_user_test@example.com', password: 'password123',
  });
  const regularUserLoginRes = await request(app).post('/api/auth/login').send({
    email: 'reg_user_test@example.com', password: 'password123',
  });
  regularUserToken = regularUserLoginRes.body.token;
});

// --- Teardown: Runs after all tests in this file ---
afterAll(async () => {
  // Clean up the test users
  await User.deleteMany({ email: { $in: ['admin_user_test@example.com', 'reg_user_test@example.com'] } });
  await mongoose.disconnect();
});


// --- Test Suite for User API ---
describe('User API - /api/users', () => {

  // Test Case for an admin successfully getting all users
  test('should allow an admin to get a list of all users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('x-auth-token', adminToken); // Send the admin's token
      
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // We expect to find at least the two users we created
    expect(res.body.length).toBeGreaterThanOrEqual(2);
  });

  // Test Case for a regular user being blocked from getting all users
  test('should NOT allow a regular user to get a list of all users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('x-auth-token', regularUserToken); // Send the regular user's token

    // We expect a 403 Forbidden status because the user is not an admin
    expect(res.statusCode).toBe(403);
    expect(res.body.msg).toBe('Forbidden: Not authorized as an admin');
  });

  // Test Case for a request with no token being blocked
  test('should NOT allow access without a token', async () => {
    const res = await request(app).get('/api/users');

    // We expect a 401 Unauthorized status because no token was sent
    expect(res.statusCode).toBe(401);
    expect(res.body.msg).toBe('No token, authorization denied');
  });

});
