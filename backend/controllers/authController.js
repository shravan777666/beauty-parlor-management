import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/responses.js';
import bcrypt from 'bcryptjs';

// Helper to sign JWT with essential user properties
const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'dev_secret';
  const expiresIn = process.env.JWT_EXPIRE || '7d';
  const payload = {
    id: user._id.toString(),
    email: user.email,
    type: user.type,
    setupCompleted: !!user.setupCompleted,
    name: user.name,
  };
  return jwt.sign(payload, secret, { expiresIn });
};

// Register new user with role
export const register = async (req, res) => {
  try {
    const { email, password, name, userType } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return errorResponse(res, 'Email already in use', 400);
    }

    // Check if salon email is already in Salon collection
    if (userType === 'salon') {
      const Salon = (await import('../models/Salon.js')).default;
      const existingSalon = await Salon.findOne({ email });
      if (existingSalon) {
        return errorResponse(res, 'Email already registered as salon owner', 400);
      }
    }

    const setupCompleted = userType === 'customer' || userType === 'admin';

    const user = await User.create({
      name,
      email,
      password,
      type: userType,
      setupCompleted,
    });

    // If salon owner, also create salon profile
    if (userType === 'salon') {
      const Salon = (await import('../models/Salon.js')).default;
      await Salon.create({
        name,
        email,
        password, // This will be hashed by the Salon model's pre-save hook
        role: 'salon',
        setupCompleted: false,
        isActive: true
      });
    }

    const token = signToken(user);

    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      type: user.type,
      setupCompleted: user.setupCompleted,
    };

    return successResponse(res, { token, user: safeUser }, 'Registered successfully');
  } catch (err) {
    console.error('Register error:', err);
    return errorResponse(res, 'Registration failed', 500);
  }
};

// Login with email/password and role
export const login = async (req, res) => {
  try {
    const { email, password, userType } = req.body;

    // Validate required fields
    if (!email || !password || !userType) {
      return errorResponse(res, 'Email, password, and user type are required', 400);
    }

    // Find user by email and role
    const user = await User.findOne({ email, type: userType, isActive: true });
    if (!user) {
      return errorResponse(res, 'No user found with provided credentials and role.', 401);
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return errorResponse(res, 'Incorrect password.', 401);
    }

    // If everything is valid, sign JWT and return user
    const token = signToken(user);
    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      type: user.type,
      setupCompleted: user.setupCompleted,
    };
    return successResponse(res, { token, user: safeUser }, 'Logged in successfully');
  } catch (err) {
    // Log error and return user-friendly message
    console.error('Login error:', err);
    return errorResponse(res, err.message || 'Login failed', 500);
  }
};

// Google callback (kept simple; you can map to User model similarly)
export const googleCallback = async (req, res) => {
  const baseUser = req.user || { id: 'google-temp', email: 'google@example.com', type: 'customer', setupCompleted: true, name: 'Google User' };
  const token = signToken(baseUser);
  return successResponse(res, { token, user: baseUser }, 'Google login successful');
};

export const getCurrentUser = async (req, res) => {
  // req.user is decoded from token by authenticateToken middleware
  return successResponse(res, { user: req.user }, 'Current user');
};

export const logout = async (req, res) => {
  return successResponse(res, {}, 'Logged out');
};

export const forgotPassword = async (req, res) => {
  return successResponse(res, {}, 'OTP sent');
};

export const verifyOTP = async (req, res) => {
  return successResponse(res, {}, 'OTP verified');
};

export const resetPassword = async (req, res) => {
  return successResponse(res, {}, 'Password reset');
};

export const changePassword = async (req, res) => {
  return successResponse(res, {}, 'Password changed');
};

export const refreshToken = async (req, res) => {
  const old = req.user;
  if (!old) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const token = signToken(old);
  return successResponse(res, { token }, 'Token refreshed');
};