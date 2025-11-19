import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export const getDashboardStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const [
    totalStartups,
    completedStartups,
    totalTemplates,
    totalPurchases,
    recentStartups,
    recentActivity
  ] = await Promise.all([
    prisma.startup.count({ where: { userId } }),
    prisma.startup.count({ where: { userId, status: 'COMPLETED' } }),
    prisma.template.count({ where: { authorId: userId } }),
    prisma.purchase.count({ where: { userId, status: 'COMPLETED' } }),
    prisma.startup.findMany({
      where: { userId },
      take: 5,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        industry: true,
        updatedAt: true
      }
    }),
    prisma.activityLog.findMany({
      where: { userId },
      take: 10,
      orderBy: { createdAt: 'desc' }
    })
  ]);

  const stats = {
    totalStartups,
    completedStartups,
    totalTemplates,
    totalPurchases,
    recentStartups,
    recentActivity
  };

  res.json({
    success: true,
    data: { stats }
  });
});

export const getStartupAnalytics = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    },
    include: {
      _count: {
        select: {
          favorites: true,
          comments: true,
          team: true
        }
      }
    }
  });

  if (!startup) {
    return res.status(404).json({
      success: false,
      message: 'Startup not found'
    });
  }

  const analytics = {
    views: startup.views,
    likes: startup.likes,
    favorites: startup._count.favorites,
    comments: startup._count.comments,
    teamMembers: startup._count.team,
    status: startup.status,
    isPublic: startup.isPublic,
    createdAt: startup.createdAt,
    updatedAt: startup.updatedAt
  };

  res.json({
    success: true,
    data: { analytics }
  });
});

export const trackEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { event, properties, sessionId } = req.body;

  await prisma.analytics.create({
    data: {
      event,
      properties,
      userId,
      sessionId
    }
  });

  res.json({
    success: true,
    message: 'Event tracked'
  });
});
