import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { generateApiKey, paginate, calculatePagination } from '../utils/helpers';

const prisma = new PrismaClient();

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { firstName, lastName, username, avatar } = req.body;

  // Check if username is taken
  if (username) {
    const existingUser = await prisma.user.findFirst({
      where: {
        username,
        id: { not: userId }
      }
    });

    if (existingUser) {
      throw new AppError('Username already taken', 400);
    }
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      firstName,
      lastName,
      username,
      avatar
    },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
      avatar: true,
      role: true,
      subscriptionTier: true
    }
  });

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user }
  });
});

export const updatePreferences = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { preferences, interests, budget, goals } = req.body;

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      preferences,
      interests,
      budget,
      goals
    }
  });

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    data: {
      preferences: user.preferences,
      interests: user.interests,
      budget: user.budget,
      goals: user.goals
    }
  });
});

export const getNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, unreadOnly } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = { userId };

  if (unreadOnly === 'true') {
    where.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: { userId, isRead: false }
    })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      notifications,
      pagination,
      unreadCount
    }
  });
});

export const markNotificationRead = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { id } = req.params;

    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  }
);

export const getActivityLog = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, action } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = { userId };

  if (action) {
    where.action = action;
  }

  const [activities, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.activityLog.count({ where })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      activities,
      pagination
    }
  });
});

export const createApiKey = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { name, permissions, expiresIn } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (user?.subscriptionTier === 'FREE' || user?.subscriptionTier === 'BASIC') {
    throw new AppError('API access requires PRO or ENTERPRISE subscription', 403);
  }

  const key = generateApiKey();
  const expiresAt = expiresIn
    ? new Date(Date.now() + expiresIn * 24 * 60 * 60 * 1000)
    : null;

  const apiKey = await prisma.apiKey.create({
    data: {
      userId,
      name,
      key,
      permissions,
      expiresAt
    }
  });

  res.status(201).json({
    success: true,
    message: 'API key created successfully',
    data: { apiKey }
  });
});

export const getApiKeys = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const apiKeys = await prisma.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      key: true,
      isActive: true,
      lastUsedAt: true,
      expiresAt: true,
      createdAt: true
    }
  });

  res.json({
    success: true,
    data: { apiKeys }
  });
});

export const deleteApiKey = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const apiKey = await prisma.apiKey.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!apiKey) {
    throw new AppError('API key not found', 404);
  }

  await prisma.apiKey.delete({
    where: { id }
  });

  res.json({
    success: true,
    message: 'API key deleted successfully'
  });
});
