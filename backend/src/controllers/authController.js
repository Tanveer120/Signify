const userService = require('../services/userService');
const { successResponse, errorResponse } = require('../utils/helpers');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, 'Email and password are required', 400);
    }

    const user = await userService.findByEmail(email);

    if (!user) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(password, user.PASSWORD);

    if (!isMatch) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    const token = jwt.sign(
      { id: user.ID, email: user.EMAIL, role: user.ROLE },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    successResponse(res, {
      token,
      user: {
        id: user.ID,
        name: user.NAME,
        email: user.EMAIL,
        role: user.ROLE,
      },
    }, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    errorResponse(res, 'Login failed');
  }
}

async function getMe(req, res) {
  try {
    const user = await userService.findById(req.user.id);

    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    successResponse(res, {
      id: user.ID,
      name: user.NAME,
      email: user.EMAIL,
      role: user.ROLE,
    });
  } catch (err) {
    console.error('GetMe error:', err);
    errorResponse(res, 'Failed to fetch user');
  }
}

module.exports = { login, getMe };
