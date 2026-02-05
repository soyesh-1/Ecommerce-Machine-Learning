// __tests__/auth.test.js
const request = require('supertest');
const app = require('../server'); // Import the Express app from server.js
const mongoose = require('mongoose');
const User = require('../models/User');

// Use a separate test database or clean up after tests
beforeAll(async () => {
  // Use your test database connection string if you have one
  // For now, we'll just clean up the test user
  await User.deleteOne({ email: 'testuser@example.com' });
});

afterAll(async () => {
  // Disconnect from the database after all tests are done
  await mongoose.disconnect();
});

describe('Authentication API - /api/auth', () => {
  
  // Test Case for Successful Registration
  test('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'testuser@example.com',
        password: 'password123',
      });
    
    // Check the response
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token'); // Check if a token is returned
  });

  // Test Case for Registering a Duplicate User
  test('should fail to register a user with an existing email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Another User',
        email: 'testuser@example.com', // Using the same email
        password: 'password123',
      });
    
    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBe('User already exists');
  });

  // Test Case for Successful Login
  test('should log in a registered user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'password123',
      });
    
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  // Test Case for Login with Incorrect Password
  test('should fail to log in with an incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'wrongpassword',
      });
    
    expect(res.statusCode).toBe(400);
    expect(res.body.msg).toBe('Invalid Credentials');
  });

});
