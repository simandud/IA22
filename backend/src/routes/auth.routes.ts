import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validation';
import {
  register,
  login,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  logout,
  changePassword,
  getProfile
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// Register
router.post(
  '/register',
  validate([
    body('email').isEmail().normalizeEmail(),
    body('username').isLength({ min: 3, max: 30 }).trim(),
    body('password').isLength({ min: 8 }),
    body('firstName').optional().trim(),
    body('lastName').optional().trim()
  ]),
  register
);

// Login
router.post(
  '/login',
  validate([
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
  ]),
  login
);

// Refresh token
router.post('/refresh-token', refreshToken);

// Forgot password
router.post(
  '/forgot-password',
  validate([body('email').isEmail().normalizeEmail()]),
  forgotPassword
);

// Reset password
router.post(
  '/reset-password',
  validate([
    body('token').notEmpty(),
    body('password').isLength({ min: 8 })
  ]),
  resetPassword
);

// Verify email
router.get('/verify-email/:token', verifyEmail);

// Resend verification
router.post(
  '/resend-verification',
  validate([body('email').isEmail().normalizeEmail()]),
  resendVerification
);

// Logout (requires authentication)
router.post('/logout', authenticate, logout);

// Change password (requires authentication)
router.post(
  '/change-password',
  authenticate,
  validate([
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 })
  ]),
  changePassword
);

// Get profile (requires authentication)
router.get('/profile', authenticate, getProfile);

export default router;
