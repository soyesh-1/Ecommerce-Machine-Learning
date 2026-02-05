const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getLoggedInUser, resetPassword } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', authMiddleware, getLoggedInUser);
router.post('/reset-password', resetPassword);

module.exports = router;
