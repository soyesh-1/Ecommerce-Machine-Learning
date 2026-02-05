// src/pages/Login.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('--- LOGIN ATTEMPT ---');
    console.log('Step A: handleSubmit function in Login.jsx was called.');
    setLoading(true);

    try {
      console.log('Step B: Calling the login function from AuthContext...');
      const success = await login(email, password);
      console.log('Step E: The login function from context returned:', success);

      if (success) {
        console.log('Step F: Login was successful, navigating to homepage.');
        navigate('/');
      } else {
        console.log('Step F: Login failed. Error should be displayed.');
      }
    } catch (err) {
      console.error('An unexpected error occurred in handleSubmit:', err);
    }

    setLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2>Login to Your Account</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="extra-link">
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
        <p className="extra-link">
          Don't have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
