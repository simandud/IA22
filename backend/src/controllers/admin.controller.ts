import { Response } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { paginate, calculatePagination } from '../utils/helpers';

const prisma = new PrismaClient();

export const getAdminStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [
    totalUsers,
    activeSubscriptions,
    totalStartups,
    completedStartups,
    totalTemplates,
    totalRevenue,
    recentUsers,
    recentStartups
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({
      where: {
        subscriptionStatus: 'ACTIVE'
      }
    }),
    prisma.startup.count(),
    prisma.startup.count({ where: { status: 'COMPLETED' } }),
    prisma.template.count(),
    prisma.purchase.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true }
    }),
    prisma.user.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        subscriptionTier: true,
        createdAt: true
      }
    }),
    prisma.startup.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        industry: true,
        user: {
          select: {
            username: true
          }
        },
        createdAt: true
      }
    })
  ]);

  const stats = {
    totalUsers,
    activeSubscriptions,
    totalStartups,
    completedStartups,
    totalTemplates,
    totalRevenue: (totalRevenue._sum.amount || 0) / 100,
    recentUsers,
    recentStartups
  };

  res.json({
    success: true,
    data: { stats }
  });
});

export const getAllUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { page = 1, limit = 20, role, subscriptionTier, search } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = {};

  if (role) {
    where.role = role;
  }

  if (subscriptionTier) {
    where.subscriptionTier = subscriptionTier;
  }

  if (search) {
    where.OR = [
      { email: { contains: search as string, mode: 'insensitive' } },
      { username: { contains: search as string, mode: 'insensitive' } }
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        subscriptionTier: true,
        subscriptionStatus: true,
        isEmailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        _count: {
          select: {
            startups: true,
            templates: true
          }
        }
      }
    }),
    prisma.user.count({ where })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      users,
      pagination
    }
  });
});

export const updateUserRole = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { role } = req.body;

  const user = await prisma.user.update({
    where: { id },
    data: { role: role as UserRole }
  });

  res.json({
    success: true,
    message: 'User role updated successfully',
    data: { user }
  });
});

export const getAllStartups = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { page = 1, limit = 20, status, industry } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = {};

  if (status) {
    where.status = status;
  }

  if (industry) {
    where.industry = industry;
  }

  const [startups, total] = await Promise.all([
    prisma.startup.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true
          }
        }
      }
    }),
    prisma.startup.count({ where })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      startups,
      pagination
    }
  });
});

export const featureStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { isFeatured } = req.body;

  const startup = await prisma.startup.update({
    where: { id },
    data: { isFeatured }
  });

  res.json({
    success: true,
    message: `Startup ${isFeatured ? 'featured' : 'unfeatured'} successfully`,
    data: { startup }
  });
});

export const approveTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { isApproved } = req.body;

  const template = await prisma.template.update({
    where: { id },
    data: { isApproved }
  });

  res.json({
    success: true,
    message: `Template ${isApproved ? 'approved' : 'rejected'} successfully`,
    data: { template }
  });
});

export const getSystemSettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const settings = await prisma.systemSettings.findMany();

  res.json({
    success: true,
    data: { settings }
  });
});

export const updateSystemSettings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { key, value, description } = req.body;

  const setting = await prisma.systemSettings.upsert({
    where: { key },
    update: { value, description },
    create: { key, value, description }
  });

  res.json({
    success: true,
    message: 'Setting updated successfully',
    data: { setting }
  });
});
