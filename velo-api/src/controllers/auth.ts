import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  hashPassword,
  comparePassword,
  generateTokenPair,
  verifyRefreshToken
} from '../utils/auth.js';
import type { AuthRequest } from '../middleware/auth.js';
import type { UserResponse } from '../types/index.js';

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: User already exists
 */
export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({
        success: false,
        error: 'User already exists'
      });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name: name ?? null }
    });

    const tokens = generateTokenPair({ id: user.id, email: user.email });
    const userResponse: UserResponse = {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      createdAt: user.createdAt
    };

    res.status(201).json({
      success: true,
      data: {
        user: userResponse,
        ...tokens
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register user'
    });
  }
};

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
      return;
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
      return;
    }

    const tokens = generateTokenPair({ id: user.id, email: user.email });
    const userResponse: UserResponse = {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      data: {
        user: userResponse,
        ...tokens
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to login'
    });
  }
};

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Tokens refreshed successfully
 *       401:
 *         description: Invalid refresh token
 */
export const refreshToken = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(401).json({
        success: false,
        error: 'Refresh token required'
      });
      return;
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User not found'
      });
      return;
    }

    const tokens = generateTokenPair({ id: user.id, email: user.email });

    res.json({
      success: true,
      data: tokens
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid refresh token'
    });
  }
};

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User data
 *       401:
 *         description: Unauthorized
 */
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found'
      });
      return;
    }

    const userResponse: UserResponse = {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      data: userResponse
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user'
    });
  }
};

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 */
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  // In a real app, you would invalidate the refresh token in Redis
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

/**
 * @swagger
 * /api/auth/oauth:
 *   post:
 *     summary: Handle OAuth user (Google, GitHub, etc.)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - provider
 *               - providerId
 *             properties:
 *               email:
 *                 type: string
 *               name:
 *                 type: string
 *               avatar:
 *                 type: string
 *               provider:
 *                 type: string
 *               providerId:
 *                 type: string
 *     responses:
 *       200:
 *         description: OAuth user created/updated successfully
 */
export const oauth = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, name, avatar, provider, providerId } = req.body;

    if (!email || !provider || !providerId) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: email, provider, providerId'
      });
      return;
    }

    // Tìm user theo email hoặc theo provider + providerId
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { provider, providerId }
        ]
      }
    });

    if (user) {
      // Cập nhật user nếu đã tồn tại
      // Nếu user đăng nhập bằng OAuth lần đầu, cập nhật provider info
      if (!user.provider) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            name: name ?? user.name,
            image: avatar ?? user.image,
            provider,
            providerId
          }
        });
      }
    } else {
      // Tạo user mới cho OAuth
      user = await prisma.user.create({
        data: {
          email,
          name: name ?? null,
          image: avatar ?? null,
          provider,
          providerId
        }
      });
    }

    // Tạo tokens
    const tokens = generateTokenPair({ id: user.id, email: user.email });

    const userResponse: UserResponse = {
      id: user.id,
      email: user.email,
      name: user.name ?? '',
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      data: {
        user: userResponse,
        ...tokens
      }
    });
  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process OAuth'
    });
  }
};
